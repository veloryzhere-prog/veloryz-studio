import {boldBase64} from './document-fonts.mjs';
import {milestoneModel,money,dateLabel,needsDetails} from './milestone-model.mjs';
// Shared by the static browser download and server email attachment.
export async function renderMilestonePdf(input,deps){
 const m=input.version===1&&input.milestones?input:await milestoneModel(input);
 const {PDFDocument,StandardFonts,rgb,PDFString,fontkit,fontBase64}=deps;
 const doc=await PDFDocument.create();doc.registerFontkit(fontkit);
 const regular=await doc.embedFont(Uint8Array.from(atob(fontBase64),c=>c.charCodeAt(0)),{subset:false});
 const bold=await doc.embedFont(Uint8Array.from(atob(boldBase64),c=>c.charCodeAt(0)),{subset:false}),mono=await doc.embedFont(StandardFonts.Courier);
 const chars=new Set(regular.getCharacterSet()),clean=v=>Array.from(String(v??'').normalize('NFC'),c=>c==='\n'||c==='\r'||chars.has(c.codePointAt(0))?c:'[U+'+c.codePointAt(0).toString(16).toUpperCase()+']').join('');
 const ink=rgb(17/255,17/255,17/255),muted=rgb(.37,.37,.37),border=rgb(229/255,229/255,229/255),white=rgb(1,1,1),W=595.28,H=841.89,M=36,CW=W-2*M;let page;
 const ascii=v=>String(v??'').replace(/[^\x20-\x7e]/g,'-');
 const draw=(txt,x,top,size=9,font=regular,color=ink)=>page.drawText(font===regular?clean(txt):ascii(txt),{x,y:H-top-size,font,size,color});
 const line=(x,y,w=CW)=>page.drawLine({start:{x,y:H-y},end:{x:x+w,y:H-y},thickness:.55,color:border});
 const rect=(x,top,w,h)=>page.drawRectangle({x,y:H-top-h,width:w,height:h,color:white,borderColor:border,borderWidth:.55});
 function wrap(text,width,size,font=regular){const out=[];for(const p of clean(text).split(/\r?\n/)){let row='';for(const word of p.split(/\s+/)){if(!word)continue;const want=row?row+' '+word:word;if(font.widthOfTextAtSize(want,size)<=width){row=want;continue;}if(row){out.push(row);row='';}if(font.widthOfTextAtSize(word,size)<=width){row=word;continue;}for(const token of new Intl.Segmenter('en',{granularity:'grapheme'}).segment(word)){if(font.widthOfTextAtSize(row+token.segment,size)>width){out.push(row);row='';}row+=token.segment;}}if(row)out.push(row);}return out;}
 function para(text,x,top,width,size=9,max=4,font=regular,color=ink){let lines=wrap(text,width,size,font);if(lines.length>max){lines=lines.slice(0,max);let last=lines[max-1];while(font.widthOfTextAtSize(last+'...',size)>width&&last.length)last=last.slice(0,-1);lines[max-1]=last+'...';}lines.forEach((s,i)=>draw(s,x,top+i*size*1.45,size,font,color));return {bottom:top+lines.length*size*1.45,overflow:wrap(text,width,size,font).length>max};}
 function section(n,title,top){draw(n,M,top,8.2,mono,muted);draw(title,M+26,top-1,10.2,bold);}
 function pageHeader(continued=false){page=doc.addPage([W,H]);
 // Original official V silhouette, rendered as a monochrome document mark.
 const scale=.038;for(const path of ['M194 224H436L648 678 558 798Z','M602 224H830L663 542 572 436Z'])page.drawSvgPath(path,{x:M-194*scale,y:H-29+224*scale,scale,color:ink});
 draw('VELORYZ STUDIO',M+34,27,18,bold);draw('Independent Digital Design & Engineering Studio',M,61,7.8,regular,muted);draw('India',M,73,7.8,mono,muted);
 rect(352,27,W-M-352,58);draw('PROJECT BRIEF &',363,36,9,bold);draw('MILESTONE INVOICE',363,49,9,bold);draw(continued?'REQUIREMENTS / CONTINUED':'DRAFT / SCOPE REVIEW PENDING',363,67,6.8,mono,muted);
 draw(m.projectReference,M,97,8.2,mono);draw(continued?'SUPPLEMENT / 02':'CLIENT COPY / 01',444,97,8,mono,muted);line(M,115);
 }
 pageHeader();section('01','Identification',131);
 draw('ISSUED BY',M,153,7.8,mono,muted);draw('PREPARED FOR',305,153,7.8,mono,muted);
 draw('VELORYZ Studio',M,173,11,bold);draw('Independent Studio / India',M,191,8.8);draw('veloryz.online',M,208,8.8);draw('Projects: contact@veloryz.online',M,225,8.5);draw('Support: help@veloryz.online',M,242,8.5);
 para([m.name,m.company].filter(Boolean).join(' / '),305,173,254,9.5,2);para(m.email||'Email to be confirmed',305,201,254,7.6,2);
 draw('CLIENT  '+m.clientCode,305,227,7.3,mono);draw('ORDER   '+m.orderReference,305,240,7.1,mono);draw('ISSUED  '+dateLabel(m.issueDate)+' / VALID '+dateLabel(m.validUntil),305,253,6.9,mono);
 line(M,272);section('02','Scope & reference',286);rect(M,307,CW,128);
 const SX=M+12;draw('SERVICE',SX,318,7.5,mono,muted);para(m.type,SX+72,316,CW-96,9.4,1);
 draw('REFERENCE',SX,339,7.5,mono,muted);para(m.referenceName,SX+72,337,CW-96,9,1);
 draw('TIMELINE',SX,360,7.5,mono,muted);para(m.timeline+' / subject to scope confirmation',SX+72,358,CW-96,8.8,1);
 para(m.goal||'Project goals will be confirmed during discovery.',SX,381,CW-24,9,2);
 para('Proposed: '+m.included.join(' · '),SX,410,CW-24,7.4,2,regular,muted);
 section('03','Proposed milestone payment schedule',450);
 const tableTop=472,widths=[113,162,35,92,121.28];let x=M;
 rect(M,tableTop,CW,162);for(const [i,label] of ['MILESTONE','DELIVERABLE TRIGGER','SPLIT','AMOUNT','STATUS'].entries()){draw(label,x+8,tableTop+9,6.8,mono,muted);x+=widths[i];}
 line(M,tableTop+26);let y=tableTop+31;
 for(const r of m.milestones){x=M;para(r.name,x+8,y,widths[0]-15,8.5,2);x+=widths[0];para(r.trigger,x+8,y,widths[1]-16,8,2);x+=widths[1];draw(r.split,x+6,y,8,mono);x+=widths[2];para(money(r.amountMinor),x+7,y,widths[3]-14,7.6,2,mono);x+=widths[3];para(r.status,x+8,y,widths[4]-16,7.1,2,mono);y+=36;line(M,y-5);}
 draw('TOTAL PLANNING SCOPE',M+8,tableTop+140,7.9,bold);draw('100%',M+281,tableTop+140,8,mono);draw(money(m.totalMinor),M+318,tableTop+140,8,mono);
 para(m.totalMinor===null?'Budget preference: '+m.budgetText+'. Fee and payment dates require agreement.':'Client budget preference only. Indicative splits; no deposit is due from this draft.',M,641,CW,7.2,1,regular,muted);
 rect(M,661,CW,109);const half=CW/2;
 m.terms.forEach(([label,text],i)=>{const x=M+(i%2)*half+11,top=671+Math.floor(i/2)*48;draw(label.toUpperCase(),x,top,7.7,bold);para(text,x,top+14,half-23,7.4,3,regular,muted);});
 // Real PDF link annotations sit precisely over the two visible policy URLs.
 const policyText=m.terms[3][1],policyX=M+half+11,policyTop=733,policySize=7.4;
 const policyLinks=[['veloryz.online/trust','https://veloryz.online/trust'],['veloryzhere-prog.github.io/veloryz-studiov2/refunds/','https://veloryzhere-prog.github.io/veloryz-studiov2/refunds/index.html']];
 wrap(policyText,half-23,policySize,regular).slice(0,3).forEach((row,i)=>{for(const [visible,target] of policyLinks){const at=row.indexOf(visible);if(at<0)continue;const left=policyX+regular.widthOfTextAtSize(row.slice(0,at),policySize),right=left+regular.widthOfTextAtSize(visible,policySize),y=H-(policyTop+i*policySize*1.45)-policySize-2;const annotation=doc.context.obj({Type:'Annot',Subtype:'Link',Rect:[left,y,right,y+policySize+4],Border:[0,0,0],A:{S:'URI',URI:PDFString.of(target)}});page.node.addAnnot(doc.context.register(annotation));}});
 para(m.footer,M,780,CW,6.7,3,regular,muted);
 const needsSecond=needsDetails(m);
 if(needsSecond){pageHeader(true);draw('Your requirements, at a glance.',M,136,20,bold);para('This is a concise summary. Full submitted wording is retained in the embedded original-brief.txt and, after registration, in your private workspace.',M,170,CW,9,3,regular,muted);let y=218;
 const blocks=[...(m.goal?[['Project outcome',m.goal]]:[]),...m.details];
 for(const [index,[label,text]] of blocks.entries()){const allocation=Math.max(1,Math.min(8,Math.floor(((758-y)/(blocks.length-index)-34)/(9.2*1.45))));draw(label.toUpperCase(),M,y,8.6,bold);const r=para(text,M,y+17,CW,9.2,allocation);y=r.bottom+17;line(M,y-6);}
 draw('Commercial scope, revision allowance, price and milestones require written confirmation.',M,786,7.8,regular,muted);
 }
 const count=doc.getPageCount();if(count>2)throw Error('PDF exceeded the two-page limit.');doc.getPages().forEach((p,i)=>{page=p;draw(m.canonicalReference?'STUDIO RECORD '+m.canonicalReference:'LOCAL DRAFT / NOT REGISTERED',M,820,6.7,mono,muted);draw((i+1)+' / '+count,525,820,7,mono,muted);});
 doc.setTitle('VELORYZ / Project brief & milestone invoice / '+m.projectReference);doc.setAuthor('VELORYZ Studio');doc.setSubject('Draft project summary and proposed milestone schedule');doc.setCreationDate(new Date(m.issueDate));
 await doc.attach(new TextEncoder().encode(m.originalBrief),'original-brief.txt',{mimeType:'text/plain',description:'Complete original UTF-8 brief. No login credentials are included.'});
 return {bytes:await doc.save(),model:m,pageCount:count};
}
