import {studioEnvironment} from './supabase-backend.mjs';
import {submitEnquiry} from './enquiries.mjs';
import {readBlueprint} from './blueprint-contract.mjs';
import {sendLegacyReceipt} from './legacy-receipt.ts';
import {mailIsConfigured} from './gmail-lifecycle.ts';
// JWT verification stays enabled at the gateway. Browser uses the existing PUBLIC anon key.
// No private reads, owner actions, client sessions or permissive credentialed CORS.
const origins=new Set(['https://veloryzhere-prog.github.io','https://veloryz.online']);
Deno.serve(async(req:Request)=>{
 const origin=req.headers.get('origin');
 const cors={'Access-Control-Allow-Origin':origin&&origins.has(origin)?origin:'https://veloryz.online','Vary':'Origin','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Max-Age':'600','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
 const json=(x:unknown,status=200)=>Response.json(x,{status,headers:cors});
 if(origin&&!origins.has(origin))return json({error:'This origin is not permitted.'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(req.method==='GET')return json({version:1,mode:'v1-enquiry',workspaceOrigin:'https://veloryz.online',receiptConfigured:mailIsConfigured(),access:'Studio reviews the request before issuing client access.'});
 if(req.method!=='POST')return json({error:'Method not allowed.'},405);
 // Origin is a browser isolation check, not authentication or bot proof; retain V1's rate limits.
 if(!origin)return json({error:'A studio website origin is required.'},403);
 try{
  const data=await readBlueprint(req);
  const env=studioEnvironment({STUDIO_DATABASE:'supabase',SUPABASE_URL:Deno.env.get('SUPABASE_URL'),SUPABASE_SERVICE_ROLE_KEY:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')});
  const headers=new Headers({'Content-Type':'application/json'});
  // Untrusted forwarding headers are not used as identity. Same V1 user-agent fallback applies.
  headers.set('user-agent',req.headers.get('user-agent')||'studio-v2-visitor');
  const request=new Request('https://veloryz.online/api/enquiries',{method:'POST',headers,body:JSON.stringify(data)});
  const result=await submitEnquiry(request,env,{catalogue:[],services:[]},{detailedBlueprint:true});
  const body=await result.json();
  if(result.ok&&body.ok===true){
   EdgeRuntime.waitUntil(sendLegacyReceipt(body.reference).catch(()=>{}));
   return json({...body,mode:'v1-enquiry',receipt:mailIsConfigured()?'queued':'not-configured',workspace:'pending-studio-review',clientWorkspaceUrl:'https://veloryz.online/client/'},result.status);
  }
  return json(body,result.status);
 }catch(error){const e=error as {status?:number;message?:string};const status=[400,409,413,415,429].includes(e.status||0)?e.status!:503;return json({error:status<500?e.message:'The studio could not confirm submission. Retry with the same reference; your draft is safe.'},status)}
});
