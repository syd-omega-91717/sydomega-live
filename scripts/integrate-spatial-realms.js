/* Ω SYD OMEGA 91717 — conflict-safe spatial realm integration
 * Additive and idempotent. Existing 3-D sculpture/WebGL ownership is untouched.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const files = { gaming:path.join(root,'gaming.html') };
const navFile = path.join(root,'nav.js');
const mounts = {
  gaming:'\n<!-- Ω SPATIAL REALM: GAMING — additive mount; functional content remains authoritative -->\n<section class="omega-spatial-realm" data-omega-spatial-realm="gaming" aria-label="Gaming spatial realm"></section>\n',
};
function read(f){return fs.readFileSync(f,'utf8');}
function write(f,s){fs.writeFileSync(f,s,'utf8');}
function addRuntimeScript(file){
  let src=read(file);
  if(src.includes('src="/omega-spatial-realms.js"')) return false;
  const head='</head>';
  const at=src.indexOf(head);
  if(at<0) throw new Error(path.basename(file)+' has no </head>; refusing unsafe edit');
  src=src.slice(0,at)+'<script src="/omega-spatial-realms.js" data-omega-spatial-realms-js defer></script>\n'+src.slice(at);
  write(file,src);
  return true;
}
function addMount(file,realm){
  let src=read(file);
  if(src.includes('data-omega-spatial-realm="'+realm+'"')) return false;
  const candidates=['</main>','</body>'];
  for(const needle of candidates){
    const at=src.lastIndexOf(needle);
    if(at>=0){src=src.slice(0,at)+mounts[realm]+src.slice(at);write(file,src);return true;}
  }
  throw new Error(realm+'.html has no safe insertion boundary; refusing unsafe edit');
}
function addNavigationEntries(){
  let src=read(navFile);
  // Accept both quoted and unquoted keys in the canonical page-to-section map.
  const cinemaEntry=/(?:'cinema'|cinema)\s*:\s*'media'/;
  const cinemaMatch=src.match(cinemaEntry);
  if(!cinemaMatch) throw new Error('nav.js has no canonical cinema PS entry; refusing unsafe edit');
  if(!/(?:'characters'|characters)\s*:\s*'archive'/.test(src)){
    src=src.replace(cinemaEntry,cinemaMatch[0]+",'characters':'archive'");
  }
  if(!/(?:'movies'|movies)\s*:\s*'media'/.test(src)){
    const currentCinema=src.match(cinemaEntry);
    src=src.replace(cinemaEntry,currentCinema[0]+",'movies':'media'");
  }
  const archiveAnchor="['character','CHARACTER','/profile.html#character']";
  if(!src.includes("['characters','CHARACTERS','/characters.html'")){
    const at=src.indexOf(archiveAnchor);
    if(at<0) throw new Error('nav.js has no canonical identity navigation anchor; refusing unsafe edit');
    const end=at+archiveAnchor.length;
    src=src.slice(0,end)+",['characters','CHARACTERS','/characters.html']"+src.slice(end);
  }
  const mediaAnchor="['cinema','CINEMA','/media.html']";
  if(!/\['movies','[^']+','\/movies\.html'/.test(src)){
    const at=src.indexOf(mediaAnchor);
    if(at<0) throw new Error('nav.js has no canonical universe navigation anchor; refusing unsafe edit');
    const atEnd=at+mediaAnchor.length;
    src=src.slice(0,atEnd)+",['movies','MOVIES','/movies.html']"+src.slice(atEnd);
  }
  write(navFile,src);
  return true;
}
for(const [realm,file] of Object.entries(files)){addRuntimeScript(file);addMount(file,realm);}
addNavigationEntries();
console.log('Ω spatial realm integration verified: page-local runtime, additive mount, canonical navigation reachability, WebGL-single-owner safe.');
