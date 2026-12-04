import assert from 'node:assert/strict';import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
function testRuntime(preview,items,assert){
 const seen=new Set();let frameCount=0,unavailable=0;
 for(const p of items){
  const local=p.importStatus==='real-upstream-html'?p.localSource:p.importStatus==='upstream-html-relay'?p.originalHtmlPath:'';
  const selectedSource=local?'local':p.liveDemo?'hosted':'none';
  const selectedUrl=local||p.liveDemo||'';
  const make=tag=>({tag,dataset:{},style:{},children:[],attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(){},append(...n){this.children.push(...n)},replaceChildren(...n){this.children=n;this.firstElementChild=n[0]},closest(){return null}});
  const content=make('content'),stage=make('stage'),caption=make('caption'),address=make('address');
  const data={textContent:JSON.stringify({id:p.id,name:p.name,mode:'immersive',selectedSource,selectedUrl,localSource:local,hostedUrl:p.liveDemo||'',demo:p.liveDemo||'',isRunnable:!!local,originalChildren:(p.originalChildren||[]).map(id=>({id,name:id}))})};
  const nodes={'vz-design-data':data,'vz-concept':content,'vz-stage':stage,'vz-preview-caption':caption,'vz-browser-address':address};
  const document={getElementById:id=>nodes[id]||null,querySelectorAll:()=>[],querySelector:()=>null,createElement:make,addEventListener(){}};
  const window={addEventListener(){}};
  const location={href:'https://veloryz.online/design/'+p.id+'/preview/',origin:'https://veloryz.online'};
  new Function('document','window','location','URL','setTimeout','clearTimeout',preview)(document,window,location,URL,()=>1,()=>{});
  const node=content.children[0];
  if(!selectedUrl){assert(node?.tag==='div','No fake website for '+p.id);unavailable++;continue;}
  assert(node?.tag==='iframe','Missing iframe '+p.id);
  assert(node.src=== (local?local+'?v=20261204-original-fix-v5&veloryz-studios':p.liveDemo),'Wrong iframe URL '+p.id);
  assert(!seen.has(node.src),'Duplicate iframe source '+p.id);seen.add(node.src);
  assert(local?!node.attrs.sandbox.includes('allow-same-origin'):node.attrs.sandbox.includes('allow-same-origin'),'Incorrect origin isolation '+p.id);
  assert(!node.attrs.sandbox.includes('allow-top-navigation'),'Unsafe top navigation '+p.id);
  assert(address.textContent===selectedUrl,'Wrong address '+p.id);
  frameCount++;
 }
 return {frameCount,unavailable};
}

const result=testRuntime(read('public/veloryz-design-preview.js'),JSON.parse(read('public/veloryz-open-designs.json')).items,assert);console.log('PASS: browser controller creates '+result.frameCount+' distinct actual iframe URLs; '+result.unavailable+' collections/unavailable sources get no fake design. Mock DOM only; no network/browser visibility claim.');
