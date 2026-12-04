/* VELORYZ Studio premium project and full-site preview controller.
   Actual site motion runs in its own scrolling document; parent page never
   fakes the website scroll. Sandbox intentionally omits allow-same-origin. */
(()=>{'use strict';
const data=document.getElementById('vz-design-data');
const content=document.getElementById('vz-concept');
const stage=document.getElementById('vz-stage');
const caption=document.getElementById('vz-preview-caption');
if(!data||!content||!stage)return;
let design;
try{design=JSON.parse(data.textContent||'{}')}catch{return}
const live=design.mode==='immersive',id=design.id;
let frame=null,currentPercent=0,readyTimer=0,source=design.selectedSource||'none';
const hosted=()=>source==='hosted';
const sourceUrl=()=>design.selectedUrl||'';
function sourceUI(){stage.dataset.source=source;const address=document.getElementById('vz-browser-address');if(address){address.textContent=sourceUrl()||'Original source unavailable';address.title=address.textContent;}document.querySelectorAll('[data-vz-source][aria-pressed]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vzSource===source)));const audit=document.querySelector('[data-rv-audit]');if(audit)audit.disabled=hosted()||!design.localSource;const help=document.getElementById('vz-host-help');if(help)help.hidden=!hosted();}
const setStatus=message=>{if(caption)caption.textContent=message};
const escape=s=>String(s||'');
function updateProgress(value){
 currentPercent=Math.max(0,Math.min(100,Math.round(Number(value)||0)));
 const bar=document.getElementById('vz-progress-fill');
 const label=document.getElementById('vz-progress-text');
 if(bar)bar.style.transform='scaleX('+(currentPercent/100)+')';
 if(label)label.textContent=currentPercent+'%';
}
function placeholder(title,message){
 frame=null;clearTimeout(readyTimer);stage.dataset.previewState='unavailable';
 const box=document.createElement('div');box.className='vz-market-preview-unavailable';
 const mark=document.createElement('span');mark.textContent='VELORYZ / PREVIEW';
 const h=document.createElement('h2');h.textContent=title;
 const p=document.createElement('p');p.textContent=message;
 const a=document.createElement('a');a.href='/create/?reference='+encodeURIComponent(id);
 a.textContent='Customize with VELORYZ ↗';
 box.append(mark,h,p,a);if(design.demo&&/^https:\/\//.test(design.demo)){const source=document.createElement('a');source.href=design.demo;source.target='_blank';source.rel='noopener noreferrer';source.textContent='Open publisher demo ↗';box.append(source);}content.replaceChildren(box);setStatus(message);
}
function imagePreview(){
 clearTimeout(readyTimer);frame=null;stage.dataset.previewState='visual';updateProgress(0);
 if(!design.image)return placeholder('Preview under preparation','A full interactive website has not been installed for this project. You can use the visual direction in your VELORYZ project brief.');
 const img=document.createElement('img');
 img.className='vz-market-screenshot';img.src=design.image;
 img.decoding='async';img.referrerPolicy='no-referrer';
 img.alt=design.name+' — actual publisher or repository project media';
 img.addEventListener('error',()=>{
  if(!img.dataset.fallback&&design.fallbackImage&&img.src!==design.fallbackImage){
   img.dataset.fallback='yes';img.src=design.fallbackImage;return;
  }
  placeholder('Preview temporarily unavailable','The original media host cannot supply this preview right now. You can still request a tailored design from the Studio.');
 });
 content.replaceChildren(img);
 setStatus((design.previewKind==='upstream-screenshot'?'Source screenshot':design.previewKind==='github-repository-cover'?'Repository cover':'Source reference')+' · interactive preview unavailable');
}
function loadSite(){
 clearTimeout(readyTimer);sourceUI();stage.dataset.previewState='loading';updateProgress(0);frame=null;
 if(!sourceUrl()){if(live){placeholder(design.originalChildren?.length?'Choose an original design':'Original HTML not available',design.originalChildren?.length?'This is a collection. Select one of its actual source websites below.':'This record requires its original source or a verified application build. A screenshot is not an HTML preview.');if(Array.isArray(design.originalChildren)&&design.originalChildren.length){const list=document.createElement('div');list.style.cssText='display:flex;flex-wrap:wrap;gap:10px;max-height:45vh;overflow:auto;padding:12px';for(const item of design.originalChildren){if(!/^[a-z0-9-]+$/.test(item.id))continue;const a=document.createElement('a');a.href='/design/'+item.id+'/preview/?veloryz-studios';a.textContent=item.name+' ↗';list.append(a)}content.firstElementChild?.append(list)}return}placeholder('Original source unavailable','This design has no installed original source or publisher demo.');return}
 const iframe=document.createElement('iframe');
 iframe.className='vz-market-live-iframe';
 iframe.title=escape(design.name)+' — original website, scroll to explore';
 iframe.src=hosted()?sourceUrl():sourceUrl()+'?v=20261204-original-fix-v5&veloryz-studios';
 iframe.loading='eager';
 iframe.referrerPolicy='strict-origin-when-cross-origin';
 // Browser-enforced opaque origin isolates upstream source from Studio login/DOM.
 // Do NOT add allow-same-origin to this sandbox.
 if(hosted()&&new URL(sourceUrl(),location.href).origin!==location.origin){
  // The server permits only this exact external origin in frame-src, never self.
  iframe.setAttribute('sandbox','allow-scripts allow-same-origin allow-modals allow-pointer-lock');
 }else iframe.setAttribute('sandbox','allow-scripts allow-modals allow-pointer-lock');
 iframe.setAttribute('allow','fullscreen');
 iframe.addEventListener('load',()=>{
  if(frame!==iframe||stage.dataset.previewState==='ready')return;
  if(hosted()){clearTimeout(readyTimer);stage.dataset.previewState='hosted-unverified';setStatus('Publisher frame requested · content visibility cannot be confirmed across origins');return;}
  setStatus('Checking the original website assets…');
  command('report');
 },{once:true});
 iframe.addEventListener('error',()=>{if(frame!==iframe)return;placeholder('Website temporarily unavailable','The preview could not load. The Studio can still help you scope this direction.')},{once:true});
 frame=iframe;
 content.replaceChildren(iframe);
 readyTimer=setTimeout(()=>{if(frame===iframe&&stage.dataset.previewState!=='ready'){stage.dataset.previewState='unconfirmed';setStatus(hosted()?'Publisher site is loading or blocked · try the original link or HTML mode if available':'Original HTML loaded or loading · asset readiness not confirmed');}},18000);
 setStatus(hosted()?'Opening the original publisher website…':'Loading the real website...');
}
function command(name,delta=0){
 if(hosted()||!frame?.contentWindow)return;
 // No secrets or user data pass through the untrusted iframe boundary.
 frame.contentWindow.postMessage({type:'veloryz:preview-command',id,command:name,delta:Math.max(-1800,Math.min(1800,Math.round(delta)))},'*');
}
window.addEventListener('message',event=>{
 if(hosted()||!frame?.contentWindow||event.source!==frame.contentWindow)return;
 const msg=event.data;
 if(!msg||msg.id!==id)return;
 if(msg.type==='veloryz:preview-ready'){if(msg.ok===true){clearTimeout(readyTimer);stage.dataset.previewState='ready';setStatus('Interactive preview · scroll inside the website');}return;}
 if(msg.type!=='veloryz:preview-progress')return;
 const percent=Number(msg.percent);
 if(Number.isFinite(percent)&&percent>=0&&percent<=100)updateProgress(percent);
});
loadSite();
document.addEventListener('click',event=>{
 const control=event.target.closest('[data-vz-clean],[data-vz-source],[data-vz-device],[data-vz-restart],[data-vz-reload],[data-vz-fullscreen],[data-vz-close],#vz-made-with');
 if(!control)return;
 if(control.hasAttribute('data-vz-clean')){const u=new URL(location.href);u.searchParams.set('source','live');u.searchParams.set('clean','1');location.assign(u.href);return;}
 if(control.dataset.vzSource){const next=control.dataset.vzSource;if(next==='hosted'&&design.hostedUrl||next==='local'&&design.localSource){const u=new URL(location.href);u.searchParams.set('source',next==='hosted'?'live':'html');u.searchParams.delete('clean');location.assign(u.href);}return;}
 if(control.dataset.vzDevice){
  const width=control.dataset.vzDevice;
  if(!['desktop','tablet','mobile'].includes(width))return;
  stage.dataset.vzDevice=width;
  document.querySelectorAll('[data-vz-device]').forEach(button=>button.setAttribute('aria-pressed',String(button===control)));
  setStatus('Viewport: '+width+(hosted()?' · publisher website':stage.dataset.previewState==='ready'?' · interactive website':stage.dataset.previewState==='loading'?' · checking website':' · visual reference'));
  command('report');
  return;
 }
 if(control.matches('[data-vz-restart]')){if(hosted()){loadSite();return;}if(frame)command('top');else content.scrollTop=0;setStatus('Returned to the beginning of the preview');return}
 if(control.matches('[data-vz-reload]')){loadSite();return}
 if(control.matches('[data-vz-fullscreen]')){
  if(document.fullscreenElement){document.exitFullscreen?.().catch(()=>{});return}
  stage.requestFullscreen?.().catch(()=>setStatus('Fullscreen is unavailable on this device.'));
  return;
 }
 const dlg=document.getElementById('vz-studio-about');
 if(control.id==='vz-made-with'){if(dlg?.showModal)dlg.showModal();return}
 if(control.matches('[data-vz-close]'))dlg?.close?.();
});
const dlg=document.getElementById('vz-studio-about');
dlg?.addEventListener('click',event=>{if(event.target===dlg)dlg.close()});
// When user wheels over a static preview overlay (badge / shell), forward it to
// the real website instead of making the outer page move while the site stays put.
// Native mouse wheel *inside* the iframe remains untouched.
stage.addEventListener('wheel',event=>{
 if(hosted()||!frame||!design.isRunnable)return;
 if(event.target.closest('button,a'))return;
 event.preventDefault();
 command('wheel',event.deltaY);
},{passive:false});
// Full viewer is 100dvh and cannot scroll externally. Touch/mouse/trackpad
// inside the iframe scroll the source document itself, driving IntersectionObserver,
// CSS scroll timelines, Lenis, GSAP ScrollTrigger and native scroll effects.
if(live){
 window.addEventListener('wheel',event=>{
  if(hosted()||!frame||!design.isRunnable)return;
  if(event.target.closest('button,a,.vz-market-devices'))return;
  if(stage.contains(event.target)||event.target.closest('.vz-rv-inspector,.vz-rv-tools,.vz-rv-head,.vz-rv-foot'))return; // stage already forwards its overlay wheel
  event.preventDefault();command('wheel',event.deltaY);
 },{passive:false});
}
document.addEventListener('error',event=>{
 const node=event.target;
 if(!(node instanceof HTMLImageElement))return;
 if(!node.matches('.vz-market-cover,.vz-market-related-card img'))return;
 const fallback=node.dataset.fallbackSrc;
 if(fallback&&!node.dataset.fallbackTried&&node.src!==fallback){
  node.dataset.fallbackTried='1';node.src=fallback;
 }else node.style.opacity='.2';
},true);
})();
