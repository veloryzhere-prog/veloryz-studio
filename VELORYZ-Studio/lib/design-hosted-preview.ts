/** Only publisher URLs from the static catalogue reach the frame. */
export function hostedPreviewUrl(value:unknown,tagged=true):string{
 try{
  const u=new URL(String(value||''));
  if(u.protocol!=='https:'||u.username||u.password||u.port||/^(?:localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2[0-9]|3[01])\.)/i.test(u.hostname)||u.hostname==='veloryz.online'||u.hostname.endsWith('.veloryz.online'))return '';
  if(tagged&&!u.searchParams.has('veloryz-studios'))u.search+=(u.search?'&':'?')+'veloryz-studios';
  return u.href;
 }catch{return ''}
}
export function allowHostedPreview(response:Response,value:unknown,wrapperUrl?:string):Response{
 const url=hostedPreviewUrl(value,false);if(!url)return response;
 const origin=new URL(url).origin;
 if(wrapperUrl&&new URL(wrapperUrl).origin===origin)return response;
 // External frame documents may retain their own origin for app storage and fetches.
 // Never authorize the Studio origin in that same frame policy. Local source mode
 // is a separate request with the default self-only CSP and opaque-origin sandbox.
 const csp=response.headers.get('Content-Security-Policy')||"object-src 'none'; base-uri 'self'";
 const directives=csp.split(';').map(x=>x.trim()).filter(Boolean).filter(x=>!/^frame-src\s/i.test(x));
 directives.push('frame-src '+origin);
 response.headers.set('Content-Security-Policy',directives.join('; '));
 return response;
}
