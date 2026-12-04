'use strict';
let enquiryModalRecord=null;
let enquiryItems=[],enquiryTotal=0,enquiryPage=0,enquiryFilter='all',enquiryLoaded=false,enquiryLoading=false,enquiryError='',enquirySequence=0;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const escapeHTML=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const E=escapeHTML;
const icons={grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',work:'M3 7h18v13H3zM8 7V4h8v3',content:'M6 3h9l4 4v14H6zM9 11h7M9 15h7M14 3v5h5',offer:'M20 13 11 22 2 13V3h10l8 8zM7 7h.01',brand:'m12 3 9 17H3zM8 16h8',media:'M3 4h18v16H3zM3 16l6-6 4 4 3-3 5 5M15 8h.01',history:'M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l4 2',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',arrow:'M6 18 18 6M6 6h12v12',plus:'M12 4v16M4 12h16',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',save:'M4 3h13l4 4v14H3V3zM7 3v6h10V3M7 21v-8h10v8',publish:'M12 16V3M7 8l5-5 5 5M4 15v6h16v-6',edit:'m15 4 5 5M4 20l5-1L21 7l-5-5L4 14z',trash:'M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7M14 10v7',search:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM15 15l6 6',upload:'M12 16V3M7 8l5-5 5 5M3 15v6h18v-6',link:'M9 15l6-6M8 16l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0M16 8l1-1a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0',logout:'M9 4H3v16h6M9 12h13M17 7l5 5-5 5',lock:'M5 10h14v11H5zM8 10V6a4 4 0 0 1 8 0v4M12 14v3',check:'m4 12 5 5L20 6',menu:'M4 6h16M4 12h16M4 18h16',info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 11v6M12 7h.01',film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4',download:'M12 3v13M7 11l5 5 5-5M3 16v5h18v-5'};
function icon(name){return `<svg class="a-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]||icons.grid}"></path></svg>`;}
const navigation=[['overview','Overview','grid'],['action-inbox','Action inbox','content'],['reviews','Community Reviews','content'],['command','Command center','settings'],['ai-control','AI Control Centre','settings'],['projects','Projects & work','work'],['enquiries','Project console','content'],['client-portal','Client management','work'],['project-operations','Project operations','work'],['submission-center','Submission intelligence','content'],['client-identities','Client identities','work'],['business-control','Business control','grid'],['catalogue','Design catalogue','work'],['platform','Platform pages','content'],['payments','Payment requests','content'],['content','Site content','content'],['documentation','Documentation','content'],['knowledge-ai','AI Management','settings'],['ai-mindset','AI Mindset','settings'],['offers','Broadcasts & ads','offer'],['branding','Brand & logos','brand'],['media','Media library','media'],['history','Version history','history'],['health','System diagnostics','info'],['settings','Studio settings','settings'],['command-v2','Command Center 2.0','grid'],['ai-minds','AI Mind Studio','brand'],['media-studio-v2','Media Studio 2.0','media'],['system-health','System Health 2.0','info']];
const adminRoute=()=>location.hash.startsWith('#/')?location.hash.slice(2):location.pathname.replace(/\/$/,'')==='/admin/client-portal'?'client-portal':'overview';
let workspace=null,section=adminRoute(),contentTab='homepage',campaignFilter='all',editor=null,editorKind='',editorDirty=false,mediaItems=[],historyItems=[],mediaLoaded=false,historyLoaded=false,busy=false,modalFocus=null;
const modalStack=[];
const preview=!!window.ADMIN_VISUAL_PREVIEW;
function getPath(obj,path){return path.split('.').reduce((value,key)=>value?.[key],obj);}
function setPath(obj,path,value){const keys=path.split('.');let current=obj;for(const key of keys.slice(0,-1)){if(!current[key]||typeof current[key]!=='object')current[key]={};current=current[key];}current[keys.at(-1)]=value;}
function friendlyDate(value){return value?new Date(value).toLocaleString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'Not published yet';}
function compactDate(value){return new Date(value).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});}
function active(o){const t=Date.now();return o.enabled&&(!o.startAt||Date.parse(o.startAt)<=t)&&(!o.endAt||Date.parse(o.endAt)>t);}
function offerStatus(o){return !o.enabled?'Paused':o.endAt&&Date.parse(o.endAt)<=Date.now()?'Ended':o.startAt&&Date.parse(o.startAt)>Date.now()?'Scheduled':'Active';}
function toast(message){const el=$('#admin-toast');el.textContent=message;el.classList.add('visible');clearTimeout(toast.timeout);toast.timeout=setTimeout(()=>el.classList.remove('visible'),4500);}
async function api(path,options={}){
 const headers={...(options.body instanceof FormData?{}:{'Content-Type':'application/json'}),...(options.headers||{})};
 const response=await fetch(path,{...options,headers,credentials:'same-origin',cache:'no-store'});let data;try{data=await response.json();}catch{throw new Error('The studio service is unavailable. Please try again.');}
 if(!response.ok)throw Object.assign(new Error(data.error||'The request could not be completed.'),{status:response.status,passwordRequired:!!data.passwordRequired});return data;
}
async function loadWorkspace(){
 try{const data=preview?window.ADMIN_INITIAL_STATE:await api('/api/admin/state');workspace={...data,dirty:false};safeRender();}
 catch(error){if(error.passwordRequired)passwordUnlock();else if(error.status===401||error.status===403)renderLogin(error.status===403);else $('#admin-root').innerHTML=`<div class="error-screen"><div class="admin-eyebrow">Studio control</div><h1>Let’s reconnect.</h1><p>${E(error.message)}</p><button class="admin-button" data-action="reload">Try again ${icon('arrow')}</button> <a class="admin-button secondary" href="/">Visit website</a></div>`;}
}
function renderLogin(){passwordUnlock();}
function sidebar(){if(window.VeloryzStudioOS?.sidebar){return window.VeloryzStudioOS.sidebar(section,navigation,workspace,icon,E,{enquiriesLoaded:typeof enquiryLoaded!=='undefined'&&enquiryLoaded,enquiryTotal:typeof enquiryTotal==='number'?enquiryTotal:0,reviewsLoaded:Array.isArray(ownerReviews),pendingReviewCount:ownerReviews?.filter(x=>x.status==='pending').length||0,clientsLoaded:typeof cpLoaded!=='undefined'&&cpLoaded,clientCount:typeof cpProjects!=='undefined'?cpProjects.length:0});}if(window.VeloryzAdminDetail?.sidebar){try{return window.VeloryzAdminDetail.sidebar(section,navigation,workspace,icon,E,{enquiriesLoaded:typeof enquiryLoaded!=='undefined'&&enquiryLoaded,enquiryTotal:typeof enquiryTotal==='number'?enquiryTotal:0,reviewsLoaded:Array.isArray(ownerReviews),pendingReviewCount:ownerReviews?.filter(x=>x.status==='pending').length||0,mediaLoaded:typeof mediaLoaded!=='undefined'&&mediaLoaded,mediaCount:typeof mediaItems!=='undefined'?mediaItems.length:0,clientsLoaded:typeof cpLoaded!=='undefined'&&cpLoaded,clientCount:typeof cpProjects!=='undefined'?cpProjects.length:0});}catch(error){console.error('Sidebar rendering recovered',error);}}return `<aside class="sidebar"><a href="#/overview" class="admin-brand"><span class="mark">V</span><span><strong>VELORYZ</strong><small>STUDIO CONTROL</small></span></a><span class="sidebar-label">YOUR WORKSPACE</span><nav class="admin-nav" aria-label="Admin navigation">${navigation.slice(0,8).map(([id,label,ico])=>`<a class="${section===id?'active':''}" href="#/${id}" ${section===id?'aria-current="page"':''}>${icon(ico)}${label}${id==='projects'?`<span class="nav-count">${String(workspace.state.projects.length).padStart(2,'0')}</span>`:''}</a>`).join('')}</nav><div class="sidebar-divider"></div><span class="sidebar-label">THE DETAILS</span><nav class="admin-nav" aria-label="Workspace settings">${navigation.slice(8).map(([id,label,ico])=>`<a class="${section===id?'active':''}" href="#/${id}" ${section===id?'aria-current="page"':''}>${icon(ico)}${label}</a>`).join('')}</nav><div class="sidebar-bottom"><div class="sidebar-note"><div class="note-star">✳</div><p>Make it thoughtful.<br>Make it unmistakably yours.</p></div><div class="sidebar-user"><div class="avatar">AR</div><div><strong>${E(workspace.user?.name||'Studio owner')}</strong><span>Studio owner</span></div><button data-platform="lock" aria-label="Lock workspace and sign out" class="icon-button">${icon('logout')}</button></div></div></aside><div class="admin-mobile-overlay" data-action="close-menu"></div>`;}
function safeConsoleInsights(){try{return window.VeloryzAdminDetail?.insights?.(section,workspace,navigation,E)||'';}catch(error){console.error('Optional admin insight module',error);return ''}}
function safeRender(){
 try{render()}catch(error){
  console.error('Studio Control recovered from render failure',error);
  const el=$('#admin-root');if(!el)return;
  el.innerHTML='<main class="error-screen" style="max-width:850px;margin:6vh auto;padding:32px"><div class="admin-eyebrow">STUDIO CONTROL / RECOVERY</div><h1>Owner session connected.</h1><p>The site interface failed to load one module, but project data was not changed. Refresh after publishing website assets.</p><button class="admin-button" data-action="reload">Refresh admin ↗</button> <a class="admin-button secondary" href="/admin/#/overview">Studio overview ↗</a></main>';
 }
}
function render(){
 if(!workspace)return;section=adminRoute();if(!navigation.some(x=>x[0]===section))section='overview';
 document.title=`${navigation.find(x=>x[0]===section)[1]} — VELORYZ Studio Control`;
 document.body.classList.toggle('sc-v2-active',['command-v2','ai-minds','media-studio-v2','system-health'].includes(section));
 const os=window.VeloryzStudioOS;
 if(os){
  const tab=typeof aiHubTab==='undefined'?'assistants':aiHubTab;
  $('#admin-root').innerHTML='<div class="admin-layout os-layout '+(section==='client-portal'?'cpm-admin-mode':'')+'"><a class="os-skip" href="#admin-content">Skip to main content</a>'+sidebar()+'<main class="admin-main">'+os.topbar(section,navigation,workspace,icon,E,tab)+(preview?'<div class="notice-bar">Local preview. Saving and publishing require an owner session.</div>':'')+'<div class="admin-content" id="admin-content" tabindex="-1">'+os.context(section,tab)+pageContent()+'</div></main></div>';
  os.mount();
  window.VeloryzVisualCMS?.mount();
  if(['overview','action-inbox'].includes(section))window.VeloryzDashboard?.mount(workspace,api,preview);
 }else{
 $('#admin-root').innerHTML=`<div class="admin-layout ${section==='client-portal'?'cpm-admin-mode':''}">${sidebar()}<main class="admin-main"><header class="admin-topbar"><div class="breadcrumbs"><button class="mobile-admin-menu" data-action="menu" aria-label="Open admin menu">${icon('menu')}</button><span class="workspace-label">Workspace</span><span class="workspace-label">/</span><strong>${navigation.find(x=>x[0]===section)[1]}</strong></div><div class="topbar-actions"><button type="button" class="ad-search-trigger" data-action="nav-search" aria-label="Search admin consoles (Control K)">${icon('search')}<span>Quick find</span><kbd>⌘K</kbd></button><a href="#/reviews" class="ad-top-shortcut" aria-label="Manage community reviews">Reviews</a><a href="#/ai-control" class="ad-top-shortcut" aria-label="Open AI Control Centre">AI Control</a><button class="admin-motion" data-motion-control aria-label="Motion settings"><span class="motion-wave" aria-hidden="true"><i></i><i></i><i></i></span></button><span class="status-label ${workspace.dirty?'unsaved':''}" id="workspace-status">${workspace.dirty?'Unsaved changes':workspace.hasDraft?'Draft changes saved':'All changes published'}</span><a class="admin-button secondary" href="/admin/preview" target="_blank" rel="noopener">${icon('eye')}<span class="preview-label">Preview draft</span></a><button class="admin-button secondary" data-action="save">${icon('save')}<span class="draft-label">Save draft</span></button><button class="admin-button" data-action="publish">${icon('publish')}Publish site</button></div></header>${preview?'<div class="notice-bar">'+icon('info')+'Local design preview. Saving and publishing require the studio password on the deployed website.</div>':''}<div class="admin-content" id="admin-content">${safeConsoleInsights()}${pageContent()}</div></main></div>`;
 }
 if(section==='platform'&&!aiSettings&&!aiSettingsLoading)loadAiSettings();
 if(['command','reviews'].includes(section)&&!ownerReviewError&&(!ownerReviews||Date.now()-ownerReviewFetched>45000)&&!ownerReviewLoading)loadOwnerReviews();
 if(section==='ai-control'&&!knowledgeAiProfiles&&!knowledgeAiLoading)loadKnowledgeAi();
 if(section==='ai-control'&&aiHubTab==='provider'&&!aiSettings&&!aiSettingsLoading)loadAiSettings();
 if(section==='knowledge-ai'&&!knowledgeAiProfiles&&!knowledgeAiLoading)loadKnowledgeAi();
 if(section==='payments'&&!paymentsLoaded&&!paymentsLoading&&!paymentsError)loadPayments();
 if(section==='enquiries'&&!enquiryLoaded&&!enquiryLoading)loadEnquiries();
  if(section==='client-portal'&&!preview&&!cpLoaded&&!cpLoading)cpLoad();
 if(['media','media-studio-v2'].includes(section)&&!mediaLoaded)loadMedia();if(section==='media-studio-v2')window.AdminCommandV2?.applyMediaFilter();if(section==='history'&&!historyLoaded)loadHistory();
}
function heading(label,title,description,action=''){return `<div class="admin-page-heading"><div><div class="admin-eyebrow">${label}</div><h1>${title}</h1><p>${description}</p></div>${action||`<span class="heading-date">${new Date().toLocaleDateString('en-IN',{weekday:'long'})}<br>${compactDate(Date.now())}</span>`}</div>`;}
function pageContent(){
 const handlers={overview:()=>window.VeloryzDashboard?.page(workspace,false)||overviewPage(),'action-inbox':()=>window.VeloryzDashboard?.page(workspace,true)||overviewPage(),reviews:typeof adminReviewPage==='function'?adminReviewPage:null,'ai-control':typeof aiControlPage==='function'?aiControlPage:null,command:commandPage,
 catalogue:typeof catalogueAdmin==='function'?catalogueAdmin:null,
 platform:typeof platformPagesAdmin==='function'?platformPagesAdmin:null,
 payments:typeof paymentsAdmin==='function'?paymentsAdmin:null,
 enquiries:enquiriesPage,
 'client-portal':typeof clientPortalAdmin==='function'?clientPortalAdmin:null,
 'project-operations':()=>window.VeloryzClientOperations?.page(),
 'submission-center':()=>window.VeloryzSubmissionCenter?.page(),
 'client-identities':()=>window.VeloryzIdentityCenter?.page(),
 'business-control':()=>window.VeloryzBusinessControl?.page(),
 projects:projectsPage,content:contentPage,
 documentation:typeof documentationPage==='function'?documentationPage:null,
 'knowledge-ai':typeof knowledgeAiAdmin==='function'?knowledgeAiAdmin:null,
 'ai-mindset':aiMindsetPage,offers:offersPage,branding:brandingPage,
 media:mediaPage,history:historyPage,health:healthPage,settings:settingsPage};
 Object.assign(handlers,{'command-v2':()=>window.AdminCommandV2?.command()||commandPage(),'ai-minds':()=>window.AdminCommandV2?.minds()||aiMindsetPage(),'media-studio-v2':()=>window.AdminCommandV2?.media()||mediaPage(),'system-health':()=>window.AdminCommandV2?.health()||healthPage()});
 const fn=handlers[section];
 return typeof fn==='function'?fn():
 '<section class="form-card"><div class="form-card-header"><h2>This console needs an updated script.</h2><p>Your Studio dashboard is still available. Refresh after the host publishes updated assets.</p></div><a href="#/overview" class="admin-button">Open Studio overview ↗</a></section>';
}
function projectThumb(p){const cover=p.cover||(["velori","identity","aurel","orbit","forme"].includes(p.id)?`/assets/renders/${p.id}-3d-sm.webp`:" ").trim();return `<div class="work-thumb">${cover?`<img src="${E(cover)}" alt="">`:E(p.name.slice(0,1))}</div>`;}
function commandPage(){
 const site=workspace.state.site;
 const sections={"showWork": "Featured projects", "showScarf": "Scarf film", "showManifesto": "Motion manifesto", "showStudies": "Interface studies", "showJourney": "Project journey", "showFounder": "Founder story", "showFilm": "Studio showreel"};
 const tools=navigation.filter(([key])=>!['command','overview'].includes(key));
 return `${heading('Studio control','Command center','Manage the public experience. Save a draft to preview changes, or publish the current draft to the site.')} ${window.VeloryzAdminDetail?.operations(workspace,icon,E)||''}
 <section class="form-card"><div class="form-card-header"><h2>Broadcast desk</h2></div><div class="command-actions"><button class="admin-button" data-action="new-offer" data-kind="ad" data-placement="slider">Create sliding ad</button><button class="admin-button secondary" data-action="new-offer" data-kind="announcement" data-placement="popup">Create announcement</button><a href="#/offers">Manage broadcasts</a></div>
 ${field('Seconds between sliding ads','site.adInterval',{choices:[[4,'4 seconds'],[8,'8 seconds'],[12,'12 seconds'],[20,'20 seconds'],[30,'30 seconds']]})}</section>
 <section class="form-card"><div class="form-card-header"><h2>Homepage</h2></div>${field('Showcase heading','site.showcaseTitle',{max:120,required:true})}<div class="command-grid">${Object.entries(sections).map(([key,label])=>`<label class="toggle"><input type="checkbox" data-bind="site.${key}" ${site[key]!==false?'checked':''}>${label}</label>`).join('')}</div></section>
 <section class="form-card"><div class="form-card-header"><div><h2>Adviser desk</h2><p>Set a public specialty for each adviser. Briefs guide the live model alongside current studio content.</p></div></div><div class="admin-form-grid">${['happy','nikhil','milky','ritik','aryan'].map(id=>field(id==='aryan'?'ARYAN':id[0].toUpperCase()+id.slice(1),'site.'+id+'Brief',{textarea:true,max:500,placeholder:'Add a specialty or preferred approach'})).join('')}</div><a href="#/platform">AI provider settings and connection test</a></section>
 <section class="form-card"><div class="form-card-header"><h2>Studio workspace</h2></div><nav class="command-grid" aria-label="Studio tools">${tools.map(([key,label])=>`<a href="#/${key}">${E(label)}</a>`).join('')}</nav></section>`;
}
function overviewPage(){
 const s=workspace.state,offers=s.offers.filter(active),featured=s.projects.filter(p=>p.featured&&p.published);
 return `${heading('Your studio, at a glance','Studio overview','A clear view of your work, your website and what comes next.','<a class="admin-button secondary" href="#/reviews">Moderate reviews ↗</a> <a class="admin-button secondary" href="#/ai-control">Manage AIs ↗</a> <a class="admin-button" href="#/command">Command centre ↗</a>')} ${window.VeloryzAdminDetail?.overview(workspace,icon,E)||''}<section class="dashboard-hero"><div class="dashboard-hero-copy"><h2>Creative direction.<br>Beautifully under control.</h2><p>Keep your portfolio fresh, your identity consistent and your next announcement ready to go.</p><a href="#/projects" class="admin-button">Manage your work ${icon('arrow')}</a></div><div class="dashboard-orbit" aria-hidden="true"><span class="dashboard-v">V</span><span class="dashboard-orange"></span><span class="orbit-label">DREAM. BUILD. GROW.</span></div></section><div class="metric-grid">${[
 ['work','Projects',String(s.projects.length).padStart(2,'0'),'Your complete work collection'],['brand','Featured work',String(featured.length).padStart(2,'0'),'Selected for the homepage'],['offer','Active campaigns',String(offers.length).padStart(2,'0'),'Ready to meet your visitors'],['history','Published version',String(workspace.publishedVersion).padStart(2,'0'),'Your latest published revision']
 ].map(([ico,label,value,desc])=>`<div class="metric"><span class="metric-label">${icon(ico)}${label}</span><strong>${value}</strong><small>${desc}</small><span class="metric-arrow">↗</span></div>`).join('')}</div><div class="dashboard-grid"><section class="admin-panel"><div class="panel-header"><div><h2>In the studio spotlight</h2><p>Your projects, in homepage order.</p></div><a href="#/projects">View all work ↗</a></div>${s.projects.length?s.projects.slice().sort((a,b)=>a.order-b.order).slice(0,5).map(p=>`<div class="work-row">${projectThumb(p)}<div class="work-row-text"><strong>${E(p.name)}</strong><span>${E(p.category||'Studio project')}</span></div><span class="pill ${p.published?'':'gray'}">${p.published?'Published':'Hidden'}</span><button data-action="edit-project" data-id="${E(p.id)}" aria-label="Edit ${E(p.name)}">${icon('edit')}</button></div>`).join(''):empty('work','Your first project starts here.','Add a project to begin shaping your studio portfolio.','new-project','Add a project')}</section><section class="admin-panel"><div class="panel-header"><div><h2>Your next conversation</h2><p>Offers, announcements & a little momentum.</p></div><a href="#/offers">Manage ↗</a></div><div class="offer-overview">${miniCampaign(offers[0]||s.offers[0],true)}<p class="offer-overview-note">${icon('info')}Campaigns can appear in popups, inside pages or pinned above the site navigation.</p></div></section></div><div class="quick-links"><a href="#/enquiries" class="quick-link">${icon('content')}Review enquiries<span>↗</span></a><a href="#/branding" class="quick-link">${icon('brand')}Refine your identity<span>↗</span></a><a href="#/content" class="quick-link">${icon('content')}Update your story<span>↗</span></a><a href="/" target="_blank" rel="noopener" class="quick-link">${icon('eye')}Visit your website<span>↗</span></a></div>`;
}
function empty(ico,title,description,action,label){return `<div class="empty-state"><span class="empty-icon">${icon(ico)}</span><h3>${title}</h3><p>${description}</p>${action?`<button class="admin-button" data-action="${action}">${icon('plus')}${label}</button>`:''}</div>`;}
function projectsPage(){return `${heading('Work, with a point of view','Your projects. Your spotlight.','Add the details, images and films behind your work. Choose what leads on the homepage.',`<button class="admin-button" data-action="new-project">${icon('plus')}New project</button>`)}<div class="toolbar"><label class="search">${icon('search')}<input id="project-search" placeholder="Search your projects…" aria-label="Search projects"></label><select id="project-filter" aria-label="Filter projects"><option value="all">All projects</option><option value="featured">Featured work</option><option value="visible">Visible on website</option><option value="hidden">Hidden projects</option></select><span class="pill gray">${workspace.state.projects.length} projects</span></div><section class="admin-panel">${workspace.state.projects.length?`<div class="table-scroll"><table class="project-table"><thead><tr><th>Project</th><th>Status</th><th>Homepage</th><th>Order</th><th>Actions</th></tr></thead><tbody>${workspace.state.projects.slice().sort((a,b)=>a.order-b.order).map(p=>`<tr data-project-row="${E(p.id)}"><td><div class="project-cell">${projectThumb(p)}<div><strong>${E(p.name)}</strong><span>${E(p.category)}</span></div></div></td><td><label class="toggle"><input type="checkbox" data-project-toggle="published" data-id="${E(p.id)}" ${p.published?'checked':''} aria-label="Show ${E(p.name)} on website">${p.published?'Visible':'Hidden'}</label></td><td><label class="toggle"><input type="checkbox" data-project-toggle="featured" data-id="${E(p.id)}" ${p.featured?'checked':''} aria-label="Feature ${E(p.name)} on homepage">Featured</label></td><td>${p.order+1}</td><td class="actions"><button class="icon-button" data-action="edit-project" data-id="${E(p.id)}" aria-label="Edit ${E(p.name)}">${icon('edit')}</button> <button class="icon-button delete" data-action="delete-project" data-id="${E(p.id)}" aria-label="Remove ${E(p.name)}">${icon('trash')}</button></td></tr>`).join('')}</tbody></table></div>`:empty('work','Your work deserves a place.','Build a project page with a cover image, video and the story behind the work.','new-project','Create your first project')}</section>`;}
function field(label,path,options={}){
 const {editor:edit=false,type='text',textarea=false,full=false,required=false,max=options.textarea?7000:500,minNumber=0,maxNumber=100,help='',placeholder='',choices=null,array=false}=options;
 let value=getPath(edit?editor:workspace.state,path);if(array)value=(value||[]).join('\n');
 const binding=edit?'data-edit':'data-bind',id=(edit?'edit-':'field-')+path.replaceAll('.','-');
 let control=choices?`<select id="${id}" ${binding}="${path}" ${required?'required':''}>${choices.map(c=>{const val=Array.isArray(c)?c[0]:c,txt=Array.isArray(c)?c[1]:c;return `<option value="${E(val)}" ${String(value)===String(val)?'selected':''}>${E(txt)}</option>`;}).join('')}</select>`:textarea?`<textarea id="${id}" ${binding}="${path}" ${array?'data-array':''} maxlength="${max}" placeholder="${E(placeholder)}" ${required?'required':''}>${E(value)}</textarea>`:`<input id="${id}" ${binding}="${path}" type="${type}" value="${E(value)}" maxlength="${max}" placeholder="${E(placeholder)}" ${required?'required':''} ${type==='number'?`min="${minNumber}" max="${maxNumber}" step="1"`:''}>`;
 return `<div class="admin-field ${full?'full':''}"><label for="${id}">${label}${required?' <span>*</span>':''}</label>${control}${help?`<small>${help}</small>`:''}</div>`;
}
function contentPage(){if(window.VeloryzVisualCMS)return window.VeloryzVisualCMS.page();return legacyContentPage();}
function legacyContentPage(){return `${heading('The story you tell','Words with intention.','Shape your homepage, studio story, services and team. Save a draft, then publish when it feels right.')}<div class="content-tabs" role="tablist">${[['homepage','Homepage'],['studio','Studio & founder'],['services','Services'],['team','Team'],['mailbox','Founder note']].map(([id,label])=>`<button role="tab" aria-selected="${contentTab===id}" class="${contentTab===id?'active':''}" data-action="content-tab" data-id="${id}">${label}</button>`).join('')}</div>${contentTab==='homepage'?`<div class="content-split"><div><section class="form-card"><div class="form-card-header"><div><h2>Your first impression.</h2><p>The words that introduce your studio to the world.</p></div></div><div class="admin-form-grid">${field('Intro label','site.heroEyebrow',{full:true,max:160})}${field('Headline · first line','site.headline',{required:true,max:120})}${field('Headline · accent line','site.headlineAccent',{max:120})}${field('Introduction','site.description',{textarea:true,full:true,max:1500})}</div></section><section class="form-card"><div class="form-card-header"><div><h2>Start the next conversation.</h2><p>The call to action near the end of your pages.</p></div></div><div class="admin-form-grid">${field('Headline','site.ctaHeadline',{textarea:true,full:true,max:400})}${field('Supporting text','site.ctaDescription',{textarea:true,full:true,max:1500})}</div></section></div><aside class="content-tip">${icon('content')}<h3>A little less.<br>A little clearer.</h3><p>Keep the headline focused and the introduction human. Line breaks in longer headlines are preserved.</p><p style="margin-top:18px">Use Preview draft after saving to see the whole experience before publishing.</p></aside></div>`:contentTab==='studio'?`<section class="form-card"><div class="form-card-header"><div><h2>The people behind the work.</h2><p>Your studio’s point of view and the founder’s introduction.</p></div></div><div class="admin-form-grid">${field('Studio headline','site.studioTitle',{textarea:true,full:true,max:400})}${field('Studio introduction','site.studioDescription',{textarea:true,full:true,max:4000})}${field('Founder’s name','site.founderName',{required:true,max:100})}${field('Founder’s role','site.founderRole',{max:160})}${field('Founder’s story','site.founderBio',{textarea:true,full:true,max:7000})}</div></section>`:contentTab==='mailbox'?mailboxContentEditor():contentTab==='services'?`<div class="admin-section-head"><div><h2>A connected set of capabilities.</h2><p>Services also appear in the consultation form.</p></div><button class="admin-button secondary" data-action="new-service">${icon('plus')}Add service</button></div><div class="editable-list">${workspace.state.services.map((s,i)=>`<section class="editable-person"><div class="person-topline"><h3>${String(i+1).padStart(2,'0')} / ${E(s.name)}</h3><button class="icon-button delete" data-action="remove-service" data-id="${i}" aria-label="Remove service">${icon('trash')}</button></div><div class="admin-form-grid">${field('Service name',`services.${i}.name`,{required:true,max:120})}${field('Short description',`services.${i}.short`,{max:500})}${field('Service details',`services.${i}.description`,{textarea:true,full:true,max:4000})}${field('Deliverables',`services.${i}.deliverables`,{textarea:true,max:2500})}${field('Capabilities · one per line',`services.${i}.tags`,{textarea:true,array:true})}</div></section>`).join('')}</div>`:`<div class="admin-section-head"><div><h2>The studio collective.</h2><p>Introduce the people who bring your ideas to life.</p></div><button class="admin-button secondary" data-action="new-team">${icon('plus')}Add person</button></div><div class="editable-list">${workspace.state.team.map((p,i)=>`<section class="editable-person"><div class="person-topline"><h3>${E(p.name)}</h3><button class="icon-button delete" data-action="remove-team" data-id="${i}" aria-label="Remove team member">${icon('trash')}</button></div><div class="admin-form-grid">${field('Name',`team.${i}.name`,{required:true,max:120})}${field('Initials',`team.${i}.initials`,{max:8})}${field('Role',`team.${i}.role`,{full:true,max:180})}${field('Introduction',`team.${i}.description`,{textarea:true,full:true,max:1800})}${field('Profile address',`team.${i}.slug`,{full:true,max:90,help:'Used in /teamjob/your-profile-name/. Lowercase letters, numbers and hyphens.'})}${field('Specialisations · one per line',`team.${i}.specialties`,{textarea:true,array:true})}${field('Experience highlights · one per line',`team.${i}.experience`,{textarea:true,array:true})}<label class="toggle" style="grid-column:1/-1"><input type="checkbox" data-bind="team.${i}.experienceIsSample" ${p.experienceIsSample!==false?'checked':''}>These are illustrative sample highlights. Replace them with verified work before unchecking.</label>${mediaField('Profile photograph',`team.${i}.avatar`,false)}<div class="admin-field full"><label for="person-projects-${i}">Associated studio work</label><select id="person-projects-${i}" multiple data-team-projects="${i}" style="min-height:120px">${workspace.state.projects.map(project=>`<option value="${E(project.id)}" ${(p.projects||[]).includes(project.id)?'selected':''}>${E(project.name)}</option>`).join('')}</select><small>Selected projects appear on this person’s public profile.</small></div></div></section>`).join('')}</div>`}`;}
function miniCampaign(o,emptyAction=false){
 const value=o||{title:'Your next announcement starts here.',body:'A launch, a new direction, or news worth sharing. Give it a considered introduction.',eyebrow:'VELORYZ / BROADCASTS',kind:'announcement',animation:'orbit',theme:'ivory'};
 return CampaignDesign.card(value,{compact:true,brandLogo:workspace.state.branding.headerLogo})+(emptyAction?`<button class="mini-cta" data-action="${o?'edit-offer':'new-offer'}" ${o?'data-id="'+E(o.id)+'"':''}>${o?'Edit campaign':'Create a campaign'} ↗</button>`:'');
}

function offersPage(){
 if(window.VeloryzCampaignCenter)return window.VeloryzCampaignCenter.page();
 const list=workspace.state.offers.filter(o=>campaignFilter==='all'||(campaignFilter==='pinned'?(o.placement||'popup')==='pinned':o.kind===campaignFilter));
 return `${heading('Studio broadcasts','Good news. A beautiful entrance.','Design an announcement, run an advertisement, or keep an important message pinned above every public page.',`<button class="admin-button" data-action="new-offer">${icon('plus')}New campaign</button>`)}<div class="broadcast-intro">${[['announcement','popup','content','Announce something.','A cinematic popup, branded artwork and useful links.'],['ad','slider','offer','Sliding advertisement','Rotate ads directly below the main navigation.'],['announcement','pinned','publish','Pin the important things.','A compact message above the navigation on every public page.']].map(([kind,placement,ico,title,body])=>`<article>${icon(ico)}<strong>${title}</strong><p>${body}</p><button class="text-link" data-action="new-offer" data-kind="${kind}" data-placement="${placement}">Create ${placement==='pinned'?'pinned message':kind==='ad'?'advertisement':'announcement'} ↗</button></article>`).join('')}</div><div class="campaign-filter-bar" role="group" aria-label="Filter broadcasts">${[['all','All broadcasts'],['announcement','Announcements'],['ad','Advertisements'],['offer','Offers'],['pinned','Pinned messages']].map(([v,l])=>`<button class="${v===campaignFilter?'selected':''}" data-broadcast-filter="${v}" aria-pressed="${v===campaignFilter}">${l}</button>`).join('')}</div>${list.length?`<div class="offers-grid">${list.map(o=>`<article class="offer-card">${miniCampaign(o)}<div class="offer-card-controls"><label class="toggle"><input type="checkbox" data-offer-toggle="${E(o.id)}" ${o.enabled?'checked':''} aria-label="Enable ${E(o.title)}">${E(offerStatus(o))}</label><div class="campaign-actions"><button class="icon-button" data-action="preview-offer" data-id="${E(o.id)}" aria-label="Preview ${E(o.title)}">${icon('eye')}</button><button class="icon-button" data-action="edit-offer" data-id="${E(o.id)}" aria-label="Edit ${E(o.title)}">${icon('edit')}</button><button class="icon-button" data-action="duplicate-offer" data-id="${E(o.id)}" aria-label="Duplicate ${E(o.title)}">${icon('plus')}</button><button class="icon-button delete" data-action="delete-offer" data-id="${E(o.id)}" aria-label="Remove ${E(o.title)}">${icon('trash')}</button></div></div><div class="offer-meta"><span class="campaign-type-badge">${(o.placement||'popup')==='pinned'?'Pinned above navigation':o.placement==='slider'?'Sliding ad beneath navigation':(o.placement||'popup')==='inline'?'In-page advertisement':'Popup + optional ribbon'}</span><span>Priority ${o.priority}</span></div><div class="offer-meta"><span>${o.startAt?compactDate(o.startAt):'Starts when published'}${o.endAt?' → '+compactDate(o.endAt):' · No end date'}</span></div></article>`).join('')}</div>`:`<section class="admin-panel">${empty('offer','A fresh place for your next update.','Choose a campaign type above, add your artwork and links, then preview and publish.','new-offer','Create a campaign')}</section>`}<div class="offer-timing-note">Save draft → Preview draft → Publish site. Popup frequency is configurable; a refresh can show it again within five seconds. Scheduled campaigns start and expire automatically. The highest-priority active pinned message appears across every public page.</div>`;
}

function brandingPage(){const slots=[['headerLogo','Header logo','The main wordmark in your website navigation.'],['footerLogo','Footer logo','The studio identity at the bottom of every page.'],['heroLogo','Hero emblem','Replace the sculptural V with your own transparent emblem.'],['productLogo','VELORI logo','The product identity on the VELORI showcase page.'],['favicon','Browser icon','A square image works best in browser tabs and bookmarks.']];return `${heading('Unmistakably yours','A consistent identity.','Change each logo independently. Upload transparent PNG or WebP assets, or use an existing image from the media library.')}<div class="logo-grid">${slots.map(([key,title,desc])=>`<section class="logo-card"><div class="logo-preview">${workspace.state.branding[key]?`<img src="${E(workspace.state.branding[key])}" alt="${title}">`:`<span class="logo-placeholder">${key==='productLogo'?'velori.':key==='favicon'||key==='heroLogo'?'V':'VELORYZ'}</span>`}</div><div class="logo-card-copy"><h3>${title}</h3><p>${desc}</p><div class="logo-actions"><button class="admin-button secondary" data-action="choose-logo" data-id="${key}">${icon('media')}Choose image</button><button class="admin-button ghost" data-action="reset-logo" data-id="${key}">Use original</button></div></div></section>`).join('')}</div>`;}

function aiMindsetPage(){
 const advisers=[
  ['happy','Happy','Welcome & enquiries','Warm, energetic first contact, natural conversations and a clear route into project discovery.'],
  ['nikhil','Nikhil','Research & decisions','Analytical reasoning, scope comparison, budgets, trade-offs and evidence-first recommendations.'],
  ['milky','Milky','Brand & visual direction','Original creative concepts, visual language, typography, motion and distinctive identity.'],
  ['ritik','Ritik','Engineering & debugging','Precise implementation guidance, practical debugging, integrations and technical feasibility.'],
  ['aryan','ARYAN','Executive strategy','Complex project reviews, strategic direction, architecture choices and final recommendations.']
 ];
 const cards=advisers.map(([id,name,focus,description],i)=>'<article class="ad-ai-mind-card" aria-label="'+E(name)+' adviser specialty">'+
  '<header class="ad-ai-mind-card-head"><img src="/assets/ai-avatars/'+id+'.webp" width="65" height="65" loading="lazy" alt="'+E(name)+' adviser avatar"><div><span>ADVISER 0'+(i+1)+' / '+E(focus).toUpperCase()+'</span><h2>'+E(name)+'</h2><p>'+E(description)+'</p></div></header>'+
  '<div class="admin-form-grid">'+field('Published specialty brief','site.'+id+'Brief',{textarea:true,full:true,max:500,placeholder:'Describe what this adviser should prioritize, and how to assist visitors.',help:'Up to 500 characters. This is a published CMS input to the adviser prompt, not full model retraining.'})+'</div>'+
  '<div class="ad-ai-mind-card-foot"><span>Public character AI · CMS-controlled specialty</span><a href="#/platform">Connection settings ↗</a></div></article>').join('');
 return heading('Character intelligence','The AI Mindset Lab','Refine how the five fictional advisers approach public questions. Their live prompts also use published VELORYZ documents, projects and design information.',
  '<a href="#/knowledge-ai" class="admin-button secondary">Four help agents ↗</a> <a href="#/platform" class="admin-button">AI provider connections ↗</a>')+
  '<div class="ad-ai-role-note"><strong>Specialty vs. model settings:</strong> Editing a specialty adjusts the published adviser context. The established personalities, security limits, model/provider settings and external credentials are managed separately. AI responses are not guaranteed to be correct; test live answers before relying on them.</div>'+
  '<section class="ad-ai-mind-grid" aria-label="Five adviser specialties">'+cards+'</section>'+
  '<aside class="ad-publication-note"><span aria-hidden="true">✳</span><span>These five text fields use the existing draft and publication system. Click <strong>Save draft</strong>, review the public site, then <strong>Publish site</strong>. Saving does not issue an AI training job or publish a code deployment.</span></aside>'+
  '<nav class="ad-ai-mind-footer" aria-label="Related intelligence consoles">'+
  '<a href="#/knowledge-ai"><strong>Help & Support agents ↗</strong><span>Configure four independent assistants and test live provider responses.</span></a>'+
  '<a href="#/platform"><strong>Provider & model setup ↗</strong><span>Review the protected studio-wide AI connection and its response health.</span></a>'+
  '<a href="#/documentation"><strong>Public knowledge & guides ↗</strong><span>Keep source material accurate for documentation-grounded answers.</span></a></nav>';
}

function healthPage(){
 if(window.VeloryzFlightdeck)return window.VeloryzFlightdeck.page();
 return heading('Operations & reliability','System diagnostics','Run real owner-authorized checks for the database, media storage and AI setup, plus the current site’s video files. No checks are run until you request them.')+
 '<section class="ad-diagnostics-console" aria-label="Service and media checks"><div class="ad-diagnostics-heading"><div><span class="ad-kicker">REAL RESPONSES / NO SIMULATED STATUSES</span><h2>Know what actually works.</h2><p>Inspect this deployed site rather than assuming a GitHub merge has appeared in production. These checks are read-only and will never send an AI prompt, upload a file or modify a client record.</p></div><button type="button" class="admin-button" data-action="run-health">Run all checks ↻</button></div>'+
 '<div id="ad-diagnostics-results" class="ad-diagnostics-results" role="status" aria-live="polite">'+
 ['Website backend','Media storage access','Studio AI configuration','Original logo video','Optional cinematic video'].map(name=>'<article class="ad-diagnostic-card"><span class="ad-diagnostic-state">NOT CHECKED</span><strong>'+E(name)+'</strong><p>Click Run all checks to verify the current site response.</p></article>').join('')+'</div>'+
 '<p class="ad-media-info">A provider marked “configured” may still fail a live model request; open Provider connections and use its actual connection test. An optional film marked “missing” means the custom MP4 has not been delivered to this host.</p></section>'+
 '<div class="ad-ai-mind-footer"><a href="#/media"><strong>Inspect the Media Library ↗</strong><span>Validate uploaded images, MP4s and reusable URLs.</span></a><a href="#/platform"><strong>Test live AI replies ↗</strong><span>Use the explicit provider test under protected Platform settings.</span></a><a href="#/history"><strong>Review site revisions ↗</strong><span>Content publishing and code hosting are separate workflows.</span></a></div>';
}
async function runAdminDiagnostics(){
 const box=$('#ad-diagnostics-results');if(!box)return;
 const action=$('[data-action="run-health"]');
 if(action){action.disabled=true;action.textContent='Checking current site…';}
 box.innerHTML='<p class="ad-diagnostics-pending">Requesting read-only health information from this site…</p>';
 const checkMedia=async path=>{
  const response=await fetch(path,{method:'HEAD',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(9000)});
  const type=String(response.headers.get('content-type')||'').toLowerCase();
  if(!response.ok||!type.startsWith('video/'))throw Error('Not available as a playable video on this host (HTTP '+response.status+').');
  return {status:'ok',message:'Video endpoint returns '+type+' · HTTP '+response.status+'. Browser playback should still be checked.'};
 };
 const checks=[
  {name:'Website backend',run:async()=>{const data=await api('/api/health');if(!data?.ok)throw Error('Backend health response was not ready.');return {status:'ok',message:'Backend health API confirmed available. This does not verify a separate public deployment.'};}},
  {name:'Media storage access',run:async()=>{const data=await api('/api/admin/media');if(!Array.isArray(data.items))throw Error('Owner media API returned an incomplete list.');return {status:'ok',message:'Owner media API responded; '+data.items.length+' current assets listed (up to 200).'};}},
  {name:'Studio AI configuration',run:async()=>{const data=await api('/api/admin/ai/settings');if(!data?.configured)return {status:'warning',message:'No studio model key reported as configured. Open Provider connections to set one up.'};return {status:'ok',message:'Provider configuration found: '+String(data.provider||'Studio')+' / '+String(data.model||'default model')+'. A live reply still needs a separate test.'};}},
  {name:'Original logo video',run:()=>checkMedia('/assets/frame-cut/reveal.mp4')},
  {name:'Optional cinematic video',run:()=>checkMedia('/assets/brand/intro/veloryz-cinematic-full.mp4')}
 ];
 const outcomes=await Promise.all(checks.map(async c=>{
  try{return {...c,...await c.run()};}
  catch(error){return {name:c.name,status:'warning',message:String(error?.message||'Could not complete the check.').slice(0,270)};}
 }));
 if(!box.isConnected)return;
 box.innerHTML=outcomes.map(x=>'<article class="ad-diagnostic-card"><span class="ad-diagnostic-state '+(x.status==='ok'?'is-ok':'is-warning')+'">'+(x.status==='ok'?'RESPONDING':'CHECK NEEDED')+'</span><strong>'+E(x.name)+'</strong><p>'+E(x.message)+'</p></article>').join('');
 if(action){action.disabled=false;action.textContent='Run checks again ↻';}
}

/* R51.7 — Media & Brand Asset Manager */
let mediaR51Query='',mediaR51Type='all',mediaR51Sort='recent',mediaR51Error='',mediaR51Loading=false,mediaR51Uploading=false;
const mediaR51Originals=[['Main transparent wordmark','/assets/brand/official/Main-Transparent.webp'],['Dark ink wordmark','/assets/brand/official/Main-Dark-Ink-Transparent.webp'],['Website favicon','/assets/favicon.svg'],['Original logo reveal','/assets/frame-cut/reveal.mp4']];
function mediaR51Refs(state,url,origin){
 const results=[];
 if(!url)return results;
 const normalize=v=>{try{const parsed=new URL(v,origin);return parsed.origin+parsed.pathname;}catch{return null;}};
 const target=normalize(url);
 function scan(v,p){
  if(typeof v==='string'){if(v===url||(target&&normalize(v)===target))results.push(p.join(' › '));}
  else if(v&&typeof v==='object')Object.entries(v).forEach(([k,x])=>scan(x,[...p,k]));
 }
 scan(state,[]);return results;
}
function mediaR51Select(items,query,type,sort,state,origin){
 const q=query.trim().toLowerCase();
 return items.filter(m=>{
  const refs=mediaR51Refs(state,m.url,origin);
  return (!q||[m.filename,m.mime,m.id,...refs].some(v=>String(v||'').toLowerCase().includes(q)))&&
  (type==='all'||type==='image'&&m.mime?.startsWith('image/')||type==='video'&&m.mime?.startsWith('video/')||type==='used'&&refs.length||type==='unused'&&!refs.length);
 }).sort((a,b)=>sort==='name'?String(a.filename).localeCompare(String(b.filename)):sort==='size'?Number(b.size)-Number(a.size):String(b.created_at||'').localeCompare(String(a.created_at||'')));
}
function mediaR51Size(n){n=Number(n)||0;return n>=1048576?(n/1048576).toFixed(2)+' MB':(n/1024).toFixed(1)+' KB';}
function mediaR51SafeUrl(m){return /^\/media\/[a-z0-9-]+$/i.test(m.url||'')?m.url:'';}
function mediaR51Grid(){
 if(mediaR51Error)return '<div class="empty-state" role="alert"><h3>Media library unavailable</h3><p>'+E(mediaR51Error)+'</p><button class="admin-button secondary" data-action="reload-media">Retry library</button></div>';
 if(!mediaLoaded)return '<div class="empty-state" role="status"><p>Opening your media library…</p></div>';
 const items=mediaR51Select(mediaItems,mediaR51Query,mediaR51Type,mediaR51Sort,workspace.state,location.origin);
 return '<p role="status">'+items.length+' of '+mediaItems.length+' returned assets</p>'+(items.length?'<div class="media-grid">'+items.map(m=>{
  const refs=mediaR51Refs(workspace.state,m.url,location.origin),image=m.mime?.startsWith('image/'),url=mediaR51SafeUrl(m);
  return '<article class="media-card"><div class="media-thumb">'+(image&&url?'<img src="'+E(url)+'" alt="" loading="lazy">':icon('film'))+'</div><div class="media-card-info"><strong>'+E(m.filename)+'</strong><small>'+E(m.mime)+' · '+E(mediaR51Size(m.size))+'</small><small>'+E(refs.length?refs.length+' current draft reference(s)':'No current draft reference found')+'</small><div class="media-card-actions"><button type="button" data-r51-media-inspect="'+E(m.id)+'">Inspect</button>'+(url?'<button type="button" data-action="copy-media" data-id="'+E(m.id)+'">Copy link</button><a href="'+E(url)+'" target="_blank" rel="noopener noreferrer">Open ↗</a>':'')+'</div></div></article>';
 }).join('')+'</div>':'<div class="empty-state"><h3>No matching assets</h3><p>Change the filters or upload a file.</p></div>');
}
function mediaPage(){
 const images=mediaItems.filter(m=>m.mime?.startsWith('image/')).length,videos=mediaItems.filter(m=>m.mime?.startsWith('video/')).length,total=mediaItems.reduce((n,m)=>n+(Number(m.size)||0),0);
 const options=(values,selected)=>values.map(([v,l])=>'<option value="'+v+'" '+(v===selected?'selected':'')+'>'+l+'</option>').join('');
 return heading('Creative operations','Media & brand assets','Inspect reusable website files, monitor uploads and keep original studio assets separate.','<button type="button" class="admin-button secondary" data-action="reload-media">Refresh library ↻</button>')+
 '<section class="form-card"><div class="form-card-header"><div><h2>Protected studio originals</h2><p>Code-controlled assets. This workspace cannot replace or archive these files, or the original 3D V and scarf motion.</p></div><a class="admin-button secondary" href="#/branding">Brand placement settings ↗</a></div><div class="media-grid">'+mediaR51Originals.map(([name,url])=>'<article class="media-card"><div class="media-thumb">'+(url.endsWith('.mp4')?icon('film'):'<img src="'+E(url)+'" alt="'+E(name)+'" loading="lazy">')+'</div><div class="media-card-info"><strong>'+E(name)+'</strong><small>Source-controlled · read only</small><div class="media-card-actions"><a href="'+E(url)+'" target="_blank" rel="noopener noreferrer">Open original ↗</a></div></div></article>').join('')+'</div></section>'+
 '<section class="form-card"><div class="form-card-header"><div><h2>Uploaded media</h2><p>'+(mediaLoaded&&!mediaR51Error?images+' images · '+videos+' videos · '+mediaR51Size(total)+' in returned records':'Inventory not yet available')+'. Existing API returns up to 200 active assets, not total storage usage.</p></div></div><section class="upload-zone" data-r51-media-drop aria-label="Upload a website asset">'+icon('upload')+'<h3>Drop a file or browse</h3><p>PNG, JPG, WebP, GIF, AVIF up to 8 MB. MP4 or WebM up to 25 MB.<br>Uploaded website files have public links. Do not upload confidential files.</p><button type="button" class="admin-button" data-action="upload" '+(preview||mediaR51Uploading?'disabled':'')+'>'+icon('plus')+'Choose file</button></section><div id="upload-state" aria-live="polite"></div><div class="admin-form-grid"><div class="admin-field full"><label for="media-r51-search">Search filename, type or current draft reference</label><input id="media-r51-search" type="search" value="'+E(mediaR51Query)+'" placeholder="Search assets…"></div><div class="admin-field"><label for="media-r51-type">Asset type or usage</label><select id="media-r51-type">'+options([['all','All assets'],['image','Images'],['video','Videos'],['used','Referenced in current draft'],['unused','No current draft reference found']],mediaR51Type)+'</select></div><div class="admin-field"><label for="media-r51-sort">Sort by</label><select id="media-r51-sort">'+options([['recent','Newest first'],['name','Filename A–Z'],['size','Largest first']],mediaR51Sort)+'</select></div></div><div id="media-r51-grid">'+mediaR51Grid()+'</div><p>Usage covers the loaded CMS draft, including unsaved edits, not published-only content, historical versions, external links or source-controlled pages. Archiving is disabled here because public links may stop working.</p></section>';
}
function mediaR51Inspect(id){
 const m=mediaItems.find(x=>x.id===id);if(!m)return;
 const refs=mediaR51Refs(workspace.state,m.url,location.origin),url=mediaR51SafeUrl(m);
 const visual=url?(m.mime?.startsWith('image/')?'<img data-r51-media-dim src="'+E(url)+'" alt="'+E(m.filename)+'" style="max-width:100%;max-height:360px;object-fit:contain">':'<video data-r51-media-dim src="'+E(url)+'" controls playsinline preload="metadata" style="max-width:100%;max-height:360px"></video>'):'';
 showModal('Asset inspector','File metadata and current draft usage.',visual+'<dl><dt>Filename</dt><dd>'+E(m.filename)+'</dd><dt>Type</dt><dd>'+E(m.mime)+'</dd><dt>Size</dt><dd>'+E(mediaR51Size(m.size))+'</dd><dt>Uploaded</dt><dd>'+E(m.created_at?friendlyDate(m.created_at):'Refresh to load date')+'</dd><dt>Dimensions / duration</dt><dd id="media-r51-dimensions">Reading media metadata…</dd></dl><h3>Current draft references</h3>'+(refs.length?'<ul>'+refs.map(p=>'<li>'+E(p)+'</li>').join('')+'</ul>':'<p>No exact URL reference found in the loaded draft.</p>')+'<p>Not a complete published or historical usage audit. Archiving is unavailable in this workspace.</p>','<button type="button" class="admin-button secondary" data-action="close-modal">Close</button>');
 const node=document.querySelector('[data-r51-media-dim]'),label=document.getElementById('media-r51-dimensions');
 if(!node||!label){if(label)label.textContent='Unavailable';return;}
 const report=()=>{if(node.tagName==='IMG'&&node.naturalWidth)label.textContent=node.naturalWidth+' × '+node.naturalHeight+' px';else if(node.videoWidth)label.textContent=node.videoWidth+' × '+node.videoHeight+' px'+(Number.isFinite(node.duration)?' · '+node.duration.toFixed(1)+' s':'');};
 node.addEventListener('load',report);node.addEventListener('loadedmetadata',report);node.addEventListener('error',()=>{label.textContent='Media could not be loaded';});report();
}
function mediaR51Refresh(){const el=document.getElementById('media-r51-grid');if(el)el.innerHTML=mediaR51Grid();}
document.addEventListener('input',e=>{if(e.target.id==='media-r51-search'){mediaR51Query=e.target.value;mediaR51Refresh();}});
document.addEventListener('change',e=>{if(e.target.id==='media-r51-type'){mediaR51Type=e.target.value;mediaR51Refresh();}if(e.target.id==='media-r51-sort'){mediaR51Sort=e.target.value;mediaR51Refresh();}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-r51-media-inspect]');if(b)mediaR51Inspect(b.dataset.r51MediaInspect);});
document.addEventListener('dragover',e=>{if(e.target.closest('[data-r51-media-drop]')){e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect=preview||mediaR51Uploading?'none':'copy';}});
document.addEventListener('drop',e=>{if(!e.target.closest('[data-r51-media-drop]'))return;e.preventDefault();if(preview||mediaR51Uploading)return;const files=e.dataTransfer?.files;if(files?.length!==1){toast('Choose one asset at a time.');return;}uploadFile(files[0]);});
function mediaR51Transfer(body,progress){
 return new Promise((resolve,reject)=>{
  const xhr=new XMLHttpRequest();xhr.open('POST','/api/admin/media');xhr.timeout=90000;xhr.responseType='json';
  xhr.upload.onprogress=e=>{if(e.lengthComputable)progress(Math.min(100,Math.round(e.loaded/e.total*100)));};
  xhr.onload=()=>{const data=xhr.response;if(xhr.status>=200&&xhr.status<300&&data)resolve(data);else reject(Object.assign(new Error(data?.error||'Invalid media response. Refresh before retrying.'),{status:xhr.status}));};
  xhr.onerror=()=>reject(new Error('Network interrupted. Refresh library before retrying.'));
  xhr.ontimeout=()=>reject(Object.assign(new Error('Upload timed out. Refresh before retrying.'),{name:'TimeoutError'}));
  xhr.onabort=()=>reject(new Error('Upload interrupted. Refresh before retrying.'));
  xhr.send(body);
 });
}
function mediaCard(m,picker=false){return `${picker?`<button class="media-picker-button" data-action="pick-media" data-id="${E(m.id)}">`:''}<article class="media-card"><div class="media-thumb">${m.mime.startsWith('image/')?`<img src="${E(m.url)}" alt="${E(m.filename)}" loading="lazy">`:picker?icon('film'):`<video src="${E(m.url)}" controls playsinline preload="none" muted aria-label="Preview ${E(m.filename)}"></video>`}</div><div class="media-card-info"><strong>${E(m.filename)}</strong><small>${m.mime.startsWith('image/')?'Image':'Video'} · ${(m.size/1024/1024).toFixed(2)} MB</small>${picker?'':`<div class="media-card-actions"><button data-action="copy-media" data-id="${E(m.id)}">Copy link</button><a href="${E(m.url)}" target="_blank" rel="noopener">Open ↗</a><button data-action="archive-media" data-id="${E(m.id)}">Archive</button></div>`}</div></article>${picker?'</button>':''}`;}
function historyPage(){return `${heading('Room to evolve','A history worth keeping.','Each publication is saved. Restore a previous version to a draft, review it, then publish when ready.')}<section class="admin-panel">${!historyLoaded?'<div class="empty-state"><p>Opening the version history…</p></div>':historyItems.length?historyItems.map(h=>`<div class="history-item"><span class="history-version">v${h.revision}</span><div class="history-copy"><h3>${E(h.summary)}</h3><p>${friendlyDate(h.created_at)}</p></div>${h.revision===workspace.publishedVersion?'<span class="pill">Current</span>':''}<button class="admin-button secondary" data-action="restore" data-id="${E(h.id)}">Restore draft ${icon('history')}</button></div>`).join(''):empty('history','Your next chapter starts here.','Version history will appear after your first publication.','','')}</section>`;}
function documentationPage(){
 const enabled=getPath(workspace.state,'site.documentation.enabled')!==false;
 return heading('Knowledge base','Documentation & CMS links','Manage the public knowledge system, editorial settings, 152 articles and navigation.','<a class="admin-button secondary" href="/docs/" target="_blank" rel="noopener noreferrer">Open documentation ↗</a>')
+ "<section class=\"form-card\"><div class=\"form-card-header\"><div><h2>Public documentation link</h2><p>Edit the link in the website header and footer. Changes to these fields require Save draft → Publish.</p></div></div><label class=\"toggle docs-admin-toggle\"><input type=\"checkbox\" data-bind=\"site.documentation.enabled\" "+(enabled?'checked':'')+"> Show Documentation in the website navigation</label><div class=\"admin-form-grid\">"
+field('Navigation label','site.documentation.navLabel',{max:35,required:true})
+field('Documentation heading','site.documentation.heading',{max:125,required:true})
+field('Introduction','site.documentation.introduction',{textarea:true,max:800,full:true,required:true})
+ "</div></section><section class=\"form-card\"><div class=\"form-card-header\"><div><h2>Existing Studio service guides (11)</h2><p>Read the complete guides directly on veloryz.online. The 11 original service guides remain source-controlled, and the article editor below manages published overrides for these guides plus 141 product and help articles.</p></div></div><div class=\"docs-admin-list\"><a class=\"docs-admin-entry\" href=\"/docs/overview/\" target=\"_blank\" rel=\"noopener noreferrer\"><span><strong>Documentation index</strong><small>Start with the complete guide directory</small></span><span>Open ↗</span></a><a class=\"docs-admin-entry\" href=\"/docs/experience/\" target=\"_blank\" rel=\"noopener noreferrer\"><span><strong>Experience & navigation</strong><small>Visitor steps, buttons and accessible workflow</small></span><span>Open ↗</span></a><a class=\"docs-admin-entry\" href=\"/docs/architecture/\" target=\"_blank\" rel=\"noopener noreferrer\"><span><strong>Architecture & data flow</strong><small>Implementation and integration details</small></span><span>Open ↗</span></a><a class=\"docs-admin-entry\" href=\"/docs/project-ai/\" target=\"_blank\" rel=\"noopener noreferrer\"><span><strong>Project AI operations</strong><small>AI provider setup, controls and fallback</small></span><span>Open ↗</span></a><a class=\"docs-admin-entry\" href=\"/docs/pricing/\" target=\"_blank\" rel=\"noopener noreferrer\"><span><strong>Pricing & promotions</strong><small>Project estimates, quotations and offers</small></span><span>Open ↗</span></a><a class=\"docs-admin-entry\" href=\"/docs/client-portal/\" target=\"_blank\" rel=\"noopener noreferrer\"><span><strong>Enquiries & client portal</strong><small>Reference and invitation code process</small></span><span>Open ↗</span></a><a class=\"docs-admin-entry\" href=\"/docs/privacy/\" target=\"_blank\" rel=\"noopener noreferrer\"><span><strong>Privacy & security</strong><small>Data handling and security checklist</small></span><span>Open ↗</span></a><a class=\"docs-admin-entry\" href=\"/docs/copyright/\" target=\"_blank\" rel=\"noopener noreferrer\"><span><strong>Copyright & licensing</strong><small>Ownership, third-party rights and contracts</small></span><span>Open ↗</span></a><a class=\"docs-admin-entry\" href=\"/docs/quality/\" target=\"_blank\" rel=\"noopener noreferrer\"><span><strong>QA & accessibility</strong><small>Release checks, test matrix and accessibility</small></span><span>Open ↗</span></a><a class=\"docs-admin-entry\" href=\"/docs/troubleshooting/\" target=\"_blank\" rel=\"noopener noreferrer\"><span><strong>Troubleshooting</strong><small>Diagnose and recover from common issues</small></span><span>Open ↗</span></a><a class=\"docs-admin-entry\" href=\"/docs/communications/\" target=\"_blank\" rel=\"noopener noreferrer\"><span><strong>Studio communication</strong><small>Copy guidelines and reliable promises</small></span><span>Open ↗</span></a></div><div class=\"docs-admin-note\"><strong>Public visibility and legal notice</strong><p>Disabling the menu link does not make the article URLs private. Copyright and privacy planning documents are not signed contracts or certificates.</p></div></section><section class=\"form-card\"><div class=\"form-card-header\"><div><h2>Documentation source workflow</h2><p>Edit documentation in docs/project-creator/, then rebuild the public docs-library.json file. Keep all guides reviewed and accurate before publishing a release.</p></div></div><a class=\"admin-button secondary\" href=\"https://github.com/veloryzhere-prog/veloryz-studio/tree/main/VELORYZ-Studio/docs/project-creator\" target=\"_blank\" rel=\"noopener noreferrer\">Open documentation sources ↗</a></section>";
}
function settingsPage(){return `${heading('The practical details','Connected, from the start.','Keep your studio contact information, visual accent and visitor invitation up to date.')}<section class="form-card"><div class="form-card-header"><div><h2>Your studio identity.</h2><p>The name and short label used with your default wordmark.</p></div></div><div class="admin-form-grid">${field('Studio name','site.name',{required:true,max:60})}${field('Wordmark subtitle','site.tagline',{max:100})}${field('Accent colour','site.accent',{type:'color'})}${field('Location','site.location',{max:180})}</div></section><section class="form-card"><div class="form-card-header"><div><h2>Keep the conversation open.</h2><p>Contact changes update consultation drafts, WhatsApp links and email links across the website.</p></div></div><div class="admin-form-grid">${field('Business email','site.email',{type:'email',required:true,max:180})}${field('WhatsApp / phone','site.phone',{required:true,max:20,help:'Country code and digits only. Example: 919955326740.'})}${field('VELORI website','site.productUrl',{full:true,max:2000})}</div></section><section class="form-card"><div class="form-card-header"><div><h2>A considered invitation.</h2><p>Offers take priority over the consultation invitation so visitors see one clear message.</p></div></div><div class="admin-form-grid"><label class="toggle"><input type="checkbox" data-bind="site.consultationEnabled" ${workspace.state.site.consultationEnabled?'checked':''}>Show the consultation invitation on fresh visits</label>${field('Consultation delay · seconds','site.consultationDelay',{type:'number',help:'Between 6 and 60 seconds. Campaign popups always appear within 5 seconds.'})}${mediaField('Studio film','branding.showreel',false,'video')}</div></section><section class="form-card"><div class="form-card-header"><div><h2>Project Creator · pricing assumptions.</h2><p>These published values shape the public <strong>illustrative estimate</strong>, not a fixed offer. Changes go live after you save and publish the site.</p></div></div><div class="admin-form-grid">
 ${field('Starting allowance · ₹','site.creatorPricing.base',{type:'number',minNumber:1000,maxNumber:10000000,help:'Used when no catalogue price applies.'})}
 ${field('Each additional page · ₹','site.creatorPricing.pageAllowance',{type:'number',minNumber:0,maxNumber:100000,help:'Applied beyond the first four pages.'})}
 ${field('Standard feature allowance · ₹','site.creatorPricing.featureAllowance',{type:'number',minNumber:0,maxNumber:100000,help:'Advanced features may use a separate planning allowance and always need scoping.'})}
 ${field('Estimate contingency · %','site.creatorPricing.contingencyPct',{type:'number',minNumber:0,maxNumber:100,help:'Illustrates possible scope variation. This is not a tax.'})}
 </div><details class="creator-pricing-details" style="margin-top:19px"><summary style="font-weight:680;cursor:pointer;color:#446f50">Category starting ranges · edit when needed</summary><p style="font-size:11px;color:#879586;margin:11px 0">These category-specific starting allowances keep custom apps and shops from being underpriced like simple websites. They are planning bases, not promises.</p><div class="admin-form-grid">
 ${field('Business website · ₹','site.creatorPricing.categoryBases.Business',{type:'number',minNumber:1000,maxNumber:10000000})}
 ${field('Portfolio · ₹','site.creatorPricing.categoryBases.Portfolio',{type:'number',minNumber:1000,maxNumber:10000000})}
 ${field('Online store · ₹','site.creatorPricing.categoryBases.Ecommerce',{type:'number',minNumber:1000,maxNumber:10000000})}
 ${field('Agency · ₹','site.creatorPricing.categoryBases.Agency',{type:'number',minNumber:1000,maxNumber:10000000})}
 ${field('SaaS / platform · ₹','site.creatorPricing.categoryBases.SaaS / platform',{type:'number',minNumber:1000,maxNumber:10000000})}
 ${field('Custom app · ₹','site.creatorPricing.categoryBases.Custom App',{type:'number',minNumber:1000,maxNumber:10000000})}
 ${field('Restaurant · ₹','site.creatorPricing.categoryBases.Restaurant',{type:'number',minNumber:1000,maxNumber:10000000})}
 ${field('Editorial · ₹','site.creatorPricing.categoryBases.Editorial',{type:'number',minNumber:1000,maxNumber:10000000})}
 ${field('Education · ₹','site.creatorPricing.categoryBases.Education',{type:'number',minNumber:1000,maxNumber:10000000})}
 ${field('Community · ₹','site.creatorPricing.categoryBases.Community',{type:'number',minNumber:1000,maxNumber:10000000})}
 </div></details><details class="creator-promo-details" style="margin-top:19px"><summary style="cursor:pointer;font-weight:690;color:#446f50">Optional creator promotion · approved offers only</summary><p style="font-size:11px;color:#819183;line-height:1.65;margin:12px 0">A published offer appears beside the estimate but is never deducted automatically. The team confirms eligibility in writing. Leave disabled until terms are ready.</p><div class="admin-form-grid">
 ${field('Show promotion','site.creatorPricing.promotion.enabled',{choices:[['false','Disabled'],['true','Enabled']]})}
 ${field('Offer title','site.creatorPricing.promotion.title',{max:90})}
 ${field('Offer details / eligibility','site.creatorPricing.promotion.details',{textarea:true,full:true,max:240,help:'State what qualifies and what is excluded.'})}
 ${field('Optional promo code','site.creatorPricing.promotion.code',{max:26,help:'Uppercase letters, numbers and hyphens only.'})}
 ${field('Discount percentage · optional','site.creatorPricing.promotion.percent',{type:'number',minNumber:0,maxNumber:50,help:'Display only; the studio team approves the final quote.'})}
 ${field('Expires on · optional','site.creatorPricing.promotion.expiresAt',{type:'date'})}
 </div></details><p style="font-size:11px;line-height:1.7;color:#84927e;margin-top:13px">Edit → Save draft → Publish. Existing client proposals do not change automatically; each quote must be reviewed on its own terms.</p></section><section class="form-card"><div class="form-card-header"><div><h2>Your content, in your hands.</h2><p>Export a backup or import a studio content document. Imported content becomes a draft.</p></div></div><div class="form-actions" style="display:flex;gap:10px;flex-wrap:wrap"><button class="admin-button secondary" data-action="export">${icon('download')}Export content</button><button class="admin-button secondary" data-action="import">${icon('upload')}Import content</button><button class="admin-button danger" data-action="discard">Discard draft changes</button></div></section>`;}
function mediaField(label,path,edit=true,type='image'){const value=getPath(edit?editor:workspace.state,path);return `<div class="admin-field full"><label>${label}</label><input ${edit?'data-edit':'data-bind'}="${path}" data-media-input="${path}" value="${E(value)}" placeholder="Choose a file or paste a media URL"><div class="media-field-preview" data-media-preview="${path}">${value?type==='video'?`<video src="${E(value)}" controls preload="metadata"></video>`:`<img src="${E(value)}" alt="${label} preview">`:icon(type==='video'?'film':'media')}</div><div class="media-field-actions"><button type="button" data-action="choose-editor-media" data-path="${path}" data-context="${edit?'editor':'state'}" data-type="${type}">Choose ${type}</button><button type="button" data-action="clear-editor-media" data-path="${path}" data-context="${edit?'editor':'state'}" data-type="${type}">Remove</button></div></div>`;}
let cmsEditGeneration=0;
function markDirty(){cmsEditGeneration++;workspace.dirty=true;window.VeloryzVisualCMS?.sync();const release=$('.os-release-link');if(release)release.textContent='Unsaved website edits ↗';const label=$('#workspace-status');if(label){label.textContent='Unsaved changes';label.classList.add('unsaved');}}
async function saveDraft(){
 if(preview){toast('Sign in on the deployed website to save changes.');return false;}
 const savedOwner=workspace,generation=cmsEditGeneration;
 const result=await api('/api/admin/draft',{method:'PUT',body:JSON.stringify({state:workspace.state,draftVersion:workspace.draftVersion})});if(workspace!==savedOwner)return false;workspace.draftVersion=result.draftVersion;workspace.updatedAt=result.updatedAt;workspace.dirty=generation!==cmsEditGeneration;workspace.hasDraft=true;window.VeloryzVisualCMS?.sync();
 const label=$('#workspace-status');if(label){label.textContent=workspace.dirty?'New unsaved edits':'Draft changes saved';label.classList.toggle('unsaved',workspace.dirty);}return true;
}
async function publish(){
 if(busy)return;if(preview){toast('Publishing is available after the owner signs in.');return;}busy=true;updateBusy(true);
 try{if(workspace.dirty){if(!await saveDraft()||workspace.dirty)throw Error('New edits arrived while saving. Review and publish again.');}const publishGeneration=cmsEditGeneration,publishOwner=workspace;const data=await api('/api/admin/publish',{method:'POST',body:JSON.stringify({draftVersion:workspace.draftVersion,publishedVersion:workspace.publishedVersion,summary:'Studio website updated'})});if(workspace!==publishOwner)return;workspace.publishedVersion=data.publishedVersion;workspace.updatedAt=data.updatedAt;workspace.hasDraft=false;workspace.dirty=publishGeneration!==cmsEditGeneration;historyLoaded=false;try{localStorage.setItem('veloryz.publication',String(data.publishedVersion));}catch{}render();toast(workspace.dirty?'Saved revision published. Newer unsaved edits remain.':'Published. Your website now has the latest studio content.');}
 catch(error){toast(error.message);}finally{busy=false;updateBusy(false);}
}
function updateBusy(value){$$('[data-action="save"],[data-action="publish"]').forEach(button=>button.disabled=value);}
function showModal(title,description,content,footer='',size=''){
 const previous=$('.admin-modal-backdrop');if(previous){modalStack.push({element:previous,focus:modalFocus,active:document.activeElement});previous.remove();}
 modalFocus=document.activeElement;$('#admin-modal').innerHTML=`<div class="admin-modal-backdrop"><section class="admin-modal ${size}" role="dialog" aria-modal="true" aria-labelledby="admin-dialog-title" tabindex="-1"><header class="admin-modal-header"><div><h2 id="admin-dialog-title">${title}</h2><p>${description}</p></div><button class="modal-x" data-action="close-modal" aria-label="Close dialog">×</button></header><div class="admin-modal-body">${content}</div>${footer?`<footer class="admin-modal-footer">${footer}</footer>`:''}</section></div>`;
 document.body.style.overflow='hidden';$('#admin-root').inert=true;requestAnimationFrame(()=>$('.admin-modal').focus({preventScroll:true}));
}
function closeModal(){
 enquiryModalRecord=null;
 $$('.admin-modal video').forEach(v=>v.pause());$('#admin-modal').innerHTML='';
 if(modalStack.length){const old=modalStack.pop();$('#admin-modal').append(old.element);modalFocus=old.focus;if(old.active?.isConnected)old.active.focus({preventScroll:true});return;}
 document.body.style.overflow='';$('#admin-root').inert=false;if(modalFocus?.isConnected)modalFocus.focus({preventScroll:true});editorDirty=false;
}
function confirmAction(title,message,action,label='Continue',publishRemoval=false){
 showModal(title,'A considered next step.',`<p style="font-size:12px;line-height:1.8;color:#87977b">${message}</p>`,`<button class="admin-button secondary" data-action="close-modal">Cancel</button><button class="admin-button" data-action="confirm-action">${label}</button>${publishRemoval&&!preview?'<button class="admin-button" data-action="confirm-publish">Remove &amp; publish site</button>':''}`,'small');confirmAction.callback=action;
}
function openProject(id){
 editorKind='project';editorDirty=false;
 editor=id?structuredClone(workspace.state.projects.find(p=>p.id===id)):{id:'project-'+newItemId(),name:'',category:'',type:'web',status:'In development',year:String(new Date().getFullYear()),description:'',scope:[],approach:'',note:'',published:true,featured:false,order:workspace.state.projects.length,cover:'',video:'',website:''};
 const edit={editor:true};
 showModal(id?'Refine this project.':'Make room for good work.','A clear story, considered visuals and the details behind your work.',`<form id="editor-form" data-editor-form><div class="admin-form-grid">${field('Project name','name',{...edit,required:true,max:120})}${field('Project category','category',{...edit,max:100,placeholder:'e.g. Digital product'})}${field('Work filter','type',{...edit,choices:[['web','Web experience'],['product','Digital product'],['brand','Brand identity'],['motion','Motion & film']]})}${field('Project status','status',{...edit,max:100})}${field('Year / small label','year',{...edit,max:100})}${field('Display order · starts at 0','order',{...edit,type:'number'})}${field('The project story','description',{...edit,textarea:true,full:true,max:7000})}${field('The focus · one item per line','scope',{...edit,textarea:true,array:true})}${field('The approach','approach',{...edit,textarea:true,max:7000})}${mediaField('Cover image','cover')}${mediaField('Project film','video',true,'video')}${field('Project website','website',{...edit,full:true,max:2000,placeholder:'https://your-project.com'})}${field('Project note','note',{...edit,textarea:true,full:true,max:2000})}<label class="toggle"><input type="checkbox" data-edit="published" ${editor.published?'checked':''}>Visible on the website after publishing</label><label class="toggle"><input type="checkbox" data-edit="featured" ${editor.featured?'checked':''}>Highlighted on the homepage</label></div><div id="editor-error"></div></form>`,`<span class="footer-hint">Publishing includes all saved draft changes.</span><button class="admin-button secondary" data-action="close-modal">Cancel</button><button class="admin-button" type="submit" form="editor-form">Save draft</button><button class="admin-button" type="submit" form="editor-form" value="publish">Save &amp; publish site</button>`);
}
function dateInput(value){if(!value)return '';const d=new Date(value);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}
function openOfferEditor(id,kind='offer',placement='popup'){
 if(!id&&workspace.state.offers.length>=30){toast('The campaign limit is 30 records. Remove an unused campaign from the draft first.');return;}
 if(id&&!workspace.state.offers.some(o=>o.id===id)){toast('Campaign no longer exists in this draft.');return;}
 editorKind='offer';editorDirty=false;
 editor=CampaignDesign.normal(id?structuredClone(workspace.state.offers.find(o=>o.id===id)):{id:'campaign-'+newItemId(),title:'',eyebrow:'A NOTE FROM VELORYZ',body:'',kind,placement,media:'',mediaType:'none',buttonLabel:'Explore the studio',buttonUrl:'/work/',enabled:false,startAt:'',endAt:'',priority:50});
 const edit={editor:true};
 showModal(id?'Refine your broadcast.':'Give your update a good entrance.','All campaigns support your logo, two useful links, a schedule and a considered motion direction.',`<form id="editor-form" data-editor-form><div class="offer-editor-layout"><div class="admin-form-grid">${field('Campaign title','title',{...edit,required:true,full:true,max:160})}${field('Small label','eyebrow',{...edit,full:true,max:100})}${field('Message','body',{...edit,textarea:true,full:true,max:2500})}${field('Campaign type','kind',{...edit,choices:[['offer','Offer'],['announcement','Announcement'],['ad','Advertisement']]})}${field('Where it appears','placement',{...edit,choices:[['popup','Popup + optional bottom ribbon'],['slider','Sliding ad beneath navigation'],['inline','Inside pages / designed card'],['pinned','Pinned above site navigation']]})}${field('Colour direction','theme',{...edit,choices:[['ivory','Warm ivory'],['dark','Charcoal & gold'],['gold','Soft gold']]})}${field('Motion artwork','animation',{...edit,choices:[['orbit','Dimensional orbits'],['ribbon','Sculptural ribbon'],['pulse','Expanding signals']]})}${field('Entrance animation','entrance',{...edit,choices:[['rise','Rise'],['slide','Slide'],['unfold','Unfold'],['fade','Fade']]})}${field('Entrance speed','pace',{...edit,choices:[['quick','Quick'],['standard','Standard'],['slow','Slow']]})}${mediaField('Campaign logo · optional','logo',true,'image')}${field('Logo destination · optional','logoLink',{...edit,max:2000,placeholder:'/ or https://…'})}${field('Media type','mediaType',{...edit,choices:[['none','Original animated artwork'],['image','Image'],['video','Video with playback controls']]})}${mediaField('Campaign visual','media',true,editor.mediaType==='video'?'video':'image')}${field('Primary button label','buttonLabel',{...edit,max:70})}${field('Primary destination','buttonUrl',{...edit,max:2000,placeholder:'/book/ or https://…'})}${field('Secondary link label · optional','secondaryLabel',{...edit,max:70})}${field('Secondary destination · optional','secondaryUrl',{...edit,max:2000,placeholder:'/design/ or https://…'})}${field('Popup frequency','frequency',{...edit,choices:[['refresh','Every full refresh'],['session','Once per browser session'],['day','Once per day']]})}${field('Popup delay','delay',{...edit,choices:[[1,'1 second'],[2,'2 seconds'],[3,'3 seconds'],[4,'4 seconds'],[4.7,'Within 5 seconds'],[5,'5 seconds']]})}${field('Priority','priority',{...edit,choices:[[0,'Low · 0'],[25,'Standard · 25'],[50,'Important · 50'],[75,'High · 75'],[100,'First in line · 100']]})}<div class="admin-field"><label for="offer-start">Starts · optional</label><input id="offer-start" data-edit="startAt" type="datetime-local" value="${dateInput(editor.startAt)}"></div><div class="admin-field"><label for="offer-end">Ends · optional</label><input id="offer-end" data-edit="endAt" type="datetime-local" value="${dateInput(editor.endAt)}"></div><div class="admin-field full campaign-editor-help">Dates use your device’s local time. Leave them empty for immediate schedule eligibility after publication, with no expiry. Popup frequency and delay apply to popups; placement requires a route with the campaign runtime. All popup dialogs can be closed using the keyboard.</div><label class="toggle"><input type="checkbox" data-edit="ribbon" ${editor.ribbon?'checked':''}>Keep popup in the bottom ribbon</label><label class="toggle"><input type="checkbox" data-edit="dismissible" ${editor.dismissible?'checked':''}>Allow dismissing pins / in-page cards</label><label class="toggle full"><input type="checkbox" data-edit="enabled" ${editor.enabled?'checked':''}>Enable when the site is published</label></div><aside class="offer-editor-preview"><p>Live visual preview</p><div id="offer-editor-preview">${miniCampaign(editor)}</div><div class="offer-timing-note">Uploaded media replaces the motion illustration. Your logo and links remain part of the design. This is a creative preview, not a full placement simulation. Check the supported public routes after publishing.</div></aside></div><div id="editor-error"></div></form>`,`<span class="footer-hint">Publishing includes all saved draft changes.</span><button class="admin-button secondary" data-action="close-modal">Cancel</button><button class="admin-button" type="submit" form="editor-form">Save draft</button><button class="admin-button" type="submit" form="editor-form" value="publish">Save &amp; publish site</button>`);
}

function updateMediaPreview(path,value,type){const input=$(`[data-media-input="${path}"]`);if(input)input.value=value;const el=$(`[data-media-preview="${path}"]`);if(el)el.innerHTML=value?type==='video'?`<video src="${E(value)}" controls preload="metadata"></video>`:`<img src="${E(value)}" alt="Selected media preview">`:icon(type==='video'?'film':'media');}
async function loadMedia(){if(mediaR51Loading)return;mediaR51Error='';if(preview){mediaLoaded=true;mediaItems=[];if(['media','media-studio-v2'].includes(section))render();return;}mediaR51Loading=true;try{const data=await api('/api/admin/media');if(!Array.isArray(data.items))throw Error('Invalid media inventory response.');mediaItems=data.items;mediaLoaded=true;}catch(error){mediaR51Error=error.message;mediaItems=[];mediaLoaded=true;toast(error.message);}finally{mediaR51Loading=false;if(['media','media-studio-v2'].includes(section))render();}}
async function loadHistory(){if(preview){historyLoaded=true;historyItems=[];if(section==='history')render();return;}try{const data=await api('/api/admin/history');historyItems=data.items;historyLoaded=true;if(section==='history')render();}catch(error){toast(error.message);}}
let mediaCallback=null,mediaFilter='image';
async function chooseMedia(callback,type='image'){
 mediaCallback=callback;mediaFilter=type;if(!mediaLoaded)await loadMedia();
 const items=mediaItems.filter(m=>m.mime.startsWith(type+'/'));
 showModal(type==='video'?'Choose a film.':'Choose an image.','Use an existing asset or upload something new.',`<div style="margin-bottom:20px"><button class="admin-button secondary" data-action="picker-upload">${icon('upload')}Upload ${type}</button></div>${items.length?`<div class="media-grid">${items.map(m=>mediaCard(m,true)).join('')}</div>`:empty(type==='video'?'film':'media','A blank canvas, for now.','Upload a file to begin your studio media collection.','','')}`,`<span class="footer-hint">${type==='video'?'MP4 or WebM up to 25 MB.':'PNG, JPG, WebP, GIF or AVIF up to 8 MB.'}</span><button class="admin-button secondary" data-action="close-modal">Cancel</button>`);
}
function filePrompt(accept,callback){
 const input=document.createElement('input');
 input.type='file';input.accept=accept;input.className='file-input';
 input.setAttribute('aria-label','Choose an image or video to upload');
 document.body.append(input);
 const cleanup=()=>input.remove();
 input.addEventListener('change',()=>{const file=input.files?.[0];cleanup();if(file)callback(file);},{once:true});
 // The click is handled directly from the user's action, preserving browser file-picker permission.
 input.click();
}
async function uploadFile(file,select=false){
 if(mediaR51Uploading){toast('An upload is already in progress.');return;}
 if(preview){toast('Uploads require the live signed-in owner workspace, not a preview.');return;}
 const extension=String(file.name.split('.').pop()||'').toLowerCase();
 const types={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif',avif:'image/avif',mp4:'video/mp4',webm:'video/webm'};
 const type=file.type||types[extension]||'';
 if(!Object.values(types).includes(type)){toast('Choose PNG, JPG, WebP, GIF, AVIF, MP4 or WebM.');return;}
 const isVideo=type.startsWith('video/'),limit=(isVideo?25:8)*1024*1024;
 if(!file.size||file.size>limit){toast(isVideo?'Video exceeds 25 MB. Compress the video and try again.':'Image exceeds 8 MB. Resize or compress it and try again.');return;}
 mediaR51Uploading=true;
 const progress=document.createElement('div');
 progress.className='upload-progress';
 progress.setAttribute('role','status');progress.setAttribute('aria-live','polite');
 progress.textContent='Uploading '+file.name+'…';
 (document.querySelector('.admin-modal-body')||document.querySelector('#upload-state')||document.querySelector('#admin-content')||document.querySelector('.admin-main')||document.body).prepend(progress);
 try{
  const body=new FormData();
  const upload=file.type===type?file:new File([file],file.name,{type,lastModified:file.lastModified});
  body.append('file',upload,upload.name);
  const item=await mediaR51Transfer(body,percent=>{progress.textContent=percent===100?'Transfer complete — waiting for storage confirmation…':'Uploading '+file.name+' · '+percent+'%';});
  if(!item?.id||!/^\/media\/[a-z0-9-]+$/i.test(item.url||''))throw new Error('Upload response was incomplete. Refresh Media Library before retrying, to avoid a duplicate.');
  mediaItems.unshift(item);mediaLoaded=true;mediaR51Error='';
  if(select&&mediaCallback){const callback=mediaCallback;mediaCallback=null;closeModal();callback(item.url);}
  else if(['media','media-studio-v2'].includes(section))render();
  toast('Upload saved. '+(select?'Image or video selected — save and publish your changes.':'Choose this asset on a project, campaign, or showcase.'));
 }catch(error){
  const detail=error.name==='TimeoutError'?'Upload timed out. Please check Media Library before trying again.':error.status===413?'This file exceeds the server upload limit.':error.status===503?'Media storage is temporarily unavailable. Check Studio Control → Connections.':error.status===401?'Your admin session expired. Unlock the workspace and retry.':error.message;
  const message='Upload failed: '+detail;
  progress.textContent=message;
  progress.setAttribute('role','alert');
  toast(message);
 }finally{mediaR51Uploading=false;if(progress.getAttribute('role')!=='alert')progress.remove();if(['media','media-studio-v2'].includes(section)&&!select&&progress.getAttribute('role')!=='alert')render();}
}
function applyProjectFilter(){const query=($('#project-search')?.value||'').toLowerCase(),filter=$('#project-filter')?.value||'all';$$('[data-project-row]').forEach(row=>{const p=workspace.state.projects.find(p=>p.id===row.dataset.projectRow);row.hidden=!p.name.toLowerCase().includes(query)||(filter==='featured'&&!p.featured)||(filter==='visible'&&!p.published)||(filter==='hidden'&&p.published);});}
document.addEventListener('input',event=>{
 const el=event.target;if(el.matches('[data-bind]')){let value=el.type==='checkbox'?el.checked:el.type==='number'?Number(el.value):el.hasAttribute('data-array')?el.value.split('\n').filter(Boolean):el.value;setPath(workspace.state,el.dataset.bind,value);markDirty();}
 if(el.matches('[data-edit]')){let value=el.type==='checkbox'?el.checked:el.type==='number'?Number(el.value):el.hasAttribute('data-array')?el.value.split('\n').filter(Boolean):el.type==='datetime-local'?(el.value?new Date(el.value).toISOString():''):el.value;setPath(editor,el.dataset.edit,value);editorDirty=true;if(el.dataset.edit==='mediaType')$$('[data-path="media"]').forEach(button=>button.dataset.type=value==='video'?'video':'image');if(editorKind==='offer'&&$('#offer-editor-preview'))$('#offer-editor-preview').innerHTML=miniCampaign(editor);}
 if(el.id==='project-search')applyProjectFilter();
});
document.addEventListener('change',event=>{
 const el=event.target;if(el.hasAttribute('data-project-toggle')){const p=workspace.state.projects.find(p=>p.id===el.dataset.id);p[el.dataset.projectToggle]=el.checked;markDirty();}
 if(el.hasAttribute('data-offer-toggle')){workspace.state.offers.find(o=>o.id===el.dataset.offerToggle).enabled=el.checked;markDirty();}
 if(el.id==='enquiry-filter'){enquiryFilter=el.value;enquiryPage=0;enquiryLoaded=false;render();}
 if(el.id==='project-filter')applyProjectFilter();
 if(el.hasAttribute('data-team-projects')){workspace.state.team[Number(el.dataset.teamProjects)].projects=[...el.selectedOptions].map(option=>option.value);markDirty();}
});
document.addEventListener('submit',async event=>{
 if(!event.target.matches('[data-editor-form]'))return;event.preventDefault();if(!event.target.reportValidity())return;
 const submit=event.submitter;if(submit)submit.disabled=true;
 try{
  if(editorKind==='offer'&&editor.startAt&&editor.endAt&&new Date(editor.startAt)>=new Date(editor.endAt))throw new Error('Choose an end time after the start time.');
  if(editorKind==='offer'&&window.VeloryzCampaignCenter){const warnings=window.VeloryzCampaignCenter.issues(editor);if(warnings.length)throw new Error(warnings.join(' · '));}
  if(editorKind==='offer'&&submit?.value==='publish'&&!window.confirm('Save this campaign and publish the entire current website draft? Other saved website edits will also become public.'))return;
  const collection=workspace.state[editorKind==='project'?'projects':'offers'],oldIndex=collection.findIndex(item=>item.id===editor.id),oldState=structuredClone(collection);
  if(oldIndex<0)collection.push(structuredClone(editor));else collection[oldIndex]=structuredClone(editor);markDirty();
  try{const saved=await saveDraft();if(!saved&&preview){closeModal();render();toast('Design preview updated. Sign in on the live site to save.');return;}}catch(error){workspace.state[editorKind==='project'?'projects':'offers']=oldState;throw error;}
  closeModal();render();if(submit?.value==='publish'){await publish();return;}toast(editorKind==='project'?'Project saved to draft. Publish when ready.':'Campaign saved to draft. Publish when ready.');
 }catch(error){$('#editor-error').innerHTML=`<div class="dialog-error" role="alert" style="margin-top:20px">${E(error.message)}</div>`;}finally{if(submit)submit.disabled=false;}
});
document.addEventListener('click',async event=>{
 const button=event.target.closest('[data-action],.admin-modal-backdrop');if(!button)return;
 if(button.classList.contains('admin-modal-backdrop')){if(event.target===button)closeModal();return;}
 const action=button.dataset.action,id=button.dataset.id;
 try{
  if(action==='enquiry-open'){openEnquiry(id);return;}
  if(action==='enquiry-refresh'){enquiryLoaded=false;render();return;}
  if(action==='enquiry-page'){enquiryPage=Math.max(0,enquiryPage+Number(id));enquiryLoaded=false;render();return;}
  if(action==='accept-copy-code'){
   const field=$('#vz-accepted-invite-code');
   if(field){try{await navigator.clipboard.writeText(field.value);toast('Private code copied. Do not share outside the intended recipient.');}catch{field.select();toast('Select and copy this access code securely.');}}
   return;
  }
  if(action==='accept-open-client'){
   closeModal();
   cpSelected=id;
   cpTab='overview';
   location.hash='#/client-portal';
   cpLoaded=false;
   render();
   return;
  }
  if(action==='enquiry-accept'){
   if(preview){toast('This needs the live signed-in owner workspace.');return;}
   const request=selectedEnquiry(id);
   if(!request)return;
   if(!confirm('Accept the project request for '+request.name+'?\n\nThis creates the private client workspace and prepares the one-page order PDF. NO emails will be sent now. You will send the detailed project summary and separate invitation with two individual buttons in Client Management.'))return;
   button.disabled=true;button.textContent='Accepting project & preparing order…';
   try{
    const result=await api('/api/client-portal/admin/accept',{method:'POST',body:JSON.stringify({enquiry_id:id}),signal:AbortSignal.timeout(100000)});
    closeModal();
    enquiryLoaded=false;cpLoaded=false;
    acceptanceResult(result);
   }finally{button.disabled=false;}
   return;
  }
  if(action==='enquiry-save'){if(preview){toast('Read-only design preview.');return;}const item=selectedEnquiry(id);if(!item)return;button.disabled=true;try{await api('/api/admin/enquiries/'+encodeURIComponent(id),{method:'PUT',body:JSON.stringify({status:$('#enquiry-status').value,notes:$('#enquiry-notes').value,version:item.version})});closeModal();enquiryLoaded=false;render();toast('Enquiry updated. Send your reply using your contact app.');}finally{button.disabled=false;}return;}
  if(action==='content-audit'){
   if(preview){toast('The content review requires the owner workspace.');return;}
   const report=await api('/api/admin/quality');
   const entries=report.issues.map(issue=>`<li style="margin:12px 0;font-size:13px;line-height:1.6"><strong>${E(issue.severity.toUpperCase())} · ${E(issue.area)}</strong><div>${E(issue.message)}</div></li>`).join('');
   showModal('Website content review','Source-data checks before publishing. External URLs, browser accessibility and live APIs still need separate verification.',`<p role="status">${report.ok?'No blocking data defects.':'Blocking data defects detected.'} ${report.count} review finding(s).</p><ul style="padding-left:20px;margin-top:15px">${entries}</ul>`,`<button type="button" class="admin-button" data-action="close-modal">Close</button>`,'medium');
   return;
  }
  if(action==='reload'){await loadWorkspace();return;}
  if(action==='reload-media'){mediaLoaded=false;mediaItems=[];await loadMedia();return;}
  if(action==='run-health'){await runAdminDiagnostics();return;}
  if(action==='nav-search'){window.VeloryzAdminDetail?.openSearch(showModal,navigation,E);return;}
  if(action==='menu'){if(window.VeloryzStudioOS)window.VeloryzStudioOS.mobile(!$('.sidebar').classList.contains('open'));else $('.sidebar').classList.toggle('open');return;}
  if(action==='close-menu'){if(window.VeloryzStudioOS)window.VeloryzStudioOS.mobile(false);else $('.sidebar').classList.remove('open');return;}
  if(action==='close-modal'){closeModal();return;}
  if(action==='confirm-action'||action==='confirm-publish'){const callback=confirmAction.callback;closeModal();await callback?.();if(action==='confirm-publish')await publish();return;}
  if(action==='save'){if(busy)return;busy=true;updateBusy(true);try{if(await saveDraft())toast('Draft saved. Your live website is unchanged.');}finally{busy=false;updateBusy(false);}return;}
  if(action==='publish'){if(window.VeloryzStudioOS&&!window.confirm('Publish the current website draft to all visitors? This is separate from private client and AI changes.'))return;await publish();return;}
  if(action==='new-project'||action==='edit-project'){openProject(id);return;}
  if(action==='delete-project'){confirmAction('Remove this project?','It will be removed from your draft. Publish the site to apply the change.',async()=>{workspace.state.projects=workspace.state.projects.filter(p=>p.id!==id);markDirty();render();},'Remove from draft',true);return;}
  if(action==='new-offer'||action==='edit-offer'){openOfferEditor(id,button.dataset.kind||'offer',button.dataset.placement||'popup');return;}
  if(action==='duplicate-offer'){if(workspace.state.offers.length>=30){toast('The campaign limit is 30 records.');return;}const source=workspace.state.offers.find(o=>o.id===id);if(!source)return;workspace.state.offers.push({...structuredClone(source),id:'campaign-'+newItemId(),title:source.title.slice(0,153)+' (copy)',enabled:false});markDirty();render();toast('Campaign duplicated as a paused draft.');return;}
  if(action==='preview-offer'){const offer=workspace.state.offers.find(o=>o.id===id);showModal('A considered entrance.','Campaign preview · '+offerStatus(offer),miniCampaign(offer)+`<div class="offer-timing-note">Creative preview only. It uses the shared campaign design component, not the actual popup, slider, pin or in-page position on a public route.</div>`,`<button class="admin-button secondary" data-action="close-modal">Close preview</button>`,'medium');return;}
  if(action==='delete-offer'){confirmAction('Remove this campaign?','The campaign will leave your draft. Publish to remove it from the live website.',()=>{workspace.state.offers=workspace.state.offers.filter(o=>o.id!==id);markDirty();render();},'Remove from draft',true);return;}
  if(action==='content-tab'){contentTab=id;render();return;}
  if(action==='new-service'){workspace.state.services.push({name:'New service',short:'',description:'',deliverables:'',tags:[]});markDirty();render();return;}
  if(action==='new-team'){workspace.state.team.push({name:'New team member',initials:'',role:'',description:'',slug:'new-team-'+Date.now(),specialties:[],experience:[],experienceIsSample:true,avatar:'',projects:[]});markDirty();render();return;}
  if(action==='remove-service'||action==='remove-team'){const key=action==='remove-service'?'services':'team';confirmAction('Remove this entry?','This removes the entry from your draft. Publish to apply the change.',()=>{workspace.state[key].splice(Number(id),1);markDirty();render();},'Remove from draft',true);return;}
  if(action==='choose-logo'){await chooseMedia(value=>{workspace.state.branding[id]=value;markDirty();render();},'image');return;}
  if(action==='reset-logo'){workspace.state.branding[id]='';markDirty();render();return;}
  if(action==='choose-editor-media'){const {path,context,type}=button.dataset;await chooseMedia(value=>{setPath(context==='editor'?editor:workspace.state,path,value);if(context==='editor')editorDirty=true;else markDirty();updateMediaPreview(path,value,type);if(context==='editor'&&editorKind==='offer'&&$('#offer-editor-preview'))$('#offer-editor-preview').innerHTML=miniCampaign(editor);},type);return;}
  if(action==='clear-editor-media'){const {path,context,type}=button.dataset;setPath(context==='editor'?editor:workspace.state,path,'');if(context==='editor')editorDirty=true;else markDirty();updateMediaPreview(path,'',type);if(context==='editor'&&editorKind==='offer'&&$('#offer-editor-preview'))$('#offer-editor-preview').innerHTML=miniCampaign(editor);return;}
  if(action==='pick-media'){const item=mediaItems.find(m=>m.id===id),callback=mediaCallback;closeModal();callback?.(item.url);return;}
  if(action==='upload'||action==='picker-upload'){filePrompt(action==='picker-upload'?mediaFilter==='image'?'image/png,image/jpeg,image/webp,image/gif,image/avif':'video/mp4,video/webm':'image/png,image/jpeg,image/webp,image/gif,image/avif,video/mp4,video/webm',file=>uploadFile(file,action==='picker-upload'));return;}
  if(action==='copy-media'){const item=mediaItems.find(m=>m.id===id);try{await navigator.clipboard.writeText(location.origin+item.url);toast('Media link copied.');}catch{showModal('Your media link.','Copy this link to reuse the file.',`<input style="width:100%;padding:12px;border:1px solid #dce5d1" readonly value="${E(location.origin+item.url)}">`,'','small');}return;}
  if(action==='archive-media'){toast('Archiving is disabled because existing website links may stop working.');return;}
  if(action==='restore'){confirmAction('Return to this chapter?','This version will replace your draft. The current live site stays in place until you publish.',async()=>{const data=await api('/api/admin/restore',{method:'POST',body:JSON.stringify({id,draftVersion:workspace.draftVersion})});workspace={...data,dirty:false};safeRender();toast('Version restored to draft. Preview, then publish when ready.');},'Restore to draft');return;}
  if(action==='discard'){confirmAction('Discard your draft changes?','Your draft will return to the current published version.',async()=>{const data=await api('/api/admin/discard',{method:'POST',body:JSON.stringify({draftVersion:workspace.draftVersion})});workspace={...data,dirty:false};safeRender();toast('Draft reset to the published version.');},'Discard draft');return;}
  if(action==='export'){const blob=new Blob([JSON.stringify({format:'veloryz-studio-v1',state:workspace.state},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='veloryz-studio-content.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
  if(action==='import'){filePrompt('application/json,.json',async file=>{try{const data=JSON.parse(await file.text());if(data.format!=='veloryz-studio-v1'||!data.state)throw new Error('Choose a VELORYZ Studio content backup.');confirmAction('Bring this content into the studio?','The imported document will replace your draft. It will not change the published website until you publish.',async()=>{const before=workspace.state;workspace.state=data.state;try{if(await saveDraft()){render();toast('Content imported to draft.');}}catch(error){workspace.state=before;toast(error.message);}},'Import to draft');}catch(error){toast(error.message);}});return;}
 }catch(error){toast(error.message);}
});
document.addEventListener('keydown',event=>{
 const modal=$('.admin-modal');
 if(workspace&&!modal&&((event.key.toLowerCase()==='k'&&(event.ctrlKey||event.metaKey))||(event.key==='/'&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.target.closest('input,textarea,select,[contenteditable="true"]')))){event.preventDefault();window.VeloryzAdminDetail?.openSearch(showModal,navigation,E);return;}if(event.key==='Escape'){if(modal)closeModal();else if($('.sidebar')?.classList.contains('open')&&window.VeloryzStudioOS)window.VeloryzStudioOS.mobile(false);else $('.sidebar')?.classList.remove('open');}
 if(event.key==='Tab'&&modal){const items=$$('a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),video[controls]',modal).filter(el=>el.offsetParent!==null);const first=items[0],last=items.at(-1);if(event.shiftKey&&(document.activeElement===first||document.activeElement===modal)){event.preventDefault();last?.focus();}else if(!event.shiftKey&&(document.activeElement===last||document.activeElement===modal)){event.preventDefault();first?.focus();}}
 if((event.ctrlKey||event.metaKey)&&event.key==='s'){event.preventDefault();if(workspace&&!busy&&(!window.VeloryzStudioOS||window.VeloryzStudioOS.mode(section,typeof aiHubTab==='undefined'?'assistants':aiHubTab)==='draft'))saveDraft().then(saved=>saved&&toast('Draft saved.')).catch(error=>toast(error.message));}
});
window.addEventListener('hashchange',()=>{safeRender();window.scrollTo({top:0,behavior:'instant'});});
window.addEventListener('beforeunload',event=>{if(workspace?.dirty){event.preventDefault();event.returnValue='';}});
if(window.ADMIN_UNLOCK_PREVIEW)passwordUnlock();else loadWorkspace();

function mailboxContentEditor(){return `<section class="form-card"><div class="form-card-header"><div><h2>A little note, a lot of personality.</h2><p>This message appears as an animated letter beside the tiny mailbox at the bottom of every public page.</p></div></div><div class="admin-form-grid"><label class="toggle" style="grid-column:1/-1"><input type="checkbox" data-bind="site.mailboxEnabled" ${workspace.state.site.mailboxEnabled!==false?'checked':''}>Show the founder’s mailbox</label>${field('Letter title','site.mailboxTitle',{full:true,max:160})}${field('Your note','site.mailboxMessage',{textarea:true,full:true,max:5000,help:'Line breaks are preserved. Keep it personal; this is a little note from your desk.'})}</div></section>`;}

function newItemId(){return crypto.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12);}

async function loadEnquiries(){
 const sequence=++enquirySequence;enquiryLoading=true;enquiryError='';
 try{
  let data;
  if(preview){const day=new Date(Date.now()+86400000).toISOString().slice(0,10);data={total:1,items:[{id:'00000000-0000-4000-8000-000000000001',reference:'VZ-PREVIEW',name:'Preview Visitor',email:'visitor@example.com',phone:'',service:'Websites & development',budget:'Let’s discuss',preferred_date:day,preferred_time:'11:00 AM – 12:00 PM',company:'Example studio',message:'A sample enquiry to preview the inbox design. No real request or message was sent.',status:'new',notes:'',version:0,created_at:new Date().toISOString(),updated_at:new Date().toISOString()}]};}
  else data=await api('/api/admin/enquiries?status='+encodeURIComponent(enquiryFilter)+'&page='+enquiryPage);
  if(sequence!==enquirySequence)return;enquiryItems=data.items;enquiryTotal=data.total;enquiryLoaded=true;
 }catch(error){if(sequence!==enquirySequence)return;enquiryError=error.message;enquiryLoaded=true;}
 finally{if(sequence===enquirySequence){enquiryLoading=false;if(section==='enquiries')render();}}
}
function requestNeedsFollowup(item){
 if(item.status!=='new')return false;
 const started=Date.parse(item.created_at||'');
 return Number.isFinite(started)&&Date.now()-started>=12*3600000;
}
function enquiriesPage(){if(window.VeloryzCRM)return window.VeloryzCRM.enquiries({items:enquiryItems,total:enquiryTotal,page:enquiryPage,filter:enquiryFilter,loaded:enquiryLoaded,error:enquiryError,loading:enquiryLoading});return `${heading('Studio operations','Project console','Review design requests, project briefs, customer details and payment discussions.')}<section class="admin-panel"><div class="panel-header"><div><h2>Customer requests</h2><p>Confidential requests, accessible only in the authorized studio workspace. New requests older than 12 hours are marked for follow-up.</p></div><button class="admin-button secondary" data-action="enquiry-refresh">Refresh ↻</button></div><div class="enquiry-toolbar"><label for="enquiry-filter">Show requests</label><select id="enquiry-filter">${['all','new','contacted','confirmed','closed'].map(status=>`<option ${status===enquiryFilter?'selected':''} value="${status}">${status==='all'?'All requests':status[0].toUpperCase()+status.slice(1)}</option>`).join('')}</select><span>${enquiryTotal} request${enquiryTotal===1?'':'s'}</span></div>${enquiryError?`<p class="enquiry-empty" role="alert">${E(enquiryError)} Use Refresh to retry.</p>`:!enquiryLoaded?'<p class="enquiry-empty" role="status">Loading your conversations…</p>':!enquiryItems.length?'<p class="enquiry-empty">A little quiet, for now. New consultation requests will appear here.</p>':`<div class="enquiry-list">${enquiryItems.map(item=>`<button class="enquiry-row" data-action="enquiry-open" data-id="${E(item.id)}"><span class="enquiry-avatar">${E(item.name.slice(0,1))}</span><span class="enquiry-person"><strong>${E(item.name)}</strong><small>${E(item.service)}</small></span><span class="enquiry-schedule">${E(item.preferred_date||item.reference)}<small>${E(item.preferred_time?item.preferred_time+' · IST':item.email)}</small></span><span class="pill ${item.status==='closed'?'gray':''}">${requestNeedsFollowup(item)?'Follow up · 12h+':E(item.status)}</span><span class="enquiry-arrow">↗</span></button>`).join('')}</div>`}<div class="enquiry-pagination"><button class="admin-button secondary" data-action="enquiry-page" data-id="-1" ${enquiryPage===0?'disabled':''}>← Previous</button><span>Page ${enquiryPage+1}</span><button class="admin-button secondary" data-action="enquiry-page" data-id="1" ${(enquiryPage+1)*25>=enquiryTotal?'disabled':''}>Next →</button></div></section>`;}
function parseCreatorV3(message){
 if(!/^PROJECT CREATOR V[345](?:\n|$)/.test(String(message||'')))return null;
 const fields=Object.create(null);
 for(const line of String(message).split('\n').slice(1,35)){
  const at=line.indexOf(': ');if(at<1)continue;
  const key=line.slice(0,at).trim(),value=line.slice(at+2).trim();
  if(key&&value)fields[key]=value;
 }
 return fields;
}
function creatorBriefPanel(message){
 const data=parseCreatorV3(message);if(!data)return '';
 const keys=[['Project','PROJECT'],['Template','STARTER'],['Visual style','DESIGN DIRECTION'],['Pages / screens','PAGES / SCREENS'],['Features','SELECTED CAPABILITIES'],['Materials','MATERIALS READY'],['Budget preference','PREFERRED BUDGET'],['Indicative range','PRELIMINARY RANGE'],['Timeline','LAUNCH WINDOW'],['Priority','MAIN PRIORITY']];
 return '<section class="creator-request-panel"><div class="creator-request-heading"><span>✳ &nbsp; PROJECT CREATOR</span><h3>The project, clearly defined.</h3><p>This is a planning brief from the client—not an approved quotation or confirmed project.</p></div>'+
  '<div class="creator-request-fields">'+keys.filter(([key])=>data[key]).map(([key,label])=>'<div><span>'+E(label)+'</span><strong>'+E(data[key])+'</strong></div>').join('')+'</div>'+
  (data.Goal?'<div class="creator-request-goal"><span>WHAT THE CLIENT WANTS TO ACHIEVE</span><p>'+E(data.Goal)+'</p></div>':'')+
  (data['External inspiration']?'<p class="creator-request-extra">External reference: '+E(data['External inspiration'])+'</p>':'')+
  '<p class="creator-request-small">See the original enquiry below for feature-specific requirements, notes and any additional details.</p></section>';
}

function acceptanceResult(result){
 const project=result.project||{},pid=String(result.id||project.id||'');
 const statuses=[
  {label:'Project accepted & workspace created',text:'The original enquiry is safely linked to one private client workspace.',done:true},
  {label:'Industrial one-page project PDF',text:'The order summary is ready to download. The complete original brief is retained with the client project.',done:true},
  {label:'Send detailed order-summary email',text:'Open Client Management and click Send Project Summary to attach and deliver the PDF.',done:false},
  {label:'Issue private client invitation',text:'Separately click Send Client Invitation to generate and email the single-use access code.',done:false}
 ];
 const html='<section class="vz-accepted"><div class="vz-accepted-heading"><span>VELORYZ / ORDER ACCEPTANCE</span>'+
  '<h2>'+E(project.title||'Client project')+'</h2><p>'+E(project.client_name||'')+' · '+E(project.client_email||'')+'</p></div>'+
  '<div class="vz-accept-ref"><strong>'+E(project.request_reference||result.reference||'VELORYZ PROJECT')+'</strong><small>Official project reference</small></div>'+
  '<div class="vz-accept-timeline">'+statuses.map((x,i)=>'<div class="vz-accept-step"><span class="vz-accept-step-dot '+(x.done?'is-ok':'is-review')+'">'+(i+1)+'</span>'+
   '<div><strong>'+E(x.label)+'</strong><p>'+E(x.text)+'</p></div><small>'+(x.done?'Ready':'Owner action needed')+'</small></div>').join('')+'</div>'+
  '<p class="vz-accept-existing">No email or private access code is generated by accepting alone. Each email is sent only when the owner explicitly clicks its individual button in Client Management.</p></section>';
 const pdf='/api/client-portal/admin/projects/'+encodeURIComponent(pid)+'/summary';
 showModal(result.already_accepted?'Project already accepted':'Project accepted · ready for email handoff',
  'The client workspace and order summary are ready. The client has not been emailed or invited by this action.',
  html,'<a href="'+E(pdf)+'" class="admin-button secondary" target="_blank" rel="noopener">Preview one-page order PDF ↓</a>'+
  '<button type="button" class="admin-button" data-action="accept-open-client" data-id="'+E(pid)+'">Open Client Management →</button>'+
  '<button type="button" class="admin-button secondary" data-action="close-modal">Close</button>','medium');
}

function selectedEnquiry(id){const active=enquiryModalRecord;return !preview&&active?.owner===workspace&&active.item.id===id&&document.querySelector('.admin-modal [data-action="enquiry-save"]')?.dataset.id===id?active.item:null;}
function openEnquiry(id,provided=null){
 const item=provided?.id===id&&Number.isInteger(provided.version)?provided:enquiryItems.find(x=>x.id===id);if(!item)return;
 enquiryModalRecord={owner:workspace,item};
 const subject=(item.status==='confirmed'?'Consultation confirmation':'Your studio enquiry')+' · '+item.reference;
 const message=`Hi ${item.name},\n\nThank you for your enquiry (${item.reference}).\nPreferred consultation: ${item.preferred_date}, ${item.preferred_time} IST.\n\n${item.status==='confirmed'?'Your consultation time is confirmed.':'Let’s discuss the next step for your project.'}\n\nVELORYZ Studio`;
 const email='mailto:'+encodeURIComponent(item.email)+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(message);
 const phone=String(item.phone||'').replace(/\D/g,'');
 showModal(E(item.name),E(item.reference)+' · Received '+E(friendlyDate(item.created_at)),`<div class="enquiry-detail-grid"><div><span>Email</span><a href="mailto:${E(item.email)}">${E(item.email)}</a></div><div><span>Phone / WhatsApp</span><strong>${E(item.phone||'Not provided')}</strong></div><div><span>Service</span><strong>${E(item.service)}</strong></div><div><span>Budget</span><strong>${E(item.budget||'Let’s discuss')}</strong></div><div><span>Preferred consultation · IST</span><strong>${E(item.preferred_date||'To be arranged')}<br>${E(item.preferred_time)}</strong></div><div><span>Company / website</span><strong>${E(item.company||'Not provided')}</strong></div></div>${creatorBriefPanel(item.message)}<div class="enquiry-message"><span>THE FULL PROJECT SPECIFICATION</span><p>${E(item.message).replace(/\n/g,'<br>')}</p></div><section data-request-history><h3>Request activity</h3><p>Loading activity…</p></section><div class="enquiry-edit"><label for="enquiry-status">Request status</label><select id="enquiry-status">${['new','contacted','confirmed','closed'].map(status=>`<option ${status===item.status?'selected':''} value="${status}">${status}</option>`).join('')}</select><label for="enquiry-notes">Private studio notes</label><textarea id="enquiry-notes" maxlength="3000" rows="4">${E(item.notes)}</textarea><p>Confirming reserves the preferred time and prevents a second confirmation for that slot. Send your reply separately using the contact drafts below.</p></div><div class="enquiry-reply"><a class="admin-button secondary" href="${E(email)}">Prepare email reply ↗</a>${phone?`<a class="admin-button secondary" href="https://wa.me/${phone}?text=${encodeURIComponent(message)}" target="_blank" rel="noopener">Prepare WhatsApp reply ↗</a>`:''}</div>`,`<span class="footer-hint">Changes apply to this inbox immediately.</span><button class="admin-button vz-accept-trigger" data-action="enquiry-accept" data-id="${E(id)}">✓ Accept &amp; onboard client</button><button class="admin-button secondary" data-cpm="from-enquiry" data-id="${E(id)}">Create manually ↗</button><button class="admin-button secondary" data-action="enquiry-save" data-id="${E(id)}">Save notes ${icon('check')}</button>`);
 const history=document.querySelector('[data-request-history]');
 if(preview){if(history)history.innerHTML='<h3>Request activity</h3><p>Available only in the signed-in owner workspace.</p>';return;}
 api('/api/admin/enquiries/'+encodeURIComponent(id)+'/activity').then(({events})=>{
  if(!history.isConnected)return;
  history.innerHTML='<h3>Request activity</h3>'+events.map(e=>'<p><strong>'+E(e.status)+'</strong> · '+E(new Date(e.recorded_at).toLocaleString('en-IN'))+'<br>'+E(e.notes||'Request received')+'</p>').join('');
 }).catch(()=>{if(history?.isConnected&&history.querySelector('p'))history.querySelector('p').textContent='Activity could not be loaded.';});
}

document.addEventListener('click',event=>{const b=event.target.closest('[data-broadcast-filter]');if(b){campaignFilter=b.dataset.broadcastFilter;render();}});
