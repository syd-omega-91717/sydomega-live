#!/usr/bin/env python3
"""No Git LFS pointer file reaches production.

WHY. Large media can live in Git LFS under assets/large/ (docs/plans/LARGE_MEDIA_LFS.md). A clone that did not fetch the
LFS objects holds, instead of the real file, a ~130-byte text POINTER:

    version https://git-lfs.github.com/spec/v1
    oid sha256:<64 hex>
    size <bytes>

scripts/vercel-build.sh copies every *.mp4, *.webp, *.png ... into public/ by extension, so on a build host that did not fetch
LFS objects it would copy the pointer under the real filename, print VERCEL_BUILD=PASS, and production would serve a text file
where a video or image should be: a silent failure that no HTTP status shows (it is a 200). This guard makes it a loud one.

THE RULE. Any file under the given directories that is at most 1024 bytes and begins with the LFS pointer header is a finding.
Exit 0 = none. Exit 1 = at least one pointer (each is printed with its oid and size). Exit 2 = a directory is missing, which
means the guard ran before the build produced it.

Usage:
  python3 scripts/lfs-pointer-guard.py            # scan public/ (what scripts/vercel-build.sh runs after the copy step)
  python3 scripts/lfs-pointer-guard.py DIR [DIR]  # scan other directories
  python3 scripts/lfs-pointer-guard.py --help     # this text
"""
import os
import sys

PREFIX = b'version https://git-lfs.github.com/spec/v1'
MAX_POINTER_BYTES = 1024


def read_pointer(path):
    """Return the pointer's text if `path` is an LFS pointer, else None. Unreadable files are not pointers."""
    try:
        if os.path.getsize(path) > MAX_POINTER_BYTES:
            return None
        with open(path, 'rb') as fh:
            data = fh.read(MAX_POINTER_BYTES + 1)
    except OSError:
        return None
    if not data.startswith(PREFIX) or data[len(PREFIX):len(PREFIX) + 1] not in (b'\n', b'\r'):
        return None
    return data.decode('utf-8', 'replace')


def scan(directory):
    found = []
    for root, _dirs, files in os.walk(directory):
        for name in files:
            path = os.path.join(root, name)
            text = read_pointer(path)
            if text is not None:
                detail = ' '.join(l.strip() for l in text.splitlines()[1:3])
                found.append((path, detail))
    return sorted(found)


def main(argv):
    if '-h' in argv or '--help' in argv:
        print(__doc__)
        return 0
    dirs = argv or ['public']
    missing = [d for d in dirs if not os.path.isdir(d)]
    if missing:
        print('LFS POINTER GUARD: not a directory: %s (run it after the build that produces it)' % ', '.join(missing))
        return 2
    findings = []
    for d in dirs:
        findings.extend(scan(d))
    if findings:
        print('LFS POINTER GUARD: FAIL (%d pointer file(s) would be deployed as if they were the real media)' % len(findings))
        for path, detail in findings:
            print('  %s  [%s]' % (path, detail))
        print('')
        print('The build host cloned this repository without fetching the Git LFS objects, so these files are text pointers.')
        print('Fix the build host to fetch LFS (see docs/plans/LARGE_MEDIA_LFS.md), or take the files out of the deploy.')
        print('Do not ignore this: production would serve a 200 response whose body is a pointer, not the media.')
        return 1
    print('LFS POINTER GUARD: PASS (no LFS pointer files under %s)' % ', '.join(dirs))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
