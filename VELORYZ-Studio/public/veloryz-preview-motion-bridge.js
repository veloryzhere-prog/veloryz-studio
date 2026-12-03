/* Non-sensitive commands for the isolated, local design demo. */
(() => {
 'use strict';
 const match = location.pathname.match(/^\/design-source-previews\/([a-z0-9-]+)(?:\/index\.html|\/)?$/);
 if (!match || window.parent === window) return;
 const id = match[1];
 const tell = (type, data) => parent.postMessage({type,id,...data}, '*');
 let queued = false;

 function report() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
   queued = false;
   const root = document.scrollingElement;
   const max = Math.max(0, (root?.scrollHeight || 0) - innerHeight);
   tell('veloryz:preview-progress',{percent:max ? Math.round(Math.max(0,Math.min(1,scrollY / max))*100) : 0});
  });
 }

 function ready() {
  if (!document.body || document.readyState === 'loading') return;
  const sheets = [...document.querySelectorAll('link[rel~="stylesheet"]')];
  const local = sheets.filter(link => new URL(link.href).hostname === location.hostname);
  const styled = local.length ? local.every(link => link.sheet) :
   Boolean(document.querySelector('style') || sheets.some(link => link.sheet));
  if (!styled) return;
  // This demo's original overlay sometimes waits indefinitely for third-party icon scripts.
  if (id === 'os-grocery-and-delivery-grilli-restaurant') {
   document.querySelector('[data-preaload]')?.classList.add('loaded');
   document.body.classList.add('loaded');
  }
  const degraded = [...document.images].some(image => image.complete && !image.naturalWidth &&
   image.getBoundingClientRect().width > 0 && image.getBoundingClientRect().top < innerHeight);
  tell('veloryz:preview-ready',{ok:true,degraded});
  report();
 }

 const cursor = document.createElement('style');
 cursor.textContent = 'html,body,body *{cursor:revert!important} [data-veloryz-demo] :focus-visible{outline:2px solid #4562f4;outline-offset:3px}';
 document.head.append(cursor);
 document.documentElement.dataset.veloryzDemo = '';
 window.addEventListener('scroll', report, {passive:true});
 window.addEventListener('resize', report, {passive:true});
 document.addEventListener('DOMContentLoaded', ready, {once:true});
 window.addEventListener('load', ready, {once:true});
 window.addEventListener('message', event => {
  if (event.source !== window.parent || event.origin !== location.origin) return;
  const msg = event.data;
  if (msg?.type !== 'veloryz:preview-command' || msg.id !== id) return;
  if (msg.command === 'report') ready();
  if (msg.command === 'top') {
   window.scrollTo({top:0,left:0,behavior:'instant'});
   for (const element of document.querySelectorAll('[data-scroll-container]')) element.scrollTo({top:0,behavior:'instant'});
   report();
  }
 });
 ready();
})();
