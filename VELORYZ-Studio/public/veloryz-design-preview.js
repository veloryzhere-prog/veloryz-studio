/* The poster stays available while the sandboxed demo starts. */
(() => {
 'use strict';
 const data = document.getElementById('vz-design-data');
 const content = document.getElementById('vz-concept');
 const stage = document.getElementById('vz-stage');
 if (!data || !content || !stage) return;

 let design;
 try { design = JSON.parse(data.textContent); } catch { return; }
 const poster = content.querySelector('[data-vz-poster]');
 const posterImage = poster.querySelector('img');
 const caption = document.getElementById('vz-preview-caption');
 const widthOutput = document.getElementById('vz-preview-width');
 const zoom = document.querySelector('[data-vz-zoom]');
 const restart = document.querySelector('[data-vz-restart]');
 const progress = document.getElementById('vz-progress-fill');
 const overflow = document.querySelector('.vz-market-immersive-app') || stage;
 const devices = [...document.querySelectorAll('[data-vz-device]')].filter(el => el.tagName === 'BUTTON');
 const dialog = document.getElementById('vz-studio-about');
 const credits = document.getElementById('vz-made-with');
 const referenceLabel = design.previewKind === 'studio-demo' ? 'Studio demo screenshot' :
  design.previewKind === 'github-repository-cover' ? 'Repository cover' :
  design.previewKind === 'upstream-screenshot' ? 'Source screenshot' : 'Design reference';
 let frame, timer;

 function setStatus(value) {
  if (caption && caption.textContent !== value) caption.textContent = value;
 }

 function updateProgress(percent) {
  if (progress) progress.style.transform = 'scaleX(' + (percent / 100) + ')';
 }

 function syncWidth() {
  if (widthOutput) widthOutput.value = Math.round(content.clientWidth) + ' px';
 }

 function setPoster(state, message) {
  poster.hidden = false;
  stage.dataset.previewState = state;
  if (frame) frame.tabIndex = -1;
  if (zoom) zoom.hidden = !posterImage || posterImage.hidden;
  if (restart) restart.disabled = true;
  setStatus(message);
 }

 function showLive(event) {
  clearTimeout(timer);
  const focusedPoster = poster.contains(document.activeElement);
  const wasReady = stage.dataset.previewState === 'ready';
  poster.hidden = true;
  frame.tabIndex = 0;
  stage.dataset.previewState = 'ready';
  if (zoom) zoom.hidden = true;
  if (restart) restart.disabled = false;
  setStatus(event.degraded ? 'Live demo · some media may be unavailable' : 'Live demo');
  if (focusedPoster && !wasReady) content.focus({preventScroll:true});
 }

 function command(name) {
  // The sandboxed document has an opaque origin. These commands contain no user data.
  frame?.contentWindow?.postMessage({type:'veloryz:preview-command',id:design.id,command:name}, '*');
 }

 function loadSite() {
  if (!design.isRunnable || !design.localSource) return;
  clearTimeout(timer);
  if (document.activeElement === frame) content.focus({preventScroll:true});
  frame?.remove();
  const iframe = document.createElement('iframe');
  iframe.className = 'vz-market-live-iframe';
  iframe.title = design.name + ' interactive demo';
  iframe.setAttribute('sandbox', 'allow-scripts');
  iframe.referrerPolicy = 'no-referrer';
  iframe.addEventListener('load', () => {
   if (frame !== iframe) return;
   command('report');
  });
  // Workers Static Assets canonicalizes an index.html request to its directory.
  iframe.src = design.localSource.replace(/index\.html$/, '') + '?v=20261203-preview-studio-2';
  frame = iframe;
  setPoster('loading', 'Loading live demo…');
  updateProgress(0);
  content.append(iframe);
  timer = setTimeout(() => {
   if (frame === iframe && stage.dataset.previewState === 'loading') {
    setPoster('fallback', 'Live demo is taking longer · ' + referenceLabel + ' shown');
   }
  }, 7000);
 }

 window.addEventListener('message', event => {
  if (!frame || event.source !== frame.contentWindow || event.origin !== 'null') return;
  const msg = event.data;
  if (msg?.id !== design.id) return;
  if (msg.type === 'veloryz:preview-ready' && msg.ok === true) showLive(msg);
  if (msg.type === 'veloryz:preview-progress' && stage.dataset.previewState === 'ready' &&
      Number.isFinite(msg.percent) && msg.percent >= 0 && msg.percent <= 100) updateProgress(msg.percent);
 });

 function fallbackImage(image) {
  const fallback = image.dataset.fallbackSrc;
  if (fallback && !image.dataset.fallbackTried && image.src !== fallback) {
   image.dataset.fallbackTried = '1';
   image.src = fallback;
   return;
  }
  image.hidden = true;
  if (image === posterImage) {
   poster.querySelector('.vz-view-empty').hidden = false;
   if (zoom) zoom.hidden = true;
   if (!design.isRunnable) setStatus(design.demo ? 'Publisher demo available' : 'Source information');
  }
 }

 document.addEventListener('error', event => {
  if (event.target instanceof HTMLImageElement && event.target.hasAttribute('data-fallback-src')) fallbackImage(event.target);
 }, true);
 for (const image of document.querySelectorAll('img[data-fallback-src]')) {
  if (image.complete && !image.naturalWidth) fallbackImage(image);
 }

 function selectDevice(value) {
  stage.dataset.vzDevice = value;
  devices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.vzDevice === value)));
  syncWidth();
 }

 const initialDevice = new URL(location.href).searchParams.get('viewport');
 selectDevice(devices.some(button => button.dataset.vzDevice === initialDevice) ? initialDevice :
  (matchMedia('(max-width: 550px)').matches ? 'mobile' : 'desktop'));
 for (const button of devices) button.addEventListener('click', () => {
  selectDevice(button.dataset.vzDevice);
  if (design.mode === 'immersive') {
   const url = new URL(location.href);
   url.searchParams.set('viewport', button.dataset.vzDevice);
   history.replaceState(history.state, '', url);
  }
 });
 if (typeof ResizeObserver === 'function') new ResizeObserver(syncWidth).observe(content);

 for (const button of document.querySelectorAll('[data-vz-reload]')) {
  button.hidden = !design.isRunnable;
  button.addEventListener('click', loadSite);
 }
 restart?.addEventListener('click', () => command('top'));
 zoom?.addEventListener('click', () => {
  const active = poster.classList.toggle('vz-view-actual');
  zoom.setAttribute('aria-pressed', String(active));
  zoom.textContent = active ? 'Fit artwork' : 'Actual size';
  poster.scrollTo({top:0,left:0,behavior:'instant'});
 });
 const fullscreen = document.querySelector('[data-vz-fullscreen]');
 if (fullscreen) {
  fullscreen.hidden = !document.fullscreenEnabled || !overflow.requestFullscreen;
  fullscreen.addEventListener('click', async () => {
   try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await overflow.requestFullscreen();
   } catch { setStatus('This browser could not open fullscreen'); }
  });
  document.addEventListener('fullscreenchange', () => {
   fullscreen.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
   syncWidth();
  });
 }
 credits?.addEventListener('click', () => dialog?.showModal());
 dialog?.addEventListener('close', () => credits?.focus());
 if (design.isRunnable && design.mode === 'detail' && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
   if (entry.isIntersecting) { observer.disconnect(); loadSite(); }
  }, {rootMargin:'160px'});
  observer.observe(stage);
 } else if (design.isRunnable) loadSite();
 else setPoster('reference', design.demo ? referenceLabel + ' · publisher demo available' : referenceLabel);
})();
