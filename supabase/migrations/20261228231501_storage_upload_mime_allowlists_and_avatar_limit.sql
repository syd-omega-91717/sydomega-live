-- Ω SYD OMEGA 91717 — enforce Storage MIME allowlists and avatar size ceiling.
-- Live inventory was verified empty before this migration was applied.
-- uploads remains private at 50 MiB; avatars remains public-read by product design.
BEGIN;

UPDATE storage.buckets
SET allowed_mime_types = ARRAY[
  'image/jpeg','image/png','image/gif','image/webp',
  'application/pdf','text/plain','audio/mpeg','audio/wav',
  'application/ogg','video/mp4','video/webm'
]::text[]
WHERE id = 'uploads';

UPDATE storage.buckets
SET file_size_limit = 5242880,
    allowed_mime_types = ARRAY[
      'image/jpeg','image/png','image/gif','image/webp'
    ]::text[]
WHERE id = 'avatars';

DO $$
DECLARE
  uploads_public boolean;
  uploads_limit bigint;
  uploads_mimes text[];
  avatars_public boolean;
  avatars_limit bigint;
  avatars_mimes text[];
BEGIN
  SELECT public, file_size_limit, allowed_mime_types
    INTO uploads_public, uploads_limit, uploads_mimes
  FROM storage.buckets WHERE id = 'uploads';
  IF NOT FOUND OR uploads_public IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'uploads_bucket_must_remain_private';
  END IF;
  IF uploads_limit IS DISTINCT FROM 52428800 THEN
    RAISE EXCEPTION 'uploads_size_limit_mismatch';
  END IF;
  IF uploads_mimes IS DISTINCT FROM ARRAY[
    'image/jpeg','image/png','image/gif','image/webp','application/pdf',
    'text/plain','audio/mpeg','audio/wav','application/ogg','video/mp4','video/webm'
  ]::text[] THEN
    RAISE EXCEPTION 'uploads_mime_allowlist_mismatch';
  END IF;

  SELECT public, file_size_limit, allowed_mime_types
    INTO avatars_public, avatars_limit, avatars_mimes
  FROM storage.buckets WHERE id = 'avatars';
  IF NOT FOUND OR avatars_public IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'avatars_public_read_contract_changed';
  END IF;
  IF avatars_limit IS DISTINCT FROM 5242880 THEN
    RAISE EXCEPTION 'avatars_size_limit_mismatch';
  END IF;
  IF avatars_mimes IS DISTINCT FROM ARRAY[
    'image/jpeg','image/png','image/gif','image/webp'
  ]::text[] THEN
    RAISE EXCEPTION 'avatars_mime_allowlist_mismatch';
  END IF;
END;
$$;

COMMIT;
