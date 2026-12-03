(() => {
  const frameCount = 1000;
  const lastFrame = frameCount - 1;
  const frameWidth = 640;
  const frameHeight = 360;
  const columns = 5;
  const cells = 25;
  const lastSheet = frameCount / cells - 1;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const clock = window.VeloryzMotionClock;
  const motion = window.StudioMotion;
  const pageRoot = document.body.dataset.root || './';
  const canAnimate = () => !connection?.saveData && !window.StudioMotion?.onboardingActive &&
    (window.StudioMotion?.level ? window.StudioMotion.level === 'full' :
      !reduced.matches && !['reduced', 'paused'].includes(document.documentElement.dataset.motion));
  const clamp = (value, max = 1) => Math.max(0, Math.min(max, value));

  function watchMotion(sync) {
    reduced.addEventListener('change', sync);
    motion?.addEventListener('change', sync);
    connection?.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    document.addEventListener('studio:motion-intro-complete', sync);
    document.addEventListener('studio:route', sync);
  }

  function mountFilm(video) {
    if (video.dataset.scarfMounted) return;
    video.dataset.scarfMounted = 'true';
    let visible = false;
    function sync() {
      if (!visible || document.hidden || !canAnimate()) {
        video.pause();
        return;
      }
      if (!video.hasAttribute('src')) video.src = video.dataset.scarfFilm;
      video.play().catch(() => {});
    }
    video.addEventListener('playing', () => { video.parentElement.dataset.scarfPlaying = 'true'; });
    video.addEventListener('error', () => { delete video.parentElement.dataset.scarfPlaying; });
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, {rootMargin: '100px'}).observe(video.parentElement);
    watchMotion(sync);
  }

  function mountScroll(track) {
    if (track.dataset.scarfMounted) return;
    const stage = track.querySelector('.scarf-sticky');
    const fabric = track.querySelector('.scarf-fabric');
    const slider = track.querySelector('input[type="range"]');
    const counter = track.querySelector('.scarf-position');
    const play = track.querySelector('[data-scarf-play]');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', {alpha: false});
    if (!context) return;
    canvas.width = frameWidth;
    canvas.height = frameHeight;
    canvas.className = 'scarf-sequence-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    fabric.append(canvas);
    track.dataset.scarfMounted = 'true';

    const root = new URL(track.dataset.scarfScroll || pageRoot + 'assets/scarf1000/', document.baseURI);
    const key = Symbol('scarf-scroll');
    const cache = new Map();
    const pending = new Set();
    const failed = new Map();
    let preview, wantsPreview = false;
    let wantedSheet = 0;
    let near = false, visible = false, playing = false, manual = false;
    let frame = 0, target = 0, progress = 0, direction = 1;
    let time = 0, raf = 0, drawn = '', reported = -1;
    const cacheLimit = 3;

    function load(file) {
      const image = new Image();
      image.src = new URL(file, root);
      return image.decode().then(() => image);
    }

    function loadSheet(index) {
      if (index < 0 || index > lastSheet || cache.has(index) || pending.has(index) ||
          pending.size >= 2 || (failed.get(index) || 0) >= 2) return;
      pending.add(index);
      load('sheet-' + index + '.webp').then(image => {
        cache.set(index, image);
        if (cache.size > cacheLimit) {
          const farthest = [...cache.keys()].reduce((a, b) =>
            Math.abs(a - wantedSheet) >= Math.abs(b - wantedSheet) ? a : b);
          cache.delete(farthest);
        }
      }).catch(() => failed.set(index, (failed.get(index) || 0) + 1)).finally(() => {
        pending.delete(index);
        schedule();
      });
    }

    function paint(index, allowPrefetch) {
      wantedSheet = Math.floor(index / cells);
      loadSheet(wantedSheet);
      if (allowPrefetch) {
        const cell = index % cells;
        const adjacent = cell < 5 ? -1 : cell > 19 ? 1 : direction;
        loadSheet(wantedSheet + adjacent);
      }
      const exact = cache.get(wantedSheet);
      const image = exact || preview;
      if (!image) return;
      const cell = exact ? index % cells : Math.round(index / lastFrame * (cells - 1));
      const id = exact ? 'frame-' + index : 'preview-' + cell;
      if (id === drawn) return;
      const width = exact ? frameWidth : frameWidth / 2;
      const height = exact ? frameHeight : frameHeight / 2;
      context.drawImage(image, cell % columns * width, Math.floor(cell / columns) * height,
        width, height, 0, 0, frameWidth, frameHeight);
      drawn = id;
      fabric.dataset.renderedFrame = String(exact ? index : Math.round(cell * lastFrame / (cells - 1)));
      fabric.classList.add('sequence-ready');
    }

    function report(index) {
      if (index === reported) return;
      reported = index;
      slider.value = String(index);
      slider.setAttribute('aria-valuetext', 'Frame ' + (index + 1) + ' of ' + frameCount);
      if (counter) counter.textContent = (index + 1) + ' / ' + frameCount;
    }

    function setPlaying(next) {
      playing = next;
      if (play) {
        play.textContent = playing ? 'Pause' : 'Play';
        play.setAttribute('aria-label', playing ? 'Pause scarf playback' : 'Play scarf sequence');
      }
    }

    function scrollProgress() {
      const rect = track.getBoundingClientRect();
      const start = parseFloat(getComputedStyle(stage).top) || 0;
      return clamp((start - rect.top) / Math.max(1, track.clientHeight - stage.offsetHeight));
    }

    function render(now) {
      raf = 0;
      if (document.hidden) return;
      const active = track.hasAttribute('data-scroll-active');
      if (!visible && !manual) {
        if (near && active) {
          const seed = Math.round(scrollProgress() * lastFrame);
          loadSheet(Math.floor(seed / cells));
        }
        return;
      }
      const elapsed = time ? Math.min(50, now - time) : 0;
      time = now;
      if (active) {
        const next = scrollProgress();
        if (Math.abs(next - progress) > .0003) {
          direction = next > progress ? 1 : -1;
          progress = next;
          manual = false;
          if (playing) setPlaying(false);
          target = progress * lastFrame;
        }
      }
      if (playing && active) {
        target = clamp(target + elapsed * .12 * direction, lastFrame);
        if (target === lastFrame || target === 0) direction = target === lastFrame ? -1 : 1;
      }
      if (manual || !active || playing || Math.abs(target - frame) <= .5) frame = target;
      else frame += (target - frame) * (1 - Math.exp(-elapsed / 65));

      const index = Math.round(frame);
      paint(index, active && visible);
      report(index);
      if (active && visible && (playing || frame !== target)) schedule();
      else time = 0;
    }

    function schedule() {
      if ((!near && !manual) || document.hidden || raf) return;
      if (clock) raf = clock.request(key, render);
      else raf = requestAnimationFrame(render);
    }

    function sync() {
      const active = canAnimate();
      const wasActive = track.hasAttribute('data-scroll-active');
      track.toggleAttribute('data-scroll-active', active);
      if (play) play.hidden = !active;
      if (!active) {
        setPlaying(false);
        time = 0;
        if (!manual) {
          target = frame = 0;
          if (wasActive) progress = -1;
        }
      }
      if (document.hidden) {
        if (clock) clock.cancel(key);
        else cancelAnimationFrame(raf);
        raf = 0;
        time = 0;
      }
      schedule();
    }

    function seek(index) {
      setPlaying(false);
      manual = true;
      target = frame = clamp(index, lastFrame);
      schedule();
    }

    slider.addEventListener('input', () => seek(Number(slider.value)));
    play?.addEventListener('click', () => {
      manual = false;
      setPlaying(!playing);
      if (target === 0 || target === lastFrame) direction = target === 0 ? 1 : -1;
      schedule();
    });

    let gesture;
    fabric.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.pointerType === 'touch') return;
      gesture = {x: event.clientX, pointer: event.pointerId, frame};
      fabric.setPointerCapture(event.pointerId);
    });
    fabric.addEventListener('pointermove', event => {
      if (!gesture || gesture.pointer !== event.pointerId) return;
      const delta = event.clientX - gesture.x;
      if (Math.abs(delta) > 8) seek(gesture.frame + delta / fabric.clientWidth * lastFrame);
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      fabric.addEventListener(event, () => { gesture = null; });
    }

    new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      if (near && canAnimate() && !wantsPreview) {
        wantsPreview = true;
        load('preview.webp').then(image => { preview = image; schedule(); }).catch(() => {});
      }
      sync();
    }, {rootMargin: '75% 0px'}).observe(track);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) time = 0;
      schedule();
    }).observe(stage);

    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule, {passive: true});
    clock?.subscribeScroll(schedule);
    watchMotion(sync);
    sync();
  }

  document.querySelectorAll('[data-scarf-scroll]').forEach(mountScroll);
  document.querySelectorAll('video[data-scarf-film]').forEach(mountFilm);
})();
