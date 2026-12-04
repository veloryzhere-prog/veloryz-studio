/** Only publisher URLs from the static catalogue reach the frame. */
export function hostedPreviewUrl(value:unknown):string{
 try{
  const u=new URL(String(value||''));
  if(u.protocol!=='https:'||u.username||u.password||u.port||/^(?:localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2[0-9]|3[01])\.)/i.test(u.hostname)||u.hostname==='veloryz.online'||u.hostname.endsWith('.veloryz.online'))return '';
  if(!u.searchParams.has('veloryz-studios'))u.search+=(u.search?'&':'?')+'veloryz-studios';
  return u.href;
 }catch{return ''}
}
export function allowHostedPreview(response:Response,value:unknown):Response{
 const url=hostedPreviewUrl(value);if(!url)return response;
 const origin=new URL(url).origin;
 const csp=response.headers.get('Content-Security-Policy');
 if(csp){
  const directives=csp.split(';').map(x=>x.trim()).filter(Boolean);
  const index=directives.findIndex(x=>/^frame-src\s/i.test(x));
  if(index<0)directives.push("frame-src 'self' "+origin);
  else directives[index]+=' '+origin;
  response.headers.set('Content-Security-Policy',directives.join('; '));
 }
 return response;
}
