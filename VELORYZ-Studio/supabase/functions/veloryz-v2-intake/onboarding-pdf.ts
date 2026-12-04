import 'npm:regenerator-runtime@0.14.1/runtime.js';
import {PDFDocument,StandardFonts,rgb,PDFString} from 'npm:pdf-lib@1.17.1';
import fontkit from 'npm:@pdf-lib/fontkit@1.1.1';
import {fontBase64} from './font-data.mjs';
import {projectDocumentInput} from './project-document-input.mjs';
import {renderMilestonePdf} from './milestone-pdf.mjs';
export async function onboardingPdf(project:any){return (await renderMilestonePdf(projectDocumentInput(project),{PDFDocument,StandardFonts,rgb,PDFString,fontkit,fontBase64})).bytes;}
