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
  let litTheme = themeMeta?.getAttribute('content') || '#ECEEF0';   // color de la barra del navegador con la luz encendida

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ---------- la hora de verdad ---------- */

  function startClock() {
    const clock = document.querySelector('[data-clock]');
    const label = document.querySelector('[data-now]');
    if (!clock || !label) return;

    const now = new Date();
    const s = now.getSeconds() + now.getMilliseconds() / 1000;
    clock.style.setProperty('--s', (s * 6).toFixed(2)); // el barrido lo sigue el CSS

    let manual = null;   // minutos del día que marcan las agujas mientras alguien las mueve con el dedo
    const texto = (h, m) => (h === 1 ? `Es la 1:${String(m).padStart(2, '0')}.` : `Son las ${h}:${String(m).padStart(2, '0')}.`);
    const update = () => {
      if (manual !== null) return;
      const d = new Date();
      const h = d.getHours();
      const m = d.getMinutes();
      clock.style.setProperty('--m', ((m + d.getSeconds() / 60) * 6).toFixed(2));
      clock.style.setProperty('--h', (((h % 12) + m / 60) * 30).toFixed(2));
      if (reduced) clock.style.setProperty('--s', d.getSeconds() * 6); // sin barrido: salta cada 5 s
      label.textContent = texto(h, m);
    };
    update();
    setInterval(update, 5000);

    /* Las agujas se mueven con el dedo, como al tirar de la corona: el texto dice la hora que marcan y el
       segundero se para, como en el reloj de verdad («es el único momento en que espera a alguien»).
       Al soltar, vuelven solas a la hora real. Deslizar en vertical sigue moviendo la página.
       (Experimento del 27-nov-2026: solo en web-experimental/, no en la web publicada.) */
    const segundero = clock.querySelector('.hand--s');
    const ahora = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; };
    const centro = () => { const r = clock.getBoundingClientRect(); return [r.left + r.width * 444.6 / 900, r.top + r.height * 582 / 1170]; };
    const angulo = (e) => { const [cx, cy] = centro(); return Math.atan2(e.clientX - cx, cy - e.clientY) * 180 / Math.PI; };
    const pinta = (t) => {
      clock.style.setProperty('--m', (t * 6).toFixed(2));
      clock.style.setProperty('--h', (t / 2).toFixed(2));
      const r = ((Math.floor(t) % 1440) + 1440) % 1440;
      label.textContent = texto(Math.floor(r / 60), r % 60);
    };
    let puntero = null, previo = 0, espera = 0, acaba = 0;
    clock.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      clearTimeout(espera); clearTimeout(acaba);
      clock.classList.remove('is-volviendo');
      if (manual === null) manual = ahora();
      puntero = e.pointerId; previo = angulo(e);
      clock.setPointerCapture(e.pointerId);
      clock.classList.add('is-mano');
      pinta(manual);
    });
    clock.addEventListener('pointermove', (e) => {
      if (e.pointerId !== puntero) return;
      const a = angulo(e);
      let d = a - previo;
      if (d > 180) d -= 360;
      if (d < -180) d += 360;
      previo = a;
      manual += d / 6;                       // una vuelta del minutero, una hora
      pinta(manual);
    });
    const suelta = (e) => {
      if (e.pointerId !== puntero) return;
      puntero = null;
      clock.classList.remove('is-mano');
      espera = setTimeout(() => {            // un momento quieta y vuelve a la hora real, por el camino corto
        let dif = (ahora() - manual) % 720;
        if (dif > 360) dif -= 720;
        if (dif < -360) dif += 720;
        if (!reduced) clock.classList.add('is-volviendo');
        pinta(manual + dif);
        acaba = setTimeout(() => {
          clock.classList.remove('is-volviendo');
          manual = null;
          update();
          const d = new Date();
          clock.style.setProperty('--s', ((d.getSeconds() + d.getMilliseconds() / 1000) * 6).toFixed(2));
          if (segundero) { segundero.style.animation = 'none'; void segundero.getBoundingClientRect(); segundero.style.animation = ''; }
        }, reduced ? 0 : 1700);
      }, 1200);
    };
    clock.addEventListener('pointerup', suelta);
    clock.addEventListener('pointercancel', suelta);
  }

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

  /* ---------- apagar la luz: solo brillan las agujas ---------- */

  function setupLights() {
    const btn = document.querySelector('[data-lights-toggle]');
    const section = document.querySelector('[data-now-section]');
    if (!btn) return;
    const set = (off) => {
      if (off) root.dataset.lights = 'off';
      else delete root.dataset.lights;
      btn.setAttribute('aria-pressed', String(off));
      btn.textContent = off ? 'Encender la luz' : 'Apagar la luz';
      themeMeta?.setAttribute('content', off ? '#090A0C' : litTheme);
    };
    btn.addEventListener('click', () => set(root.dataset.lights !== 'off'));
    // La luz vuelve sola al salir de esta parte: la película no está hecha para verse a oscuras.
    if (section) {
      window.addEventListener('scroll', () => {
        if (root.dataset.lights !== 'off') return;
        const rect = section.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) set(false);
      }, { passive: true });
    }
  }

  /* ---------- «Escúchalo»: el latido del movimiento ----------
     El NH36 late 6 veces por segundo (21.600 alternancias por hora). El sonido se hace aquí mismo, sin ficheros:
     un golpe seco de metal, «tic» y «tac» un poco distintos. Solo suena si se pulsa el botón; se calla mientras
     alguien mueve las agujas (al tirar de la corona el volante se para) y se apaga solo al salir de esta parte.
     (Experimento del 27-nov-2026: solo en web-experimental/, no en la web publicada.) */

  function setupListen() {
    const btn = document.querySelector('[data-listen]');
    const section = document.querySelector('[data-now-section]');
    const clock = document.querySelector('[data-clock]');
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!btn || !AC) { btn?.remove(); return; }
    let ctx = null, master = null, golpes = null, timer = 0, next = 0, n = 0, on = false;

    function golpe(sr, freq, peso) {             // ruido muy corto filtrado en banda: suena a tic de metal
      const len = Math.round(sr * 0.045), out = new Float32Array(len);
      const w = 2 * Math.PI * freq / sr, q = 7, al = Math.sin(w) / (2 * q), cw = Math.cos(w), a0 = 1 + al;
      const b0 = al / a0, b2 = -al / a0, a1 = -2 * cw / a0, a2 = (1 - al) / a0;
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      const w2 = 2 * Math.PI * (freq * 0.31) / sr, s2 = Math.exp(-1 / (sr * 0.006));
      let e2 = peso;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const x = (Math.random() * 2 - 1) * Math.exp(-t / 0.0022);
        const y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2;
        x2 = x1; x1 = x; y2 = y1; y1 = y;
        out[i] = y * 2.4 + Math.sin(w2 * i) * e2 * 0.05;   // y un poco de cuerpo, más grave
        e2 *= s2;
      }
      const b = ctx.createBuffer(1, len, sr); b.copyToChannel(out, 0); return b;
    }

    function programa() {                         // deja colocados los golpes de los próximos 150 ms
      const ahora = ctx.currentTime;
      if (next < ahora) next = ahora + 0.03;
      while (next < ahora + 0.15) {
        if (!clock || !clock.classList.contains('is-mano')) {
          const src = ctx.createBufferSource(), g = ctx.createGain();
          src.buffer = golpes[n % 2];
          g.gain.value = 0.85 + Math.random() * 0.3;
          src.connect(g).connect(master); src.start(next);
        }
        n++; next += 1 / 6 + (Math.random() - 0.5) * 0.002;
      }
    }

    function enciende() {
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
        golpes = [golpe(ctx.sampleRate, 4200, 1), golpe(ctx.sampleRate, 3500, 0.8)];
      }
      ctx.resume();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.5, ctx.currentTime, 0.25);
      next = 0; clearInterval(timer); timer = setInterval(programa, 50); programa();
      on = true; btn.setAttribute('aria-pressed', 'true'); btn.textContent = 'Silencio';
    }
    function apaga() {
      if (!on) return;
      on = false; btn.setAttribute('aria-pressed', 'false'); btn.textContent = 'Escúchalo';
      clearInterval(timer);
      if (ctx) {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
        setTimeout(() => { if (!on) ctx.suspend(); }, 700);
      }
    }
    btn.addEventListener('click', () => (on ? apaga() : enciende()));
    document.addEventListener('visibilitychange', () => { if (document.hidden) apaga(); });
    if (section && 'IntersectionObserver' in window) {
      new IntersectionObserver((entries) => { if (!entries.some((e) => e.isIntersecting)) apaga(); }).observe(section);
    }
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

  // Primera visita: solo se enseña la caja (lo decide el script de la cabecera de
  // index.html). La película del reloj ni se descarga.
  if (root.dataset.mode === 'caja') {
    loader?.remove();
    return;
  }

  startClock();
  setupLights();
  setupListen();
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

    const ctx = canvas.getContext('2d', { alpha: false });
    let cw = 0;
    let ch = 0;

    function sizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2); // a 3x cuesta 9 veces más y no se nota
      const rect = canvas.getBoundingClientRect();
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
          litTheme = color;
          if (root.dataset.lights !== 'off') themeMeta?.setAttribute('content', color);
        }
      } catch (_) { /* si no se puede leer, se queda el color por defecto */ }
    }

    /* ---------- del scroll al fotograma ---------- */

    function progress() {
      const rect = stage.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      return total <= 0 ? 0 : clamp(-rect.top / total, 0, 1);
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

    function applySections(p) {
      sections.forEach((el) => {
        const [a, b] = el.dataset.range.split(',').map(Number);
        const local = clamp((p - a) / Math.max(b - a, 0.0001), 0, 1);
        const inside = p >= a && p <= b;
        el.style.setProperty('--p', local.toFixed(4));
        el.style.setProperty('--in', inside ? 1 : 0);
        if (el.dataset.active !== String(inside)) {
          el.dataset.active = String(inside);
          el.style.pointerEvents = inside ? 'auto' : 'none'; // el texto invisible no debe comerse los toques
          // ni quedarse con el foco del teclado (el enlace de la portada, cuando ya no se ve)
          el.querySelectorAll('a, button').forEach((x) => { x.tabIndex = inside ? 0 : -1; });
        }
      });
    }

    function tick() {
      const p = progress();
      target = frameAt(p);
      current += (target - current) * 0.16;
      if (Math.abs(target - current) < 0.01) current = target;
      draw(Math.round(current));
      applySections(p);
      root.style.setProperty('--progress', p.toFixed(4));
      if (Math.abs(target - current) > 0.01) {
        requestAnimationFrame(tick);
      } else {
        running = false;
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
      sizeCanvas();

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

      const head = Math.max(6, Math.round(frameCount * 0.12));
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
        schedule();
      }, 200);
    });

    boot();
  }
})();
