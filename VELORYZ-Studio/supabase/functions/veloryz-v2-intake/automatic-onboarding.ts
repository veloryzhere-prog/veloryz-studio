import {rpc,db,batch} from './portal-db.ts';
import {acceptClientProject} from './client-lifecycle.ts';
import {mailIsConfigured,sendGmailMail} from './gmail-lifecycle.ts';
import {onboardingMail} from './communications.mjs';
import {onboardingPdf} from './onboarding-pdf.ts';
export async function processOnboarding(reference=''){
 if(!mailIsConfigured())return false;
 const lease=crypto.randomUUID(),job=await rpc('veloryz_v2_onboarding_claim',{p_reference:reference,p_lease:lease});
 if(!job.claimed)return false;
 let sending=false;
 const finish=(state:string,message='',provider='')=>rpc('veloryz_v2_onboarding_finish',{p_reference:job.reference,p_lease:lease,p_state:state,p_message:message,p_provider:provider});
 try{
  const accepted=await acceptClientProject(job.request_id,new Date().toISOString(),db,batch,async()=>{});
  const project=accepted.project;
  // Reconstruct from the immutable enquiry, not a 1,700-character workspace summary.
  const request=(await db('getEnquiry',job.request_id))[0];
  if(!request||request.email!==project.client_email)throw Error('Recipient mismatch');
  project.request_id=request.id;project.submitted_budget=request.budget;project.brief_details=request.message;project.created_at=request.created_at;project.client_company=request.company;project.client_phone=request.phone;
  const bytes=await onboardingPdf(project);
  const raw=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  const code='VZ-'+raw.toUpperCase().match(/.{4}/g)!.join('-');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),b=>b.toString(16).padStart(2,'0')).join('');
  const expires=new Date(Date.now()+14*86400000).toISOString();
  const ready=await rpc('veloryz_v2_onboarding_prepare',{p_reference:job.reference,p_lease:lease,p_project:project.id,p_hash:hash,p_expires:expires});
  if(!ready)throw Error('Onboarding lease changed');
  // Persist send-start before contacting SMTP. Never retry an ambiguous SMTP outcome.
  sending=true;
  const result=await sendGmailMail({to:project.client_email,...await onboardingMail(project,code,expires),attachments:[{filename:'VELORYZ-'+job.reference+'-Project-Brief.pdf',bytes,contentType:'application/pdf'}]});
  await finish(result.status==='sent'?'sent':'uncertain',result.status==='sent'?'':'Mail acceptance unconfirmed; owner must inspect provider before resending',result.provider_message_id||'');
  await db('logEmail',crypto.randomUUID(),project.id,'onboarding',project.client_email,'veloryz.here@gmail.com','gmail-smtp-465',result.status==='sent'?'sent':'uncertain',result.provider_message_id||'',result.status==='sent'?'':'Onboarding delivery requires review',new Date().toISOString(),new Date().toISOString());
 }catch{
  try{await finish(sending?'uncertain':'pending',sending?'Send began; check provider before any resend':'Preparation failed; queued for retry');}catch{}
 }
 return true;
}
export async function drainOnboarding(){let processed=0;for(let i=0;i<3;i++){if(!await processOnboarding())break;processed++}return processed;}
