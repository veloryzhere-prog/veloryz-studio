import {PDFDocument,StandardFonts,rgb} from 'npm:pdf-lib@1.17.1';
import fontkit from 'npm:@pdf-lib/fontkit@1.1.1';
import {fontBase64} from './font-data.mjs';
import {briefRows,themes} from './communications.mjs';
// Paginate every supplied requirement visibly; never force a long brief into one page.
export async function onboardingPdf(project:any,theme='editorial'){
 const doc=await PDFDocument.create();doc.registerFontkit(fontkit);
 const regular=await doc.embedFont(Uint8Array.from(atob(fontBase64),c=>c.charCodeAt(0)),{subset:false}),bold=regular;
 const supported=new Set(regular.getCharacterSet());
 const t=themes[theme]||themes.editorial,c=(h:string)=>rgb(parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255);
 const clean=(v:any)=>Array.from(String(v??'').normalize('NFC'),x=>x==='\n'||x==='\r'||supported.has(x.codePointAt(0)!)?x:'[U+'+x.codePointAt(0)!.toString(16).toUpperCase()+']').join('');
 const W=595.28,H=841.89,M=44,ink=c(t.ink),accent=c(t.accent);let page:any,y=0;
 function next(){page=doc.addPage([W,H]);page.drawRectangle({x:0,y:H-90,width:W,height:90,color:c(t.paper)});page.drawRectangle({x:0,y:H-5,width:W,height:5,color:accent});page.drawText('VELORYZ / PROJECT DOSSIER',{x:M,y:H-43,size:14,font:bold,color:ink});page.drawText(clean(project.request_reference)+' / SUBMITTED BRIEF v1',{x:M,y:H-64,size:8,font:regular,color:ink});y=H-120;}
 function text(value:any,size=10,weight=false){const ft=weight?bold:regular;for(const para of clean(value).split(/\r?\n/)){let line='';const output:string[]=[];for(const word of para.split(/\s+/)){
 const want=line?line+' '+word:word;if(ft.widthOfTextAtSize(want,size)<=W-M*2){line=want;continue;}if(line){output.push(line);line='';}
 if(ft.widthOfTextAtSize(word,size)<=W-M*2){line=word;continue;}
 for(const part of new Intl.Segmenter('en',{granularity:'grapheme'}).segment(word)){const ch=part.segment;if(ft.widthOfTextAtSize(line+ch,size)>W-M*2){output.push(line);line='';}line+=ch;}
 }output.push(line);for(const x of output){if(y<65)next();page.drawText(x,{x:M,y,size,font:ft,color:ink});y-=size*1.55;}}y-=7;}

 function heading(v:string){if(y<115)next();y-=9;text(v.toUpperCase(),10,true);page.drawLine({start:{x:M,y:y+7},end:{x:W-M,y:y+7},thickness:.5,color:accent});y-=5;}
 next();text(project.title,22,true);text('Registered · scope review pending',11,true);
 heading('01 / Registration & client');
 text('Reference: '+project.request_reference+'\nSubmitted: '+new Date(project.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'long',timeStyle:'short'})+' IST\nClient: '+project.client_name+'\nEmail: '+project.client_email+(project.client_company?'\nCompany: '+project.client_company:'')+(project.client_phone?'\nPhone: '+project.client_phone:''));
 heading('02 / Your submitted requirements');
 for(const row of briefRows(project.brief_details||project.summary)){text(row,10);}
 heading('03 / Next steps & confirmation');
 text('Review this record and send corrections through your private workspace. The studio will confirm scope, deliverables, responsibilities, milestones and quote before production. Any budget or launch dates above are client preferences, not accepted commitments. Details not supplied remain to be confirmed.');
 text('This document is a project brief receipt. It is not a tax invoice, payment request or signed agreement. No payment is due from registration.');
 text('Workspace: https://veloryz.online/client/\nSupport: help@veloryz.online\nStudio contact: contact@veloryz.online');
 const pages=doc.getPages();pages.forEach((p,i)=>{p.drawLine({start:{x:M,y:43},end:{x:W-M,y:43},thickness:.4,color:accent});p.drawText('PRIVATE CLIENT COPY / '+clean(project.request_reference),{x:M,y:28,size:7,font:regular,color:ink});p.drawText((i+1)+' / '+pages.length,{x:510,y:28,size:8,font:bold,color:ink});});
 doc.setTitle('VELORYZ / Project brief / '+project.request_reference);doc.setAuthor('VELORYZ Studio');doc.setSubject('Submitted project scope, preferences and next steps');
 await doc.attach(new TextEncoder().encode(project.brief_details||project.summary||''),'Complete-original-brief.txt',{mimeType:'text/plain',description:'Exact original UTF-8 brief, including all original-language text'});
 return doc.save();
}
