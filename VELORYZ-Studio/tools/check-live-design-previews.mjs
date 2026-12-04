import assert from 'node:assert/strict';
const origin=(process.env.VELORYZ_LIVE_URL||'https://veloryz.online').replace(/\/$/,'');
const expected=process.env.VELORYZ_EXPECTED_COMMIT||process.env.GITHUB_SHA;
const fetchPage=async(path)=>{const u=new URL(path,origin);u.searchParams.set('vz_original_probe',String(Date.now()));const r=await fetch(u,{cache:'no-store',redirect:'follow',signal:AbortSignal.timeout(15000)});return {status:r.status,commit:r.headers.get('x-veloryz-commit'),csp:r.headers.get('content-security-policy')||'',body:await r.text()};};
const a='os-template-libraries-start-bootstrap-agency',b='os-template-libraries-start-bootstrap-freelancer',c='os-commerce-and-b2b-nextfaster-ecommerce';
const path=id=>'/design/'+id+'/preview/?veloryz-studios';
const tries=20;
let error;
for(let i=0;i<tries;i++){
 try{
  const [pa,pb,pc,sa,sb,missing]=await Promise.all([fetchPage(path(a)),fetchPage(path(b)),fetchPage(path(c)),fetchPage('/design-source-previews/'+a+'/index.html'),fetchPage('/design-source-previews/'+b+'/index.html'),fetchPage('/design-source-previews/nonexistent-preview/index.html')]);
  for(const p of [pa,pb,pc]){assert.equal(p.status,200);if(expected)assert.equal(p.commit,expected,'Production revision');}
  assert(pa.body.includes('/design-source-previews/'+a+'/index.html'));assert(pb.body.includes('/design-source-previews/'+b+'/index.html'));
  assert(pa.body.includes('data-vz-initial'));assert(pb.body.includes('data-vz-initial'));assert(pc.body.includes('data-vz-initial'));
  assert(pc.body.includes('https://next-faster.vercel.app/?veloryz-studios'));assert(pc.csp.includes('frame-src https://next-faster.vercel.app'));
  assert.equal(sa.status,200);assert.equal(sb.status,200);assert.match(sa.body,/<title[^>]*>Agency - Start Bootstrap Theme/i);assert.match(sb.body,/<title[^>]*>Freelancer - Start Bootstrap Theme/i);
  assert.notEqual(sa.body,sb.body);assert.equal(missing.status,404);console.log('PASS: current production revision, two distinct original HTML sources, hosted preview iframe and exact CSP, and no generic homepage fallback. External frame visibility requires browser QA.');process.exit(0);
 }catch(e){error=e;console.log('Original preview probe '+(i+1)+'/'+tries+': '+e.message);if(i+1<tries)await new Promise(resolve=>setTimeout(resolve,10000));}
}
throw error;
