import releaseBuild from './release-build.json';
import articles from './knowledge-v8-articles.json';
import legacyProjectDocs from '../public/docs-library.json';
import legacyStudioDocs from '../public/studio-docs-catalog.json';
import {renderHtmlDocument} from './docs-server-html';
type Article = (typeof articles)[number];
type Edit = {visible?:boolean;title?:string;summary?:string;markdown?:string};
const esc=(s:unknown)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const normalize=(p:string)=>p.replace(/\/index\.html$/,'').replace(/\.html$/,'').replace(/\/+$/,'')||'/';
const collections=[['/docs','All documentation','सभी दस्तावेज़','all'],['/help/studio','Help Centre','सहायता केंद्र','help'],['/docs/studio','Studio handbook','स्टूडियो पुस्तिका','studio'],['/docs/project-guides','Project creator guides','प्रोजेक्ट गाइड','guides'],['/docs/field-notes','Field guides','व्यावहारिक गाइड','field']];
const trust=[['/privacy/','Privacy policy','गोपनीयता नीति'],['/cookies/','Cookies & storage','कुकी और स्टोरेज'],['/privacy/choices/','Privacy choices','गोपनीयता विकल्प'],['/terms/','Website terms','वेबसाइट की शर्तें'],['/docs/copyright.html','Copyright & licensing','कॉपीराइट और लाइसेंस'],['/.well-known/security.txt','Security contact','सुरक्षा संपर्क']];
const publicPaths=new Set(['/','/create','/book','/contact','/support','/help/assistant','/report-bug','/design','/designs','/pricing','/work','/studio','/motion','/motion-hub','/journey','/process','/services','/developers','/privacy','/cookies','/terms','/privacy/choices','/payments','/client','/legal/design-notices','/sitemap','/sitemap.xml','/trust','/reviews','/roadmap','/veloryz','/velori','/teamjob','/.well-known/security.txt']);
const alias=new Map(articles.flatMap(a=>[[normalize(a.path),normalize(a.path)],[normalize(a.reader),normalize(a.path)]] as [string,string][]));
export const knowledgeRoutes:Record<string,string>=Object.fromEntries([...articles.map(a=>[normalize(a.path),a.title]),...collections.map(c=>[c[0],c[1]]),['/trust','Trust centre']]);
const indexPaths=new Set(collections.map(c=>c[0]));

/** Owner editor reads the same article body selected by the public renderer. */
export function documentationSource(requested:string|null){
 const entries=new Map<string,{id:string;path:string;title:string;summary:string;category:string;markdown:string;status:string;renderer:string}>();
 for(const d of legacyProjectDocs.documents){
  const path='/docs/'+d.id;
  entries.set(path,{id:d.id,path,title:d.label,summary:d.description,category:d.category||'Service guides',markdown:d.markdown,status:'guide',renderer:'legacy'});
 }
 for(const d of legacyStudioDocs.articles){
  const path=normalize(d.path);
  if(!indexPaths.has(path)&&!entries.has(path))entries.set(path,{id:d.id,path,title:d.title,summary:d.summary,category:d.category,markdown:d.markdown,status:['reviewed','draft'].includes(d.status)?d.status:'guide',renderer:'legacy'});
 }
 for(const a of articles){
  const path=normalize(a.path);
  if(!indexPaths.has(path))entries.set(path,{id:a.id,path,title:a.title,summary:a.task,category:a.category,markdown:a.body,status:'draft',renderer:'knowledge-v8'});
 }
 if(requested!==null){
  const path=normalize(requested);
  const record=entries.get(path);
  return record?{...record,canonical:knowledgeCanonical(path)}:null;
 }
 return {items:[...entries.values()].map(({markdown,...row})=>({...row,canonical:knowledgeCanonical(row.path),length:markdown.length})),collections:[...indexPaths].map(path=>({path,canonical:knowledgeCanonical(path)})),overrideLimit:180};
}

export const knowledgeCanonical=(p:string)=>indexPaths.has(p)?p+'/index.html':p.startsWith('/docs/')||p.startsWith('/help/studio/')?p+'.html':p;
const href=(p:string,hi=false)=>{
 const [raw,fragment]=p.split('#',2);const clean=normalize(raw),target=alias.get(clean)||clean;
 if(!publicPaths.has(target)&&!Object.hasOwn(knowledgeRoutes,target))return '';
 return knowledgeCanonical(target)+(hi&&Object.hasOwn(knowledgeRoutes,target)?'?lang=hi':'')+(fragment?'#'+encodeURIComponent(fragment):'');
};
const link=(p:string,label:string,hi=false,cls='')=>{const to=href(p,hi);return to?'<a href="'+esc(to)+'"'+(cls?' class="'+esc(cls)+'"':'')+'>'+esc(label)+'</a>':esc(label)};
const ext=(u:string,t:string)=>{try{const x=new URL(u);if(x.protocol==='https:'&&!x.username&&!x.password)return '<a href="'+esc(x.href)+'" rel="noopener noreferrer">'+esc(t)+' ↗</a>'}catch{}return esc(t)};
function prose(source:string,hi:boolean){
 let out='',toc:{id:string;title:string}[]=[],para:string[]=[],list:string[]=[],code:string[]=[],fenced=false;
 const inline=(s:string)=>s.split(/(\[[^\]\n]+\]\([^\s)]+\)|\x60[^\x60\n]+\x60|\*\*[^*\n]+\*\*)/g).map(part=>{
 const m=part.match(/^\[([^\]\n]+)\]\(([^\s)]+)\)$/);if(m){if(m[2].startsWith('/')&&!m[2].startsWith('//')&&!m[2].includes('\\'))return link(m[2],m[1],hi);if(m[2].startsWith('https://')){try{const u=new URL(m[2]);if(u.hostname==='veloryz.online')return link(u.pathname,m[1],hi)}catch{}return ext(m[2],m[1])}return esc(m[1])}
 if(part.startsWith('\x60')&&part.endsWith('\x60'))return '<code>'+esc(part.slice(1,-1))+'</code>';
 if(part.startsWith('**')&&part.endsWith('**'))return '<strong>'+esc(part.slice(2,-2))+'</strong>';return esc(part);
 }).join('');
 const flush=()=>{if(para.length){out+='<p>'+inline(para.join(' '))+'</p>';para=[]}if(list.length){out+='<ul>'+list.map(x=>'<li>'+inline(x)+'</li>').join('')+'</ul>';list=[]}};
 for(const line of String(source).split(/\r?\n/)){if(/^\s*(~~~|\x60\x60\x60)/.test(line)){flush();if(fenced){out+='<pre><code>'+esc(code.join('\n'))+'</code></pre>';code=[]}fenced=!fenced;continue}if(fenced){code.push(line);continue}
 const h=line.match(/^(#{1,5})\s+(.+)$/);if(h){flush();const id='section-'+(toc.length+1),level=Math.min(5,h[1].length+1);toc.push({id,title:h[2]});out+='<h'+level+' id="'+id+'">'+inline(h[2])+'</h'+level+'>';continue}
 const item=line.match(/^\s*(?:[-*]|\d+[.)])\s+(.+)$/);if(item){if(para.length)flush();list.push(item[1]);continue}if(!line.trim()){flush();continue}if(list.length)flush();para.push(line.trim())}
 flush();if(code.length)out+='<pre><code>'+esc(code.join('\n'))+'</code></pre>';return {out,toc};
}
const tasks=[['/help/studio/getting-started','Get started','What Veloryz offers and where to begin.','शुरू करें','स्टूडियो की सेवाएँ और पहला कदम।'],['/help/studio/create-project','Start a project','Prepare a brief, choose a direction and submit a request.','प्रोजेक्ट शुरू करें','ब्रीफ, डिज़ाइन और अनुरोध तैयार करें।'],['/docs/pricing','Understand pricing','Estimates, features, exclusions and quotation.','कीमत समझें','अनुमान, सुविधाएँ और अंतिम कोटेशन।'],['/docs/client-portal','Access your project','Invitations, project references and private collaboration.','अपने प्रोजेक्ट तक पहुँचें','निमंत्रण, संदर्भ और निजी सहयोग।'],['/help/studio/troubleshooting','Fix a problem','Find a safe recovery path before contacting support.','समस्या हल करें','सहायता से पहले सुरक्षित जाँच करें।'],['/trust','Privacy & security','Understand information handling and manage choices.','गोपनीयता और सुरक्षा','डेटा उपयोग और विकल्प समझें।']];
const faq=[['How do I start a project?','Use Create to prepare your requirements and budget. An enquiry is not an accepted contract; the team confirms scope and quotation.','/create','प्रोजेक्ट कैसे शुरू करें?','Create में आवश्यकताएँ और बजट भरें। अनुरोध के बाद टीम कार्यक्षेत्र और कीमत की पुष्टि करती है।'],['Where is my client invitation?','Keep the public project reference. Never share your activation token. Contact the team if the invitation is missing or expired.','/docs/client-portal','मेरा निमंत्रण कहाँ है?','प्रोजेक्ट संदर्भ रखें। सक्रियण टोकन साझा न करें। निमंत्रण न मिलने पर टीम से संपर्क करें।'],['How do I report a bug?','Share the URL, device, expected and actual result, plus a redacted screenshot.','/report-bug','बग कैसे रिपोर्ट करें?','URL, डिवाइस, अपेक्षित और वास्तविक परिणाम दें।'],['Can I delete my data?','Use the privacy centre to find the request process. Clearing local browser data does not delete server records.','/privacy','क्या मैं डेटा हटा सकता हूँ?','गोपनीयता केंद्र में अनुरोध का तरीका देखें।']];
const shortcuts=[['/docs','Documentation','दस्तावेज़'],['/help/studio','Help Centre','सहायता केंद्र'],['/trust','Trust','विश्वास'],['/sitemap','Site map','साइट मानचित्र'],['/motion-hub','Motion Hub','मोशन हब']];
const footerLinks=[...shortcuts,['/help/assistant','Help AI','सहायता AI'],['/support','Support AI','सपोर्ट AI'],['/contact','Contact team','टीम से संपर्क'],...trust,['/sitemap.xml','XML sitemap','XML साइटमैप']];
const hia:Record<string,string>={'कीमत':'pricing','निमंत्रण':'invitation','गोपनीयता':'privacy','मोबाइल':'mobile','प्रोजेक्ट':'project','सुरक्षा':'security','कुकी':'cookie','सहायता':'support','भुगतान':'payment','डिज़ाइन':'design','बग':'bug'};
export function knowledgeResponse(request:Request,path:string,edits:Record<string,Edit>,origin:string):Response|null{
 const p=alias.get(path)||path;
 if(!Object.hasOwn(knowledgeRoutes,p))return null;
 if(edits[p]?.visible===false)return null;
 const u=new URL(request.url),hi=u.searchParams.get('lang')==='hi',t=(en:string,h:string)=>hi?h:en;
 const all=articles.filter(a=>edits[normalize(a.path)]?.visible!==false);
 const title=(a:Article)=>edits[normalize(a.path)]?.title||a.title;
 const summary=(a:Article)=>edits[normalize(a.path)]?.summary||a.task;
 const top='<a class="k8-skip" href="#main">'+t('Skip to content','मुख्य सामग्री')+'</a><header class="k8-top"><a href="/" class="k8-brand"><img alt="VELORYZ" src="/assets/brand/official/Main-Dark-Ink-Transparent.webp"> <span>/ '+t('Knowledge','ज्ञान केंद्र')+'</span></a><nav class="k8-links" aria-label="Knowledge shortcuts">'+shortcuts.map(([r,en,h])=>link(r,t(en,h),hi)).join(' ')+'<a hreflang="en" href="'+esc(knowledgeCanonical(p))+'">English</a><a hreflang="hi" href="'+esc(knowledgeCanonical(p)+'?lang=hi')+'">हिन्दी</a></nav></header>';
 const foot='<nav class="k8-foot" aria-label="Knowledge and privacy links">'+footerLinks.map(([r,en,h])=>link(r,t(en,h),hi)).join(' ')+'</nav>';
 const support='<section class="k8-support"><div><h2>'+t('Still need a hand?','अभी भी सहायता चाहिए?')+'</h2><p>'+t('Ask the Help AI or contact the studio for project-specific help. Never send passwords or invitation codes.','सहायता AI या स्टूडियो टीम से संपर्क करें। पासवर्ड या निमंत्रण कोड न भेजें।')+'</p></div><div class="k8-links">'+link('/help/assistant',t('Ask Help AI','सहायता पूछें'),hi,'k8-button')+link('/contact',t('Contact team','टीम से संपर्क'),hi,'k8-button light')+'</div></section>';
 const task=(a:string[])=>'<a class="k8-task" href="'+esc(href(a[0],hi))+'"><strong>'+esc(t(a[1],a[3]))+'</strong><p>'+esc(t(a[2],a[4]))+'</p><span>'+t('Open guide','गाइड खोलें')+' ↗</span></a>';
 const collection=collections.find(c=>c[0]===p);
 const scoped=(kind:string)=>all.filter(a=>kind==='all'||a.kind===kind);
 const nav='<nav class="k8-dirnav" aria-label="Documentation collections">'+collections.map(([r,en,h,k])=>'<a href="'+esc(href(r,hi))+'"'+(r===p?' aria-current="page"':'')+'>'+esc(t(en,h))+'<span>'+scoped(k).length+'</span></a>').join('')+link('/trust',t('Trust & policies','विश्वास और नीतियाँ'),hi)+'</nav>';
 let html='',pageTitle=knowledgeRoutes[p],description='VELORYZ Studio knowledge workspace and practical project guidance.';
 if(collection){
  const items=scoped(collection[3]),q=(u.searchParams.get('q')||'').slice(0,160).trim(),category=u.searchParams.get('category')||'',full=u.searchParams.get('full')==='1';
  const terms=q.toLowerCase().split(/\s+/).filter(Boolean).map(w=>hia[w]||w);
  let results=items.filter(a=>!category||a.category===category).map(a=>({a,score:terms.reduce((s,w)=>s+(title(a).toLowerCase().includes(w)?30:(summary(a)+' '+a.category+' '+a.path).toLowerCase().includes(w)?12:full&&a.body.toLowerCase().includes(w)?1:-1000),0)})).filter(x=>x.score>=0).sort((a,b)=>b.score-a.score).map(x=>x.a);
  const page=Math.min(Math.max(1,Math.ceil(results.length/14)),Math.max(1,Number.parseInt(u.searchParams.get('page')||'1')||1));
  const urlPage=(n:number)=>{const params=new URLSearchParams(u.searchParams);params.set('page',String(n));return knowledgeCanonical(p)+'?'+params.toString()+'#directory'};
  const cards=results.slice((page-1)*14,page*14).map(a=>'<a class="k8-result" href="'+esc(href(a.path,hi))+'"><div><small>'+esc(a.category)+' · '+esc(a.kind)+'</small><br><strong>'+esc(title(a))+'</strong><p>'+esc(summary(a))+'</p><small>'+a.words.toLocaleString()+' '+t('words','शब्द')+' · '+Math.ceil(a.words/220)+' min · '+t('English article','अंग्रेज़ी लेख')+'</small></div><span>↗</span></a>').join('');
  html='<section class="k8-hero k8-knowledge-hero"><div><div class="k8-kicker">'+t('Knowledge workspace','ज्ञान कार्यक्षेत्र')+' / '+t(collection[1],collection[2])+'</div><h1>'+esc(p==='/docs'?t('How can we help you build?','हम आपके प्रोजेक्ट में कैसे मदद करें?'):p==='/help/studio'?t('Find the answer. Keep moving.','उत्तर खोजें। आगे बढ़ें।'):t(collection[1],collection[2]))+'</h1><p>'+t('Practical answers for planning, building and working with Veloryz. Start with your goal or search the complete library.','Veloryz के साथ प्रोजेक्ट की योजना, निर्माण और सहयोग के लिए उपयोगी उत्तर।')+'</p><form method="get" action="'+esc(knowledgeCanonical(p))+'#directory"><input type="hidden" name="lang" value="'+(hi?'hi':'en')+'"><div class="k8-search"><input type="search" name="q" value="'+esc(q)+'" aria-label="Search documentation" placeholder="'+t('Search a question, task or topic…','प्रश्न या विषय खोजें…')+'"><button>'+t('Search','खोजें')+'</button></div><div class="k8-filter"><label>'+t('Category','श्रेणी')+' <select name="category"><option value="">'+t('All categories','सभी श्रेणियाँ')+'</option>'+[...new Set(items.map(a=>a.category))].map(c=>'<option'+(c===category?' selected':'')+'>'+esc(c)+'</option>').join('')+'</select></label><label><input name="full" value="1" type="checkbox" '+(full?'checked':'')+'> '+t('Include full article text','पूरा लेख खोजें')+'</label></div></form>'+(hi?'<p class="k8-local-note" lang="hi">हिन्दी नेविगेशन और सहायता सारांश उपलब्ध हैं। विस्तृत लेख अंग्रेज़ी में हैं।</p>':'')+'</div><aside class="k8-hero-aside">'+collections.filter(c=>c[3]!=='all').map(([r,en,h,k])=>'<a href="'+esc(href(r,hi))+'">'+t(en,h)+'<small>'+scoped(k).length+' ↗</small></a>').join('')+link('/trust',t('Trust & policies','विश्वास और नीतियाँ'),hi)+link('/help/assistant',t('Get support','सहायता लें'),hi,'k8-aside-help')+'</aside></section>';
  if(!q&&(p==='/docs'||p==='/help/studio'))html+='<section class="k8-section"><span class="k8-kicker">'+t('Start with a task','कार्य से शुरू करें')+'</span><h2>'+t('What would you like to do?','आप क्या करना चाहते हैं?')+'</h2><div class="k8-grid">'+tasks.map(task).join('')+'</div></section>';
  if(p==='/help/studio'&&!q)html+='<section class="k8-section"><h2>'+t('Frequently asked questions','अक्सर पूछे जाने वाले प्रश्न')+'</h2>'+faq.map(([en,answer,r,h,ha])=>'<details class="k8-faq"><summary>'+esc(t(en,h))+'</summary><p>'+esc(t(answer,ha))+'</p>'+link(r,t('Read more','और पढ़ें'),hi)+'</details>').join('')+'</section>';
  html+='<section class="k8-section" id="directory"><div class="k8-directory">'+nav+'<div class="k8-search-results"><h2>'+t('Browse the guides','गाइड देखें')+'</h2><p role="status">'+results.length+' '+t('matching guides','मिलते गाइड')+' · '+items.length+' '+t('in this collection','इस संग्रह में')+'</p>'+ (cards||'<p>'+t('No results. Try a shorter search or ask Help AI.','कोई गाइड नहीं मिला। सहायता लें।')+'</p>')+'<div class="k8-pagebar">'+(page>1?'<a href="'+esc(urlPage(page-1))+'">← '+t('Previous','पिछला')+'</a>':'')+(page*14<results.length?'<a href="'+esc(urlPage(page+1))+'">'+t('Next','अगला')+' →</a>':'')+'<span>'+page+' / '+Math.max(1,Math.ceil(results.length/14))+'</span></div></div></div></section>';
 }else if(p==='/trust'){
  pageTitle='Trust centre';html='<section class="k8-hero"><div class="k8-kicker">VELORYZ / TRUST & TRANSPARENCY</div><h1>'+t('Your information. Your choices.','आपकी जानकारी। आपके विकल्प।')+'</h1><p>'+t('Understand privacy, browser storage, security, terms and project rights.','गोपनीयता, स्टोरेज, सुरक्षा और प्रोजेक्ट अधिकार समझें।')+'</p></section><section class="k8-section"><div class="k8-grid">'+trust.map(([r,en,h])=>'<a class="k8-task" href="'+esc(href(r,hi))+'"><strong>'+esc(t(en,h))+'</strong><span>'+t('Read the current policy','वर्तमान नीति पढ़ें')+' ↗</span></a>').join('')+'</div></section><section class="k8-section"><h2>Practical trust guides</h2>'+all.filter(a=>/privacy-requests|consent-verification|support-triage/.test(a.path)).map(a=>'<p>'+link(a.path,title(a),hi)+'</p>').join('')+'<p>The live privacy notice and consent settings remain authoritative. Provider activation, retention schedules and applicable legal duties require operational verification.</p><p><a href="mailto:veloryz.here@gmail.com?subject=Privacy%20Request">Contact the studio about privacy</a></p></section>';
 }else{
  const a=all.find(x=>normalize(x.path)===p);if(!a)return null;
  pageTitle=title(a);description=summary(a);const edit=edits[p]||{},body=prose(edit.markdown||a.body,hi);
  const toc=body.toc.map(x=>'<a href="#'+x.id+'">'+esc(x.title)+'</a>').join('');
  const related=a.related.map(x=>({path:'/'+x.canonical,title:x.title})).filter(x=>edits[normalize(x.path)]?.visible!==false);
  const official=renderHtmlDocument(p,edits);
  html='<div class="k7-readerlayout"><aside class="k7-nav" aria-label="Knowledge navigation">'+collections.map(([r,en,h])=>link(r,t(en,h),hi)).join('')+link('/trust',t('Trust centre','विश्वास केंद्र'),hi)+link('/help/assistant','Help AI',hi)+link('/create',t('Create a project','प्रोजेक्ट शुरू करें'),hi)+'</aside><article class="k7-article"><header class="k7-article-head"><div class="k8-kicker">'+esc(a.category)+' / '+esc(a.id)+'</div><h1>'+esc(pageTitle)+'</h1><p>'+esc(description)+'</p><small>'+a.words.toLocaleString()+' '+t('words','शब्द')+' · '+Math.ceil(a.words/220)+' min · '+t('Review edition','समीक्षा संस्करण')+'</small></header>'+(hi?'<div class="k8-translation" lang="hi">यह विस्तृत लेख अंग्रेज़ी में उपलब्ध है। हिन्दी नेविगेशन और सहायता केंद्र में हिन्दी सारांश देखें।</div>':'')+'<div class="k8-quick"><h2>'+t('Start here','यहाँ से शुरू करें')+'</h2><p>'+esc(summary(a))+'</p><p><strong>'+t('Check your result:','परिणाम की जाँच:')+'</strong> '+esc(a.check)+'</p></div><div class="k7-callout">Editorial review guide: features, roles and provider settings must be verified before use. The existing Studio guide below remains an operational reference when available.</div><details class="k7-inline-toc"><summary>'+t('On this page','इस पृष्ठ पर')+'</summary><div class="k7-nav">'+toc+'</div></details><div class="k7-prose" lang="en">'+body.out+'</div>'+(official&&!edit.markdown?'<details class="k8-section"><summary>Existing Studio operational reference</summary>'+official+'</details>':'')+'<section class="k8-section"><h2>'+t('Related guides','संबंधित गाइड')+'</h2>'+related.map(x=>'<p>'+link(x.path,x.title,hi)+'</p>').join('')+'</section><section class="k8-section"><h2>'+t('Sources & further reading','स्रोत और आगे पढ़ें')+'</h2><ul>'+a.refs.map(x=>'<li>'+ext(x.url,x.title)+'</li>').join('')+'</ul></section></article><aside class="k7-toc" aria-label="On this page"><strong>'+t('On this page','इस पृष्ठ पर')+'</strong>'+toc+'</aside></div>';
 }
 const canonical=origin+knowledgeCanonical(p);
 const document='<!doctype html><html data-vz-editorial lang="'+(hi?'hi':'en')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(pageTitle)+' — VELORYZ Studio</title><meta name="description" content="'+esc(description.slice(0,300))+'"><link rel="canonical" href="'+esc(canonical)+'"><link rel="icon" href="/assets/favicon.svg"><link rel="stylesheet" href="/knowledge-v8.css?v=20261126-r45-final"><link rel="stylesheet" href="/v2-layout-repair.css?v=20261126-r45"><link rel="stylesheet" href="/veloryz-design-system-r45.css?v=20261126-r45"><link rel="stylesheet" href="/editorial-precision-r3.css?v=20261205-1"><script src="/editorial-precision-r3.js?v=20261205-1" defer></script></head><body><div class="k8-shell'+(collection||p==='/trust'?'':' k8-reader')+'">'+top+'<main id="main" tabindex="-1">'+html+support+'</main>'+foot+'</div></body></html>';
 const headers:Record<string,string>={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'self'; script-src 'none'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self' https://chatgpt.com"};
 headers['X-VELORYZ-Commit']=releaseBuild.commit;
 headers['X-VELORYZ-Release']=releaseBuild.release;
 if(!import.meta.env.DEV)headers['Strict-Transport-Security']='max-age=31536000';
 return new Response(document,{headers});
}
