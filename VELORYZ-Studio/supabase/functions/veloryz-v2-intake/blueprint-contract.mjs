// V2 UI -> V1 enquiry contract. No client-provided prices or privilege claims.
const allowed={
 projectType:['Business website','Online store','Portfolio','Web application','Redesign','Something else'],
 businessStage:['New business','Growing business','Established business','Personal project'],
 style:['Minimal','Editorial','Bold','Immersive'],
 palette:['Studio neutral','Warm ivory','White & blue','Forest & cream','Dark & vivid','Use my brand'],
 motion:['Essential','Refined','Expressive'],
 technology:['Recommend for me','React / Next.js','WordPress / CMS','Static website','Existing platform'],
 budgetMode:['Discuss with studio','Set a preference'],timeline:['Flexible','Within 2 weeks','Within a month','Within 2–3 months','Specific date'],
 priority:['Balanced quality and speed','Quality and originality','A lean first release','Time to market'],preferredContact:['Email','WhatsApp','Phone'],
 pages:['Home','About','Services','Work / portfolio','Shop / catalogue','Product details','Pricing','Blog / resources','Contact','Booking','Account area','Dashboard'],
 features:['Content management','SEO foundations','Motion direction','Booking workflow','Product catalogue','Payment integration','Member accounts','Blog & publishing','Search & filters','Multilingual support','Email notifications','Admin dashboard','Inventory management','Analytics dashboard','API integrations','AI adviser'],
 materials:['Brand identity','Written content','Images & media','Existing website']
};
function fail(message,status=400){throw Object.assign(Error(message),{status})}
function text(value,max,key,required=false){if(value===undefined&&!required)return '';if(typeof value!=='string'||value.length>max||/[<>\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value))fail('Check '+key+' and remove HTML/control characters.');const s=value.trim();if(required&&s.length<2)fail('Complete '+key+'.');return s}
function link(value,key){const s=text(value,2000,key);if(!s)return '';let u;try{u=new URL(s)}catch{fail('Check '+key+'.')}if(!['http:','https:'].includes(u.protocol)||u.username||u.password)fail('Use a public HTTP or HTTPS '+key+'.');return s}
export function quickEnquiry(input){
 const b=input.brief;if(!b||typeof b!=='object'||Array.isArray(b)||b.consent!==true)fail('Acknowledge the enquiry privacy notice.');
 const d={};for(const [k,max]of Object.entries({name:100,email:180,projectName:200,projectType:40,reference:200,timeline:50,budget:80,goal:1000}))d[k]=text(b[k],max,k,k!=='reference');
 d.email=d.email.toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))fail('Enter a valid email.');
 if(d.goal.length<10)fail('Describe your project in at least ten characters.');
 if(!['Website','Digital product','Design or brand','Motion','Integration'].includes(d.projectType))fail('Choose a project type.');
 if(!['Within 4 weeks','1–2 months','3 months or longer','Flexible'].includes(d.timeline))fail('Choose a timeline.');
 if(!['Under ₹25,000','₹25,000–₹75,000','₹75,000–₹2,00,000','Above ₹2,00,000','To be discussed'].includes(d.budget))fail('Choose a budget preference.');
 if(d.reference&&!/^[a-z0-9-]+$/.test(d.reference))fail('Choose a valid reference.');
 const message=[['Project',d.projectName],['Project type',d.projectType],['Goal',d.goal],['Reference design ID',d.reference||'None'],['Timeline preference',d.timeline],['Budget preference',d.budget],['Contact name',d.name],['Contact email',d.email],['Enquiry acknowledgement','Yes'],['Source','VELORYZ V2 quick enquiry'],['Commercial status','Pending review. Not an agreed quote, paid booking or request for immediate access.']].map(([k,v])=>k+': '+v).join('\n');
 return {requestId:input.requestId.toLowerCase(),kind:'project',name:d.name,email:d.email,phone:'',company:'',budget:d.budget,message,consent:true,website:''};
}
export function blueprintEnquiry(input){
 if(!input||input.version!==1||input.website)fail('Invalid submission format.');
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.requestId||''))fail('Invalid submission reference.');
 if(input.mode==='quick')return quickEnquiry(input);
 const b=input.brief;if(!b||typeof b!=='object'||Array.isArray(b)||b.version!==5||b.consent!==true||b.scopeConfirmed!==true)fail('Review your scope and acknowledge the submission policies.');
 const out={};
 for(const [key,max] of Object.entries({projectName:200,goal:1000,currentSite:200,businessName:200,industry:200,audience:500,businessDescription:1000,references:2000,referenceNotes:1000,materialLink:200,technicalNotes:1000,languages:200,futureScope:1000,deadline:200,referenceId:200,name:100,email:180,phone:20,company:200,notes:1000}))out[key]=text(b[key],max,key,['projectName','goal','businessName','audience','name','email'].includes(key));
 if(out.goal.length<10||out.audience.length<5)fail('Describe the goal and audience in more detail.');
 out.email=out.email.toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.email))fail('Enter a valid contact email.');
 if(out.phone&&(!/^\+?[0-9 ()-]{8,20}$/.test(out.phone)||!/^\d{8,15}$/.test(out.phone.replace(/\D/g,''))))fail('Check the phone number.');
 for(const [key,choices]of Object.entries(allowed)){
  if(['pages','features','materials'].includes(key)){if(!Array.isArray(b[key])||b[key].length>choices.length||b[key].some(x=>!choices.includes(x))||new Set(b[key]).size!==b[key].length)fail('Check selected '+key+'.');out[key]=[...b[key]];}
  else {if(!choices.includes(b[key]))fail('Choose a valid '+key+'.');out[key]=b[key];}
 }
 if(!out.pages.length||![1,4,6,8,12].includes(b.pageCount)||out.pages.length>b.pageCount)fail('Confirm the page allowance.');out.pageCount=b.pageCount;
 if(!Number.isInteger(b.budget)||b.budget<6000||b.budget>1500000)fail('Check the budget preference.');out.budget=b.budget;
 link(out.currentSite,'current website');link(out.materialLink,'materials link');
 const refs=out.references.split(/\r?\n/).filter(x=>x.trim());if(refs.length>5)fail('Use at most five reference links.');refs.forEach(x=>link(x,'reference link'));
 if(out.timeline==='Specific date'){const day=out.deadline;if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day||day<new Date(Date.now()+330*60000).toISOString().slice(0,10))fail('Choose a valid future target date.');}
 out.answers={};if(!b.answers||typeof b.answers!=='object'||Array.isArray(b.answers)||Object.keys(b.answers).length>16)fail('Check feature answers.');
 for(const [key,value]of Object.entries(b.answers)){if(!allowed.features.includes(key))fail('Unknown feature answer.');if(out.features.includes(key))out.answers[key]=text(value,300,'feature answer');}
 const rows=[['Project',out.projectName],['Project type',out.projectType],['Goal',out.goal],['Current website',out.currentSite],['Business name',out.businessName],['Industry',out.industry],['Business stage',out.businessStage],['Audience',out.audience],['Business description',out.businessDescription],['Visual style',out.style],['Colour palette',out.palette],['Motion',out.motion],['Reference links',out.references],['Reference notes',out.referenceNotes],['Selected reference ID',out.referenceId],['Materials',out.materials.join(', ')],['Materials link',out.materialLink],['Pages / screens',out.pageCount],['Page names',out.pages.join(', ')],['Features',out.features.join(', ')],...Object.entries(out.answers).map(([k,v])=>['Feature detail — '+k,v]),['Technology preference',out.technology],['Technical notes',out.technicalNotes],['Languages',out.languages],['Future scope (outside first release)',out.futureScope],['Budget mode',out.budgetMode],['Budget preference (INR)',out.budgetMode==='Set a preference'?out.budget:'Discuss with studio'],['Timeline',out.timeline],['Target launch date',out.deadline],['Priority',out.priority],['Contact name',out.name],['Contact email',out.email],['Contact phone',out.phone],['Contact company',out.company],['Preferred contact',out.preferredContact],['Additional notes',out.notes],['Scope reviewed','Yes'],['Enquiry acknowledgement','Yes'],['Source','VELORYZ Studio Blueprint V2'],['Commercial status','Pending review. No agreed quote, invoice, payment or guaranteed delivery date.']];
 const message=rows.map(([k,v])=>k+': '+v).join('\n');if(message.length>16000)fail('The completed brief is too long.',413);
 return {requestId:input.requestId.toLowerCase(),kind:'project',name:out.name,email:out.email,phone:out.phone,company:out.company,budget:out.budgetMode==='Set a preference'?'INR '+out.budget:'Discuss with studio',message,consent:true,website:''};
}
export async function readBlueprint(req){
 if(req.headers.get('content-type')?.split(';')[0].trim()!=='application/json')fail('Send JSON.',415);
 const reader=req.body?.getReader();if(!reader)fail('Empty submission.');let n=0;const parts=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>65536){await reader.cancel();fail('Keep the submission below 64 KB.',413)}parts.push(value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(n);let at=0;for(const p of parts){bytes.set(p,at);at+=p.length}
 let parsed;try{parsed=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}catch{fail('Invalid JSON.')}
 return blueprintEnquiry(parsed);
}
