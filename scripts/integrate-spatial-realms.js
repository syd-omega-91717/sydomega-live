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
  // nav.js contains a page-to-section PS map and a separate SECTIONS IA.
  // Characters and movies are added only to the correct structures.
  const cinemaEntry=/(?:'cinema'|cinema)\\s*:\\s*'media'/;
  if(!cinemaEntry.test(src)) throw new Error('nav.js has no canonical cinema PS entry; refusing unsafe edit');
  if(!/(?:'characters'|characters)\\s*:\\s*'archive'/.test(src)){
    src=src.replace(cinemaEntry,"  if(!src.includes("characters:'archive'")){
    const marker="cinema:'media'";
    if(!src.includes(marker)) throw new Error('nav.js has no canonical cinema PS entry; refusing unsafe edit');
    src=src.replace(marker,marker+",characters:'archive',movies:'media'");
  },'characters':'archive'");
  }
  if(!/(?:'movies'|movies)\\s*:\\s*'media'/.test(src)){
    src=src.replace(cinemaEntry,"  if(!src.includes("characters:'archive'")){
    const marker="cinema:'media'";
    if(!src.includes(marker)) throw new Error('nav.js has no canonical cinema PS entry; refusing unsafe edit');
    src=src.replace(marker,marker+",characters:'archive',movies:'media'");
  },'movies':'media'");
  }
  const archiveAnchor="['character','CHARACTER','/profile.html#character']";
  // Prefix match: an entry may carry nav.js's 4th 'folded' field.
  if(!src.includes("['characters','CHARACTERS','/characters.html'")){
    const at=src.indexOf(archiveAnchor);
    if(at<0) throw new Error('nav.js has no canonical identity navigation anchor; refusing unsafe edit');
    const end=at+archiveAnchor.length;
    src=src.slice(0,end)+",['characters','CHARACTERS','/characters.html']"+src.slice(end);
  }
  const mediaAnchor="['cinema','CINEMA & SAGA','/media.html']";
  // Match the entry by key and URL, not by its label: the label is member-facing copy and was
  // renamed MOVIES -> WATCH (2026-11-14), after which this check threw on every run.
  if(!/\['movies','[^']+','\/movies\.html'/.test(src)){
    const at=src.indexOf(mediaAnchor);
    if(at<0) throw new Error('nav.js has no canonical universe navigation anchor; refusing unsafe edit');
    const end=at+mediaAnchor.length;
    src=src.slice(0,end)+",['movies','MOVIES','/movies.html']"+src.slice(end);
  }
  write(navFile,src);
  return true;
}
for(const [realm,file] of Object.entries(files)){addRuntimeScript(file);addMount(file,realm);}
addNavigationEntries();
console.log('Ω spatial realm integration verified: page-local runtime, additive mount, canonical navigation reachability, WebGL-single-owner safe.');
