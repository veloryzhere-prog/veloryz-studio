/**
 * VELORYZ Studio product-detail + immersive real-site preview.
 * The preview wrapper, price and custom work are Studio services;
 * original third-party source retains upstream authorship and licenses.
 * All source notices remain reachable at /legal/design-notices/.
 */
import catalog from '../public/veloryz-open-designs.json' with {type:'json'};
import {hostedPreviewUrl} from './design-hosted-preview';
export type DesignPreviewRecord={
 id:string;name:string;category:string;description:string;source:string;author:string;license:string;rights:string;
 price?:number;currency?:string;priceModel?:string;studioDeliverable?:string;studioLicense?:string;
 motion?:string;caution?:string;sourceType?:string;importStatus?:string;previewType?:string;
 originalTemplateId?:string;previewImage?:string;previewImageKind?:string;
 originalHtmlPath?:string;originalRepo?:string;originalRevision?:string;originalEntry?:string;originalLicenseUrl?:string;originalChildren?:string[];parentCollection?:string;localSource?:string;liveDemo?:string;assetMode?:string;image?:string;enabled?:boolean;
};
const map:Record<string,string>={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const esc=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>map[c]||c);
const https=(v:unknown)=>{try{const u=new URL(String(v));return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
const money=(n:number)=>'₹'+Math.round(n).toLocaleString('en-IN');
const sourcePath=(design:DesignPreviewRecord)=>{
 if(design.importStatus==='upstream-html-relay'&&typeof design.originalHtmlPath==='string'&&/^\/studio-original\/[a-z0-9-]+\/[a-z0-9-]+\/[a-zA-Z0-9_./-]+\.html$/.test(design.originalHtmlPath)&&!design.originalHtmlPath.split('/').some(x=>x==='..'||x==='.'))return design.originalHtmlPath;
 if(design.importStatus==='real-upstream-html'&&/^[a-z0-9-]+$/.test(design.id)&&
  design.localSource==='/design-source-previews/'+design.id+'/index.html')
  return design.localSource;
 return '';
};
const publicImage=(design:DesignPreviewRecord)=>{
 const publisher=https(design.previewImage||design.image);
 return {image:publisher?'/studio-preview-images/'+design.id:'',fallbackImage:publisher};
};
const head=(name:string,description:string,mode:'detail'|'immersive')=>
 '<!doctype html><html data-vz-editorial lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
 '<meta name="robots" content="noindex,follow"><meta name="theme-color" content="#17151a">'+
 '<title>'+esc(name)+' — '+(mode==='immersive'?'Immersive Live Preview':'Website Design')+' | VELORYZ Studio</title>'+
 '<meta name="description" content="'+esc(description)+'">'+
 '<link rel="icon" href="/assets/favicon.svg">'+
 '<link rel="stylesheet" href="/veloryz-design-preview.css?v=20261126-layout-repair">'+
 // Apply UI 2026 polish to the VELORYZ-owned detail wrapper, never the
 // third-party interactive website or the immersive preview iframe.
 (mode==='detail'?'<meta name="veloryz-ui-release" content="silk-ui-20261123-r5">'+
  '<link rel="stylesheet" href="/veloryz-ui-2026.css?v=20261123-route-r5">'+
  '<link rel="stylesheet" href="/veloryz-silk-2026.css?v=20261123-route-r5">'+
  '<script src="/veloryz-silk-2026.js?v=20261123-route-r5" defer></script>'+ 
  '<link rel="stylesheet" href="/reference-elegance-r5.css?v=20261123-editorial-r5">':'')+
 '<script src="/veloryz-design-preview.js?v=20261204-original-fix-v5" defer></script><link rel="stylesheet" href="/editorial-precision-r3.css?v=20261205-1"><script src="/editorial-precision-r3.js?v=20261205-1" defer></script></head>';
const brand=()=>'<a class="vz-market-brand" href="/" aria-label="VELORYZ Studio home"><img src="/assets/brand/official/Main-Dark-Ink-Transparent.webp" width="128" height="46" alt="VELORYZ Studio" decoding="async"><span class="vz-market-brand-text">VELORYZ<small>CREATIVE & TECHNOLOGY STUDIO</small></span></a>';
const referenceOnly=(p:DesignPreviewRecord)=>p.rights==='restricted'||/NO LICENSE|CC BY-NC|RESTRICTED|PROPRIETARY|COMMONS CLAUSE/i.test(p.license||'');
const hasPreview=(p:DesignPreviewRecord)=>Boolean(hostedPreviewUrl(p.liveDemo)||sourcePath(p));
export type PreviewSelection={kind:'local'|'hosted'|'none';url:string};
export function selectDesignSource(p:DesignPreviewRecord,requestUrl?:string):PreviewSelection{
 const local=sourcePath(p);const q=requestUrl?new URL(requestUrl).searchParams:new URLSearchParams();
 const live=hostedPreviewUrl(p.liveDemo,q.get('clean')!=='1');
 const same=live&&requestUrl&&new URL(live).origin===new URL(requestUrl).origin;
 const hosted=same?'':live;
 if(q.get('source')==='live'&&hosted)return {kind:'hosted',url:hosted};
 if(local)return {kind:'local',url:local};
 if(hosted)return {kind:'hosted',url:hosted};
 return {kind:'none',url:''};
}
const projectUrl=(p:DesignPreviewRecord)=>'/create/?reference='+encodeURIComponent(p.id)+'&estimate='+Math.round(p.price||6000);
const info=(p:DesignPreviewRecord)=>({
 id:p.id,name:p.name,localSource:sourcePath(p),...publicImage(p),isRunnable:Boolean(sourcePath(p)),
 fullPreviewUrl:'/design/'+p.id+'/preview/?veloryz-studios',price:p.price||6000,
 originalChildren:(p.originalChildren||[]).map(id=>catalogue.find(x=>x.id===id)).filter((x):x is DesignPreviewRecord=>Boolean(x)).map(x=>({id:x.id,name:x.name})),demo:https(p.liveDemo),hostedUrl:hostedPreviewUrl(p.liveDemo),previewKind:p.previewImageKind||'',mode:hasPreview(p)?'interactive':'visual'
});
const dataScript=(p:DesignPreviewRecord,mode:string,selection:PreviewSelection)=>{
 const json=JSON.stringify({...info(p),mode,selectedSource:selection.kind,selectedUrl:selection.url}).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
 return '<script id="vz-design-data" type="application/json">'+json+'</script>';
};
const headings:Record<string,string>={
 'Template Collections':'Ready for a stronger first impression.',
 'Ecommerce & B2B':'Built around better buying journeys.',
 'Grocery & Delivery':'A more memorable way to order.',
 'Logistics & Transport':'Move your brand forward.',
 'Project Management':'Clarity for complex workflows.',
 'SaaS & Dashboards':'Turn useful software into a great experience.',
 'Portfolio & Agency':'Let the work speak.',
 'Editorial & Publishing':'Stories worth spending time with.',
 'Education & Learning':'Make learning feel effortless.',
 'Travel & Hospitality':'An invitation to explore.',
 'Real Estate':'Give every property its own presence.',
 'Jobs & Hiring':'Great opportunities, thoughtfully presented.',
 'Community & Nonprofit':'A place for people to connect.',
 'Healthcare & Forms':'Useful experiences built on trust.',
 'Motion & Components':'Interaction with intention.',
 'Inspiration Only':'A direction worth discovering.'
};
const catalogue=catalog.items as DesignPreviewRecord[];
export function findDesignPreview(id:string,_cms:any[]=[]):DesignPreviewRecord|null{
 if(!/^[a-z0-9-]{2,100}$/.test(id))return null;
 const design=catalogue.find(p=>p.id===id&&p.enabled!==false);
 return design||null; // Retired originals and the old CMS gallery are not published.
}
function card(p:DesignPreviewRecord){
 const image=publicImage(p);
 const preview='/design/'+p.id+'/';
 return '<a class="vz-market-related-card" href="'+preview+'">'+
 (image.image?'<img src="'+esc(image.image)+'" alt="'+esc(p.name)+' preview" loading="lazy" decoding="async" data-fallback-src="'+esc(image.fallbackImage)+'">':'<span class="vz-market-noart">VELORYZ / DESIGN</span>')+
 '<span class="vz-market-related-meta"><span>'+esc(p.category)+'</span><b>From '+money(p.price||6000)+'</b></span>'+
 '<strong>'+esc(p.name)+'</strong><span class="vz-market-related-arrow" aria-hidden="true">↗</span></a>';
}
function modal(p:DesignPreviewRecord){
 return '<dialog id="vz-studio-about" class="vz-market-dialog" aria-labelledby="vz-studio-about-title">'+
 '<button class="vz-market-close" type="button" data-vz-close aria-label="Close Studio information">×</button>'+
 '<span class="vz-market-dialog-mark">V.</span><span class="vz-market-eyebrow">THE VELORYZ STUDIO EXPERIENCE</span>'+
 '<h2 id="vz-studio-about-title">Previewed with VELORYZ.</h2>'+
 '<p>Discover, preview and customize a digital experience with the VELORYZ team. The preview controls and project service are provided by VELORYZ. Some design source may be independently authored and is subject to its own terms.</p>'+
 '<div class="vz-market-dialog-actions"><a class="vz-market-btn" href="'+projectUrl(p)+'">Start your project ↗</a><a href="/studio/">About VELORYZ Studio ↗</a></div>'+
 '</dialog>';
}
function deviceControls(){
 return '<div class="vz-market-devices" role="group" aria-label="Choose preview device">'+
 '<button type="button" data-vz-device="desktop" aria-pressed="true" title="Desktop preview">▤ <span>Desktop</span></button>'+
 '<button type="button" data-vz-device="tablet" aria-pressed="false" title="Tablet preview">▥ <span>Tablet</span></button>'+
 '<button type="button" data-vz-device="mobile" aria-pressed="false" title="Mobile preview">▯ <span>Mobile</span></button></div>';
}
function previewStage(p:DesignPreviewRecord,immersive=false,selection=selectDesignSource(p)){
 return '<div class="vz-market-device-shell" id="vz-stage" data-vz-device="desktop">'+
 '<div class="vz-market-browser"><div class="vz-market-dots" aria-hidden="true"><i></i><i></i><i></i></div>'+
 '<span class="vz-market-browser-address" id="vz-browser-address" title="'+esc(selection.url||p.id)+'">'+esc(selection.url||'Choose a source')+'</span><span>VELORYZ VIEW</span></div>'+
 '<div class="vz-market-display" id="vz-concept" aria-label="Actual design preview" aria-live="polite">'+
 (selection.url?'<iframe data-vz-initial class="vz-market-live-iframe" title="'+esc(p.name)+' — original website" src="'+esc(selection.kind==='hosted'?selection.url:selection.url+'?v=20261204-original-fix-v5&veloryz-studios')+'" sandbox="'+(selection.kind==='hosted'?'allow-scripts allow-same-origin allow-modals allow-pointer-lock':'allow-scripts allow-modals allow-pointer-lock')+'" referrerpolicy="no-referrer" allow="fullscreen" loading="eager"></iframe>':'<div class="vz-market-loading">Choose an original source to preview.</div>')+'</div>'+
 '<button id="vz-made-with" class="vz-market-watermark" type="button" aria-haspopup="dialog" aria-controls="vz-studio-about" title="About the VELORYZ preview experience">'+
 '<strong>V.</strong><span>Preview by <b>VELORYZ</b></span><span aria-hidden="true">↗</span></button>'+
 '</div>';
}
export function renderDesignPreview(p:DesignPreviewRecord,selection=selectDesignSource(p)):string{
 const image=publicImage(p),price=money(p.price||6000),url='/design/'+p.id+'/preview/?veloryz-studios';
 const related=catalogue.filter(x=>x.enabled!==false&&x.id!==p.id).sort((a,b)=>Number(b.category===p.category)-Number(a.category===p.category)||a.name.localeCompare(b.name)).slice(0,3);
 const isLive=hasPreview(p);
 const slug=esc(p.id),name=esc(p.name);
 const imageHTML=image.image?'<img class="vz-market-cover" src="'+esc(image.image)+'" data-fallback-src="'+esc(image.fallbackImage)+'" alt="Original visual reference for '+name+'" decoding="async">':'<div class="vz-market-cover-none">VELORYZ / '+name+'</div>';
 const title=head(p.name,p.description,'detail');
 return title+'<body class="vz-market-body"><a class="vz-market-skip" href="#main">Skip to main content</a><div class="vz-market-site">'+
 '<header class="vz-market-nav">'+brand()+'<nav aria-label="Primary navigation"><a href="/design/">All designs</a><a href="/studio/">Studio</a><a class="vz-market-nav-cta" href="'+projectUrl(p)+'">Start a project ↗</a></nav></header>'+
 '<main id="main"><div class="vz-market-breadcrumb"><a href="/design/">Design Collection</a><span>/</span><span>'+esc(p.category)+'</span><span>/</span><strong>'+name+'</strong></div>'+
 '<section class="vz-market-project-hero vz-r3-detail-layout"><div class="vz-market-project-lead"><span class="vz-market-eyebrow"><i></i> VELORYZ STUDIO / CURATED EXPERIENCE · '+esc(p.category)+'</span>'+
 '<h1>'+name+'</h1><p>'+esc(p.description)+'</p>'+
 '<div class="vz-market-hero-tags"><span>'+esc(isLive?'Interactive original-site preview':'Visual design reference')+'</span><span>Customizable with VELORYZ</span><span>Responsive project scope</span></div>'+
 '<div class="vz-market-hero-actions"><a class="vz-market-btn" href="'+url+'">'+(isLive?'View interactive preview':'View source reference')+' <span>↗</span></a><a class="vz-market-textbtn" href="#vz-market-overview">Project overview ↓</a></div></div>'+
 '<section class="vz-market-hero-image">'+imageHTML+'<a href="'+url+'" class="vz-market-image-play"><span>↗</span> '+(isLive?'Open immersive preview':'Explore source reference')+'</a>'+
 '<div class="vz-market-image-credit"><span>VELORYZ DESIGN COLLECTION</span><span>PROJECT '+slug.toUpperCase()+'</span></div></section>'+
 '<aside class="vz-market-pricebox" aria-label="Starting project pricing"><span>STARTING FROM</span><div>'+price+'<small>INR</small></div><p>Estimated starting price for a VELORYZ Studio customization project.</p>'+
 '<p>Recorded source license: '+esc(p.license||'Unverified')+'. '+(referenceOnly(p)?'Reference only: request an independent design; reuse is not offered.':'Source and asset rights require verification before reuse.')+'</p><a href="/legal/design-notices/#'+esc(p.id)+'">Source and licensing details ↗</a><a class="vz-market-btn" href="'+projectUrl(p)+'">'+(referenceOnly(p)?'Discuss an independent design':'Request a scoped build')+' ↗</a><span class="vz-market-price-note">No payment taken here · Final scope & rights confirmed before agreement</span></aside></section>'+
 '<section class="vz-market-editorial" id="vz-market-overview"><div class="vz-market-editorial-head"><span class="vz-market-eyebrow">01 / THE CONCEPT</span><h2>'+esc(headings[p.category]||'Build something distinctive.')+'</h2></div>'+
 '<div class="vz-market-editorial-copy"><p>'+esc(p.description)+' This design is part of a collection of real digital references selected by VELORYZ for custom website and interface projects.</p>'+
 '<div class="vz-market-specs"><div><span>Discipline</span><strong>'+esc(p.category)+'</strong></div><div><span>Experience</span><strong>'+esc(isLive?'Live interactive website':'Visual design exploration')+'</strong></div><div><span>Studio starting estimate</span><strong>'+price+'</strong></div><div><span>Delivery</span><strong>Scoped with the VELORYZ team</strong></div></div></div></section>'+
 '<section class="vz-market-preview-section" id="vz-preview"><div class="vz-market-section-heading"><div><span class="vz-market-eyebrow">02 / EXPLORE THE EXPERIENCE</span><h2>A closer look.<br><em>Every interaction.</em></h2></div><a href="'+url+'" class="vz-market-outline-btn">'+(isLive?'Launch interactive preview':'Open visual reference')+' <span>↗</span></a></div>'+
 '<div class="vz-market-toolbar"><span class="vz-market-toolbar-title"><i></i> PREVIEW / VELORYZ</span>'+deviceControls()+
 '<a href="'+url+'" class="vz-market-preview-launch">View site in immersive mode ↗</a></div>'+
 '<div class="vz-market-stage-wrap">'+previewStage(p,false,selection)+'</div>'+
 '<div class="vz-market-preview-foot"><span id="vz-preview-caption">Scroll inside the preview, or launch the full experience.</span><div><button type="button" data-vz-reload>Reload ↻</button><a href="'+url+'">Full page ↗</a></div></div></section>'+
 '<section class="vz-market-services"><span class="vz-market-eyebrow">03 / MAKE IT YOURS</span><div class="vz-market-services-grid"><h2>Designed for your idea.<br><em>Built by our studio.</em></h2>'+
 '<div><p>Start with this direction and work with VELORYZ on the structure, content, motion, responsiveness and integrations that matter for your project.</p>'+
 '<div class="vz-market-include"><span>01 — Discovery and scope</span><span>02 — Visual customization</span><span>03 — Responsive implementation</span><span>04 — Performance and interaction review</span><span>05 — Deployment and handoff planning</span></div>'+
 '<a class="vz-market-btn" href="'+projectUrl(p)+'">Discuss this project <span>↗</span></a></div></div></section>'+
 '<section class="vz-market-related"><div class="vz-market-related-head"><div><span class="vz-market-eyebrow">04 / KEEP DISCOVERING</span><h2>More to explore.</h2></div><a href="/design/">View entire collection ↗</a></div>'+
 '<div class="vz-market-related-grid">'+related.map(card).join('')+'</div></section>'+
 '</main><footer class="vz-market-footer">'+brand()+'<span>Independent creative & technology studio.</span><div><a href="/design/">Design Collection</a><a href="/legal/design-notices/">Legal notices</a></div></footer></div>'+
 dataScript(p,'detail',selection)+modal(p)+'</body></html>';
}
export function renderDesignFullPreview(p:DesignPreviewRecord,selection=selectDesignSource(p)):string{
 const back='/design/'+p.id+'/',name=esc(p.name),local=Boolean(sourcePath(p)),hosted=Boolean(hostedPreviewUrl(p.liveDemo));
 const active=catalogue.filter(x=>x.enabled!==false);
 const options=active.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===p.id?' selected':'')+'>'+esc(x.name)+(hostedPreviewUrl(x.liveDemo)?' · Hosted':sourcePath(x)?' · HTML':x.originalChildren?.length?' · Collection':' · Reference')+'</option>').join('');
 const index=active.findIndex(x=>x.id===p.id);
 const link=(x:DesignPreviewRecord|undefined,label:string)=>x?'<a class="vz-rv-icon" href="/design/'+esc(x.id)+'/preview/?veloryz-studios" aria-label="'+label+'">'+label+'</a>':'';
 return head(p.name,p.description,'immersive').replace('</head>','<link rel="stylesheet" href="/design-review-studio.css?v=5"><script src="/design-review-studio.js?v=5" defer></script></head>')+
 '<body class="vz-market-body vz-market-immersive vz-rv"><a class="vz-market-skip" href="#vz-concept">Skip to design preview</a>'+
 '<div class="vz-market-immersive-app vz-rv-app"><header class="vz-market-immersive-head vz-rv-head">'+brand()+
 '<div class="vz-rv-title"><a href="/design/">Design library</a><span> / </span><strong>'+name+'</strong><small>'+esc(p.category)+'</small></div>'+
 '<nav><a href="'+back+'">Details</a><button type="button" data-rv-save>Save</button><button type="button" data-rv-share>Share</button><a class="vz-market-preview-start" href="'+projectUrl(p)+'">Create your brief ↗</a></nav></header>'+
 '<div class="vz-market-immersive-tools vz-rv-tools"><div class="vz-rv-switch">'+link(active[index-1],'Previous')+'<label class="vz-rv-sr" for="vz-rv-select">Select design</label><select id="vz-rv-select">'+options+'</select>'+link(active[index+1],'Next')+'</div>'+
 deviceControls()+'<div class="vz-rv-source-controls" role="group" aria-label="Preview source">'+(hosted?'<button type="button" data-vz-source="hosted" aria-pressed="'+(selection.kind==='hosted')+'">Live website</button>':'')+(local?'<button type="button" data-vz-source="local" aria-pressed="'+(selection.kind==='local')+'">Original HTML</button>':'')+'</div><div class="vz-market-actions"><button data-vz-restart type="button">↑ Top</button><button data-vz-reload type="button">↻ Reload</button><button data-vz-fullscreen type="button">⛶ Expand</button><button data-rv-panel type="button" aria-expanded="true" aria-controls="vz-rv-inspector">Inspector</button></div></div>'+
 '<div class="vz-rv-work"><main class="vz-market-immersive-canvas vz-rv-canvas" id="vz-immersive-canvas">'+previewStage(p,true,selection)+(hosted?'<div class="vz-rv-host-help" id="vz-host-help"><span>External website · publisher may block embedding. Switch to original HTML when available.</span><a href="'+esc(hostedPreviewUrl(p.liveDemo))+'" target="_blank" rel="noopener noreferrer">Open original ↗</a><button type="button" data-vz-clean>Retry without URL tag</button>'+(local?'<button type="button" data-vz-source="local">Use original HTML instead</button>':'')+'</div>':'')+'</main>'+
 '<aside id="vz-rv-inspector" class="vz-rv-inspector" aria-label="Design inspector"><div class="vz-rv-inspect-head"><span class="vz-rv-kicker">VELORYZ / DESIGN INTELLIGENCE</span><h1>'+name+'</h1><p>'+esc(p.description)+'</p><span class="vz-rv-status">'+(hosted?'Publisher-hosted original · embedding unverified':local?(p.originalHtmlPath?'Original upstream HTML · pinned source':'Original HTML installed'):(p.originalChildren?.length?'Original template collection':'Original HTML not installed'))+'</span></div>'+
 '<div class="vz-rv-tabs" role="tablist" aria-label="Inspector sections">'+['Overview','Audit','Review','Brief'].map((label,i)=>'<button type="button" role="tab" id="vz-rv-tab-'+i+'" aria-controls="vz-rv-panel-'+i+'" aria-selected="'+(i===0)+'" tabindex="'+(i===0?0:-1)+'" data-rv-tab="'+i+'">'+label+'</button>').join('')+'</div>'+
 '<section class="vz-rv-section" role="tabpanel" id="vz-rv-panel-0" aria-labelledby="vz-rv-tab-0"><h2>Source & identity</h2><dl><dt>Design ID</dt><dd>'+esc(p.id)+'</dd><dt>Creator</dt><dd>'+esc(p.author||'Not recorded')+'</dd><dt>License</dt><dd>'+esc(p.license||'Unverified')+'</dd><dt>Preview</dt><dd>'+(hosted?'Publisher website in isolated browser; availability depends on host':local?'Original source in isolated browser':'Source reference only; not a working local preview')+'</dd></dl><a href="/legal/design-notices/#'+esc(p.id)+'">Source notices ↗</a>'+
 (https(p.source)?'<a href="'+esc(https(p.source))+'" target="_blank" rel="noopener noreferrer">Original publisher/source ↗</a>':'')+
 (https(p.liveDemo)?'<a href="'+esc(hostedPreviewUrl(p.liveDemo))+'" target="_blank" rel="noopener noreferrer">Publisher live demo ↗</a>':'')+
 (p.originalChildren?.length?'<h2>Individual original designs</h2><p>Each item opens its own real source preview.</p>'+p.originalChildren.map(id=>catalogue.find(x=>x.id===id)).filter((x):x is DesignPreviewRecord=>Boolean(x)).map(x=>'<a href="/design/'+esc(x.id)+'/preview/?veloryz-studios">'+esc(x.name)+' ↗</a>').join(''):'')+
 (p.originalLicenseUrl?'<a href="'+esc(https(p.originalLicenseUrl))+'" target="_blank" rel="noopener noreferrer">Original license ↗</a><p class="vz-rv-note">Pinned upstream revision: '+esc(p.originalRevision)+'</p>':'')+
 (!local&&!hosted&&!p.originalChildren?.length?'<p class="vz-rv-note">Actual licensed HTML or a production build is still required. No substitute design is generated.</p>':'')+'</section>'+
 '<section class="vz-rv-section" role="tabpanel" hidden id="vz-rv-panel-1" aria-labelledby="vz-rv-tab-1"><h2>Browser observations</h2><p>Measure the actual preview at the selected viewport. These are limited DOM observations, not a Lighthouse score or human design rating.</p><button class="vz-rv-primary" type="button" data-rv-audit '+(!local?'disabled':'')+'>Run viewport checks</button><p id="vz-rv-audit-status" role="status">'+(local?'Not measured yet.':'Original HTML required.')+'</p><dl id="vz-rv-audit-results"></dl><p class="vz-rv-note">Automated visual quality, full accessibility, performance, and functionality require additional independent testing.</p></section>'+
 '<section class="vz-rv-section" role="tabpanel" hidden id="vz-rv-panel-2" aria-labelledby="vz-rv-tab-2"><h2>Design feedback</h2><p>No verified per-design review feed is connected. Write firsthand observations for this design; your draft remains on this device until exported.</p><form id="vz-rv-review"><label>Display name<input name="name" maxlength="60" required autocomplete="nickname"></label><label>Rating<select name="rating" required><option value="">Select rating</option><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Mixed</option><option value="2">2 — Needs work</option><option value="1">1 — Poor</option></select></label><label>Your real experience<textarea name="review" minlength="25" maxlength="800" required rows="5"></textarea></label><label>Improvement suggestion<textarea name="improvement" maxlength="300" rows="3"></textarea></label><label class="vz-rv-check"><input type="checkbox" name="confirm" required> This is my genuine experience of this design.</label><button class="vz-rv-primary" type="submit">Save private review draft</button><button type="button" data-rv-export-review>Export review draft</button><p id="vz-rv-review-status" role="status"></p></form></section>'+
 '<section class="vz-rv-section" role="tabpanel" hidden id="vz-rv-panel-3" aria-labelledby="vz-rv-tab-3"><h2>Make it yours.</h2><p>Your brief is linked to this exact design. Source rights and scope must be checked before reuse.</p><form id="vz-rv-brief"><label>Business / project name<input name="business" required maxlength="120"></label><label>Target audience<input name="audience" maxlength="200"></label><label>What should stay?<textarea name="keep" rows="3" maxlength="1000"></textarea></label><label>What should change?<textarea name="change" rows="4" maxlength="1500"></textarea></label><label>Required pages and features<textarea name="features" rows="4" maxlength="1500"></textarea></label><label>Budget preference<input name="budget" maxlength="100"></label><label>Timeline preference<input name="timeline" maxlength="100"></label><button class="vz-rv-primary" type="submit">Save brief & export</button><p id="vz-rv-brief-status" role="status"></p></form><a class="vz-rv-primary" href="'+projectUrl(p)+'">Continue to project creator ↗</a><p class="vz-rv-note">Download your brief to attach to the project request. The saved local draft is not automatically submitted.</p></section></aside></div>'+
 '<footer class="vz-market-immersive-bottom vz-rv-foot"><span id="vz-preview-caption">Checking preview availability…</span><div class="vz-market-progress" aria-label="Website scroll progress"><span id="vz-progress-fill"></span></div><span id="vz-progress-text">0%</span><a href="/design/">Back to library ↗</a></footer></div>'+
 dataScript(p,'immersive',selection)+modal(p)+'</body></html>';
}
