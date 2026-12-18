/* Eventually — la película avanza con el scroll.
   Sin dependencias. Tres reglas que no conviene tocar:
   - los fotogramas se guardan como <img>, no como ImageBitmap (memoria en móviles);
   - el scroll solo avisa: todo se lee y se dibuja dentro de requestAnimationFrame;
   - el fotograma mostrado persigue al objetivo con suavidad (lerp). */

(() => {
  'use strict';

  const root = document.documentElement;
  const stage = document.querySelector('[data-stage]');
  const canvas = document.querySelector('[data-canvas]');
  const loader = document.querySelector('[data-loader]');
  const loaderBar = document.querySelector('[data-loader-bar]');
  const draft = document.querySelector('[data-draft]');
  const sections = Array.from(document.querySelectorAll('[data-range]'));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const themeMeta = document.querySelector('meta[name="theme-color"]');

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ---------- sin película: página normal ---------- */

  function staticPage() {
    root.dataset.motion = 'reduced';
    loader?.remove();
    sections.forEach((el) => {
      el.style.setProperty('--p', 0.5);
      el.style.setProperty('--in', 1);
    });
  }

  /* ---------- «Llevas 3 minutos aquí. Ya llegas tarde.» ---------- */

  function startLate() {
    const el = document.querySelector('[data-late]');
    if (!el) return;
    const t0 = Date.now();
    const update = () => {
      const m = Math.floor((Date.now() - t0) / 60000);
      el.textContent = m < 1
        ? 'Acabas de llegar. Tarde, seguro.'
        : `Llevas ${m} ${m === 1 ? 'minuto' : 'minutos'} aquí. Ya llegas tarde.`;
    };
    update();
    setInterval(update, 10000);
  }

  /* ---------- la nota se escribe renglón a renglón al llegar a ella ---------- */

  function setupNote() {
    const note = document.querySelector('[data-note]');
    if (!note || reduced || !('IntersectionObserver' in window)) return;
    note.querySelectorAll('.write__line').forEach((line, i) => line.style.setProperty('--i', i));
    note.classList.add('will-write');
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      note.classList.add('is-written');
      io.disconnect();
    }, { threshold: 0.35 });
    io.observe(note);
  }

  /* ---------- copia sin conexión ---------- */

  const canWorkOffline = 'serviceWorker' in navigator;
  if (canWorkOffline) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  startLate();

  setupNote();

  if (reduced) {
    staticPage();
    return;
  }

  fetch('frames/manifest.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then(run)
    .catch(() => staticPage());

  /* ---------- la película ---------- */

  function run(manifest) {
    if (manifest.placeholder && draft) draft.hidden = false;

    const tiers = manifest.tiers.slice().sort((a, b) => b.minViewportWidth - a.minViewportWidth);
    const pickTier = () => tiers.find((t) => window.innerWidth >= t.minViewportWidth) || tiers[tiers.length - 1];
    let tier = pickTier();

    const frameCount = manifest.frameCount;
    const timeline = manifest.timeline || [[0, 0], [1, frameCount - 1]];
    const pad = (n) => String(n).padStart(4, '0');
    const version = manifest.version || 0;       // cambia al rehacer la película
    const frameUrl = (i) => `${tier.path}/${tier.pattern.replace('%04d', pad(i + 1))}?v=${version}`;

    let frames = new Array(frameCount).fill(null);
    let loadedCount = 0;
    let generation = 0;       // cambia si se recarga otro tamaño a mitad de carga
    let target = 0;
    let current = 0;
    let lastDrawn = -1;
    let running = false;
    let smooth = -1;          // progreso suavizado: imagen y textos van con el mismo
    let lastT = 0;
    const sticky = stage.querySelector('.stage__sticky') || canvas;
    const hand = document.querySelector('.turn__hand');
    const sectionData = sections.map((el) => {
      const [a, b] = el.dataset.range.split(',').map(Number);
      return { el, a, b, p: '', inside: null };
    });

    const ctx = canvas.getContext('2d', { alpha: false });
    let cw = 0;
    let ch = 0;

    function sizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2); // a 3x cuesta 9 veces más y no se nota
      const rect = canvas.getBoundingClientRect();
      // En el móvil la barra de direcciones se esconde al empezar a deslizar y eso
      // avisa de «cambio de tamaño». Si el lienzo mide lo mismo, no se rehace (daba un tirón).
      if (Math.round(rect.width * dpr) === canvas.width && Math.round(rect.height * dpr) === canvas.height) return;
      cw = rect.width;
      ch = rect.height;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lastDrawn = -1;
    }

    function nearestLoaded(index) {
      if (frames[index]) return index;
      for (let d = 1; d < frameCount; d++) {
        if (index - d >= 0 && frames[index - d]) return index - d;
        if (index + d < frameCount && frames[index + d]) return index + d;
      }
      return -1;
    }

    function draw(index) {
      const i = nearestLoaded(index);
      if (i < 0 || i === lastDrawn) return;
      const img = frames[i];
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const scale = Math.max(cw / iw, ch / ih);          // object-fit: cover, a mano
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
      lastDrawn = i;
    }

    /* El papel de la página toma el color del papel de la película, para que
       no se note dónde acaba una y empieza el otro. */
    function matchPaper(img) {
      try {
        const c = document.createElement('canvas');
        c.width = 24;
        c.height = 24;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(img, 0, 0, 24, 24);
        const px = x.getImageData(0, 0, 24, 24).data;
        let r = 0, g = 0, b = 0, n = 0;
        for (let y = 2; y < 22; y++) {
          for (const col of [0, 1, 22, 23]) {     // bordes izquierdo y derecho
            const k = (y * 24 + col) * 4;
            r += px[k]; g += px[k + 1]; b += px[k + 2]; n++;
          }
        }
        r = Math.round(r / n); g = Math.round(g / n); b = Math.round(b / n);
        const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        if (luma > 205) {                          // solo si de verdad es papel claro
          const color = `rgb(${r} ${g} ${b})`;
          root.style.setProperty('--paper-film', color);
          themeMeta?.setAttribute('content', color);
        }
      } catch (_) { /* si no se puede leer, se queda el color por defecto */ }
    }

    /* ---------- del scroll al fotograma ---------- */

    // Las medidas de la historia se toman una vez (y al cambiar de tamaño),
    // no en cada fotograma.
    let stageTop = 0;
    let stageTotal = 1;
    function measure() {
      stageTop = stage.getBoundingClientRect().top + window.scrollY;
      stageTotal = stage.offsetHeight - sticky.offsetHeight;
    }

    function progress() {
      return stageTotal <= 0 ? 0 : clamp((window.scrollY - stageTop) / stageTotal, 0, 1);
    }

    // La película no avanza a ritmo fijo: cada pieza llega en un tramo corto de
    // scroll y luego la imagen se queda quieta mientras se lee el texto.
    function frameAt(p) {
      for (let i = 1; i < timeline.length; i++) {
        if (p <= timeline[i][0]) {
          const [p0, f0] = timeline[i - 1];
          const [p1, f1] = timeline[i];
          let t = (p - p0) / Math.max(p1 - p0, 1e-6);
          t = t * t * (3 - 2 * t);                 // llega y se posa con suavidad
          return f0 + (f1 - f0) * t;
        }
      }
      return timeline[timeline.length - 1][1];
    }

    // Solo se toca lo que ha cambiado: escribir en todas las secciones y en la
    // raíz de la página en cada fotograma obligaba a recalcular la página entera.
    function applySections(p) {
      for (const d of sectionData) {
        const local = clamp((p - d.a) / Math.max(d.b - d.a, 0.0001), 0, 1).toFixed(4);
        const inside = p >= d.a && p <= d.b;
        if (local !== d.p) {
          d.p = local;
          d.el.style.setProperty('--p', local);
        }
        if (inside !== d.inside) {
          d.inside = inside;
          d.el.style.setProperty('--in', inside ? 1 : 0);
          d.el.dataset.active = String(inside);
          d.el.style.pointerEvents = inside ? 'auto' : 'none'; // el texto invisible no debe comerse los toques
          // ni quedarse con el foco del teclado (el enlace de la portada, cuando ya no se ve)
          d.el.querySelectorAll('a, button').forEach((x) => { x.tabIndex = inside ? 0 : -1; });
        }
      }
      if (hand) hand.style.transform = `rotate(${(p * 360).toFixed(2)}deg)`;
    }

    // El dedo marca a dónde ir; imagen y textos llegan ahí con suavidad y a la vez.
    // El suavizado va por tiempo, no por fotograma: igual en pantallas de 60 y de 120 Hz.
    function tick(now) {
      const p = progress();
      const dt = lastT ? Math.min(now - lastT, 64) : 16.7;
      lastT = now;
      if (smooth < 0) smooth = p;
      smooth += (p - smooth) * (1 - Math.pow(1 - 0.16, dt / 16.7));
      if (Math.abs(p - smooth) < 0.00005) smooth = p;
      target = frameAt(smooth);
      current = target;
      draw(Math.round(current));
      applySections(smooth);
      if (smooth !== p) {
        requestAnimationFrame(tick);
      } else {
        running = false;
        lastT = 0;
      }
    }

    function schedule() {
      if (!running) {
        running = true;
        requestAnimationFrame(tick);
      }
    }

    /* ---------- carga ---------- */

    function loadFrame(index, gen) {
      return new Promise((resolve) => {
        if (frames[index]) return resolve();
        const img = new Image();
        img.decoding = 'async';
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          if (gen !== generation) return resolve();
          frames[index] = img;
          loadedCount++;
          loaderBar?.style.setProperty('--loaded', (loadedCount / frameCount).toFixed(3));
          resolve();
        };
        // Con la imagen descargada basta. Se intenta decodificar antes de dibujarla
        // (evita un tirón), pero sin esperar: el navegador puede aplazar ese paso.
        img.onload = () => {
          Promise.race([
            img.decode().catch(() => {}),
            new Promise((r) => setTimeout(r, 500)),
          ]).then(done);
        };
        img.onerror = () => resolve();
        img.src = frameUrl(index);
      });
    }

    async function runQueue(indices, concurrency, gen) {
      let cursor = 0;
      const workers = new Array(Math.min(concurrency, indices.length)).fill(0).map(async () => {
        while (cursor < indices.length && gen === generation) {
          const i = indices[cursor++];
          await loadFrame(i, gen);
          if (i === Math.round(current)) {
            lastDrawn = -1;
            schedule();
          }
        }
      });
      await Promise.all(workers);
    }

    async function boot() {
      const gen = ++generation;
      lastDrawn = -1;
      sizeCanvas();

      measure();
      await loadFrame(0, gen);                     // una imagen cuanto antes
      if (gen !== generation) return;
      if (!frames[0]) {
        // Sin película (sin conexión y sin copia): página normal con la foto fija.
        generation++;
        staticPage();
        return;
      }
      matchPaper(frames[0]);
      draw(0);

      // Antes de enseñar la película se cargan los fotogramas del primer movimiento
      // entero (antes eran menos y, al deslizar pronto, saltaba de uno a otro).
      const firstMove = timeline.find(([, f]) => f > 0);
      const head = Math.min(frameCount, Math.max(6, Math.round(frameCount * 0.12), (firstMove ? firstMove[1] : 0) + 4));
      await runQueue(Array.from({ length: head }, (_, i) => i), 6, gen);
      if (gen !== generation) return;

      root.dataset.sequence = 'ready';
      loader?.classList.add('is-done');
      setTimeout(() => loader?.remove(), 700);
      schedule();

      const rest = [];
      for (let i = head; i < frameCount; i++) rest.push(i);
      await runQueue(rest, 6, gen);
      if (gen !== generation || !canWorkOffline) return;
      // Con toda la película cargada, se le pasa al service worker para que la guarde.
      const urls = frames.map((_, i) => new URL(frameUrl(i), location.href).href);
      navigator.serviceWorker.ready
        .then((reg) => reg.active?.postMessage({ type: 'frames', version, urls }))
        .catch(() => {});
    }

    /* ---------- eventos ---------- */

    window.addEventListener('scroll', schedule, { passive: true });

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const next = pickTier();
        if (next !== tier) {                       // solo al cruzar de tamaño, no en cada píxel
          tier = next;
          frames = new Array(frameCount).fill(null);
          loadedCount = 0;
          boot();
          return;
        }
        sizeCanvas();
        measure();
        schedule();
      }, 200);
    });

    boot();
  }
})();
