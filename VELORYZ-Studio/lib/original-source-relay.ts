import manifest from './original-source-manifest.json' with {type:'json'};
import snapshots from './original-html-snapshots.json' with {type:'json'};
const archived=snapshots as Record<string,string>;
type Source={repo:string;revision:string;license:string;files:string[];entries:Record<string,string>};
const sources=manifest as Record<string,Source>;
const mime:Record<string,string>={html:'text/html; charset=utf-8',htm:'text/html; charset=utf-8',eot:'application/vnd.ms-fontobject',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',json:'application/json',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif',ico:'image/x-icon',avif:'image/avif',woff:'font/woff',woff2:'font/woff2',ttf:'font/ttf',otf:'font/otf',webm:'video/webm',mp4:'video/mp4',glb:'model/gltf-binary',gltf:'model/gltf+json',map:'application/json'};
const fail=(status:number,message:string)=>new Response(message,{status,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function serveOriginalSource(request:Request):Promise<Response>{
 const u=new URL(request.url);
 const m=u.pathname.match(/^\/studio-original\/([a-z0-9-]+)\/([a-z0-9-]+)\/([a-zA-Z0-9_./-]+)$/);
 if(!m)return fail(404,'Original source path not found.');
 const [,key,id,requested]=m;const src=Object.hasOwn(sources,key)?sources[key]:null;
 const file=requested.endsWith('/')?requested+'index.html':requested;
 if(!src||!Object.hasOwn(src.entries,id)||file.split('/').some(x=>!x||x==='.'||x==='..')||!src.files.includes(file))return fail(404,'Original source file not indexed.');
 const ext=file.split('.').pop()?.toLowerCase()||'';if(!mime[ext])return fail(415,'Unsupported file.');
 const entry=src.entries[id];const folder=entry.slice(0,entry.lastIndexOf('/')+1);
 if((ext==='html'||ext==='htm')&&folder&&!file.startsWith(folder))return fail(404,'Page belongs to another design.');
 try{
 const cached=(ext==='html'||ext==='htm')&&Object.hasOwn(archived,key+'/'+file)?archived[key+'/'+file]:null;
 const upstream=cached!==null?new Response(cached,{headers:{'Content-Type':'text/html; charset=utf-8'}}):await fetch('https://raw.githubusercontent.com/'+src.repo+'/'+src.revision+'/'+file,{redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!upstream.ok||!upstream.body)return fail(502,'Original publisher file unavailable.');
 const max=16*1024*1024;
 if(Number(upstream.headers.get('content-length')||0)>max)return fail(413,'Original asset too large.');
 const reader=upstream.body.getReader();const parts:Uint8Array[]=[];let size=0;
 for(;;){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>max){await reader.cancel();return fail(413,'Original asset too large.')}parts.push(part.value)}
 const data=new Uint8Array(size);let offset=0;for(const part of parts){data.set(part,offset);offset+=part.length}
 const h=new Headers({'Content-Type':mime[ext],'Cache-Control':'public,max-age=86400','X-Content-Type-Options':'nosniff','Access-Control-Allow-Origin':'*','Cross-Origin-Resource-Policy':'cross-origin','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex','X-Original-Source-Revision':src.revision});
 if(ext==='html'||ext==='htm'){
  const html=new TextDecoder().decode(data);
  if(!/<(?:!doctype\s+html|html\b)/i.test(html))return fail(415,'Publisher file is not a complete HTML document.');
  const injection='<script src="/veloryz-preview-motion-bridge.js?v=20261204-original-fix-v5" defer></script><!-- Original source: '+src.repo+' @ '+src.revision+'; license: /original-source-licenses/'+key+'.txt -->';
  const prefix='/studio-original/'+key+'/'+id+'/';
  // Resolve repository-root and template-root static paths without redirecting to Studio's home page.
  const rewritten=html.replace(/\b(src|href|poster)=(["'])\/(?!\/)([^"'#?]+)([^"']*)\2/gi,(whole,attr,quote,path,suffix)=>{const candidate=[folder+path,path].find(x=>src.files.includes(x));return candidate?attr+'='+quote+prefix+candidate+suffix+quote:whole;});
  const body=/<\/head\s*>/i.test(rewritten)?rewritten.replace(/<\/head\s*>/i,injection+'const body=/<\/head\s*>/i.test(html)?html.replace(/<\/head\s*>/i,injection+'$&'):injection+html;'):injection+rewritten;
  h.set('Content-Security-Policy',"sandbox allow-scripts allow-modals; default-src 'none'; script-src "+u.origin+" https: 'unsafe-inline' 'unsafe-eval'; style-src "+u.origin+" https: 'unsafe-inline'; img-src "+u.origin+" https: data: blob:; font-src "+u.origin+" https: data:; media-src "+u.origin+" https: blob:; connect-src "+u.origin+"/studio-original/ https://raw.githubusercontent.com; form-action 'none'; base-uri 'none'; object-src 'none'; frame-ancestors "+u.origin+"; worker-src 'none'");
  return new Response(body,{headers:h});
 }
 if(ext==='svg')h.set('Content-Security-Policy',"sandbox; default-src 'none'; style-src 'unsafe-inline'");
 return new Response(data,{headers:h});
 }catch{return fail(502,'Original publisher source could not be loaded.');}
}
