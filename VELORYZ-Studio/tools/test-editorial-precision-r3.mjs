import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('home shell does not load new editorial assets',()=>{
 assert.doesNotMatch(read('lib/claude-reference-shell.ts'),/editorial-precision-r3/);
 assert.doesNotMatch(read('lib/site-shell.ts'),/editorial-precision-r3/);
 const h=read('lib/page-handler.ts');
 assert.match(h,/known&&normal!=='\/'\?editorial\(html\):html/);
 const home=h.slice(h.indexOf("if((path==='/'"),h.indexOf('// Google Search Console'));
 assert.doesNotMatch(home,/editorial\(html\)/);
});
test('catalog keeps comparisons after result grid and labels creator',()=>{
 const s=read('public/veloryz-open-library.js');
 const start=s.indexOf('function render(){'),end=s.indexOf('function animateCards',start),render=s.slice(start,end);
 assert.ok(render.indexOf('id="vz-r47-comparison"')>render.indexOf('id="vz-source-grid"'));
 assert.match(s,/vz-r3-source-credit/);assert.match(s,/p\.author\|\|'Not recorded'/);
});
test('detail source preserves original preview and places image before price',()=>{
 const s=read('lib/design-detail-page.ts'),start=s.indexOf('export function renderDesignPreview'),end=s.indexOf('export function renderDesignFullPreview');
 const detail=s.slice(start,end);
 assert.ok(detail.indexOf('class="vz-market-hero-image"')<detail.indexOf('class="vz-market-pricebox"'));
 assert.match(detail,/previewStage\(p,false,selection\)/);
 assert.match(s,/editorial-precision-r3/);
});
test('route scope and accessibility rules exist',()=>{
 const css=read('public/editorial-precision-r3.css'),js=read('public/editorial-precision-r3.js');
 assert.match(css,/html\[data-vz-editorial\]/);assert.match(css,/prefers-reduced-motion:reduce/);
 assert.match(css,/:focus-visible/);assert.match(js,/path!=='\/'/);assert.match(js,/studio:route/);
});

test('standalone pages set scope before paint',()=>{
 for(const p of ['lib/design-detail-page.ts','lib/knowledge-v8.ts','lib/motion-hub-page.ts']) assert.match(read(p),/<html data-vz-editorial/);
 assert.match(read('public/editorial-precision-r3.css'),/#main \.ch-head/);
});
