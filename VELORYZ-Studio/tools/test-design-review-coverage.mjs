import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');const publicDir=path.join(root,'public');
const items=JSON.parse(fs.readFileSync(path.join(publicDir,'veloryz-open-designs.json'),'utf8')).items.filter(x=>x.enabled!==false);
const seen=new Set(),missing=[];let installed=0;
for(const d of items){assert.match(d.id,/^[a-z0-9-]+$/);assert(!seen.has(d.id));seen.add(d.id);if(d.importStatus==='real-upstream-html'){assert.equal(d.localSource,'/design-source-previews/'+d.id+'/index.html');const full=path.join(publicDir,d.localSource.slice(1));assert(fs.existsSync(full),d.id);assert.match(fs.readFileSync(full,'utf8'),/<html|<!doctype html/i);installed++}else missing.push(d.id)}
console.log(JSON.stringify({published:items.length,originalHtmlInstalled:installed,originalHtmlMissing:missing.length,missing},null,2));if(process.argv.includes('--require-all'))assert.equal(missing.length,0,'Original HTML still missing; do not claim full coverage');
