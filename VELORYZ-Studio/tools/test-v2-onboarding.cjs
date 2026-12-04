const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
let src=fs.readFileSync(require('path').join(__dirname,'../supabase/functions/veloryz-v2-intake/automatic-onboarding.ts'),'utf8');
const deps={'./portal-db.ts':'db','./client-lifecycle.ts':'lifecycle','./gmail-lifecycle.ts':'mail','./communications.mjs':'communications','./onboarding-pdf.ts':'pdf'};
let code=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
for(const [file,key] of Object.entries(deps))code=code.replace('require("'+file+'")','global.__deps.'+key);
const runtime=require('path').join(require('os').tmpdir(),'veloryz-worker-test-'+process.pid+'.cjs');fs.writeFileSync(runtime,code);
async function scenario({outcome='sent',pdfFails=false,configured=true}={}){
 let state='pending',calls=0,codes=0,projectCalls=0,claims=0,finish=[];
 global.__deps={db:{rpc:async(name,p)=>{if(name.endsWith('_claim')){claims++;if(state!=='pending')return {claimed:false};state='processing';return {claimed:true,request_id:'req',reference:'VZ-TEST',invite_id:'invite'}}if(name.endsWith('_prepare')){assert.equal(state,'processing');assert.match(p.p_hash,/^[a-f0-9]{64}$/);codes++;state='sending';return true}if(name.endsWith('_finish')){state=p.p_state;finish.push(state);return true}},db:async(name)=>name==='getEnquiry'?[{email:'client@example.com',message:'Goal: Original full scope',created_at:'2026-12-04'}]:[],batch:async()=>[]},lifecycle:{acceptClientProject:async()=>{projectCalls++;return {project:{id:'project',client_email:'client@example.com'}}}},mail:{mailIsConfigured:()=>configured,sendGmailMail:async m=>{assert.equal(m.to,'client@example.com');assert.equal(m.attachments.length,1);calls++;return {status:outcome,provider_message_id:'provider-id'}}},communications:{onboardingMail:()=>({subject:'combined',html:'one',text:'one'})},pdf:{onboardingPdf:async()=>{if(pdfFails)throw Error('pdf failure');return new Uint8Array([1])}}};
 delete require.cache[require.resolve(runtime)];const {processOnboarding}=require(runtime);
 await Promise.all([processOnboarding(),processOnboarding()]);
 if(!configured){assert.equal(claims,0);assert.equal(calls,0);return;}
 if(pdfFails){assert.equal(calls,0);assert.equal(codes,0);assert.equal(state,'pending');return;}
 assert.equal(calls,1);assert.equal(codes,1);assert.equal(projectCalls,1);assert.equal(state,outcome==='sent'?'sent':'uncertain');await processOnboarding();assert.equal(calls,1);
}
(async()=>{await scenario();await scenario({outcome:'failed'});await scenario({pdfFails:true});await scenario({configured:false});fs.unlinkSync(runtime);console.log('PASS: single send under concurrency, sent replay, ambiguous SMTP hold, PDF failure retry, unconfigured mail stays queued');})();
