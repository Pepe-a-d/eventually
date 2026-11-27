/* Eventually — la caja: cómo se abre. Segunda película, también movida por el scroll.
   Sigue las tres reglas de app.js (fotogramas como <img>, todo dentro de
   requestAnimationFrame, el fotograma persigue al objetivo) y no toca nada suyo:
   usa sus propios atributos (data-caja…) y sus propias variables.
   Diferencias con la película del reloj:
   - los fotogramas tienen fondo transparente, así que el papel es siempre el de la página;
   - no se cargan hasta que la sección se acerca a la pantalla. */

(() => {
  'use strict';

  const wrap = document.querySelector('[data-caja]');
  if (!wrap) return;
  const stage = wrap.querySelector('.stage');
  const canvas = wrap.querySelector('[data-caja-canvas]');
  const sections = Array.from(wrap.querySelectorAll('[data-caja-range]'));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* Sin película: los textos quedan uno debajo de otro, con una foto fija. */
  function staticBlock() {
    wrap.dataset.motion = 'reduced';
    sections.forEach((el) => {
      el.style.setProperty('--p', 0.5);
      el.style.setProperty('--in', 1);
    });
  }

  if (reduced || !stage || !canvas) {
    staticBlock();
    return;
  }

  const getJson = (url) => fetch(url, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))));

  // La versión de la película del reloj se usa en la dirección de los fotogramas para que
  // el service worker los guarde en la misma copia y no los borre al limpiar las viejas.
  Promise.all([
    getJson('frames/caja/manifest.json'),
    getJson('frames/manifest.json').then((m) => m.version || 0).catch(() => 0),
  ]).then(([manifest, mainVersion]) => run(manifest, mainVersion)).catch(staticBlock);

  function run(manifest, mainVersion) {
    const tiers = manifest.tiers.slice().sort((a, b) => b.minViewportWidth - a.minViewportWidth);
    const pickTier = () => tiers.find((t) => window.innerWidth >= t.minViewportWidth) || tiers[tiers.length - 1];
    let tier = pickTier();

    const frameCount = manifest.frameCount;
    const timeline = manifest.timeline;
    const pad = (n) => String(n).padStart(4, '0');
    const frameUrl = (i) => `${tier.path}/${tier.pattern.replace('%04d', pad(i + 1))}?v=${mainVersion}&c=${manifest.version || 0}`;

    let frames = new Array(frameCount).fill(null);
    let generation = 0;
    let started = false;
    let target = 0;
    let current = 0;
    let lastDrawn = -1;
    let running = false;

    const ctx = canvas.getContext('2d');
    let cw = 0;
    let ch = 0;

    function sizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
      const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);   // object-fit: cover
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.clearRect(0, 0, cw, ch);                                           // el fondo es transparente
      ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
      lastDrawn = i;
    }

    function progress() {
      const rect = stage.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      return total <= 0 ? 0 : clamp(-rect.top / total, 0, 1);
    }

    // Cada gesto ocurre en un tramo corto de scroll y luego la imagen espera mientras se lee.
    function frameAt(p) {
      for (let i = 1; i < timeline.length; i++) {
        if (p <= timeline[i][0]) {
          const [p0, f0] = timeline[i - 1];
          const [p1, f1] = timeline[i];
          let t = (p - p0) / Math.max(p1 - p0, 1e-6);
          t = t * t * (3 - 2 * t);
          return f0 + (f1 - f0) * t;
        }
      }
      return timeline[timeline.length - 1][1];
    }

    function applySections(p) {
      sections.forEach((el) => {
        const [a, b] = el.dataset.cajaRange.split(',').map(Number);
        const local = clamp((p - a) / Math.max(b - a, 0.0001), 0, 1);
        const inside = p >= a && p <= b;
        el.style.setProperty('--p', local.toFixed(4));
        el.style.setProperty('--in', inside ? 1 : 0);
        if (el.dataset.active !== String(inside)) {
          el.dataset.active = String(inside);
          el.style.pointerEvents = inside ? 'auto' : 'none';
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
      wrap.style.setProperty('--caja-progress', p.toFixed(4));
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

    function loadFrame(index, gen) {
      return new Promise((resolve) => {
        if (frames[index]) return resolve();
        const img = new Image();
        img.decoding = 'async';
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          if (gen === generation) frames[index] = img;
          resolve();
        };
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
          if (Math.abs(i - Math.round(current)) <= 1) {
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

      // Primero el fotograma que toca ahora (se puede llegar aquí desde un enlace, a mitad de página).
      const first = Math.round(frameAt(progress()));
      current = first;
      await loadFrame(first, gen);
      if (gen !== generation) return;
      if (!frames[first]) {
        generation++;
        staticBlock();
        return;
      }
      wrap.dataset.sequence = 'ready';
      draw(first);
      applySections(progress());

      // Después los fotogramas en los que la imagen se para, y luego el resto, de cerca a lejos.
      const stops = Array.from(new Set(timeline.map(([, f]) => f)));
      await runQueue(stops, 4, gen);
      if (gen !== generation) return;
      schedule();
      const rest = [];
      for (let i = 0; i < frameCount; i++) rest.push(i);
      rest.sort((a, b) => Math.abs(a - first) - Math.abs(b - first));
      await runQueue(rest, 5, gen);
    }

    /* La película no se descarga hasta que la sección se acerca: no compite con la del reloj. */
    function start() {
      if (started) return;
      started = true;
      window.addEventListener('scroll', schedule, { passive: true });
      let resizeTimer;
      window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          const next = pickTier();
          if (next !== tier) {
            tier = next;
            frames = new Array(frameCount).fill(null);
            boot();
            return;
          }
          sizeCanvas();
          schedule();
        }, 200);
      });
      boot();
    }

    /* Tocar la película avanza un gesto: la página baja sola hasta que el gesto termina y se para ahí,
       con su texto entero. Es para quien sigue las instrucciones con la caja en las manos.
       Deslizar sigue funcionando igual, y deslizar o tocar de nuevo corta el avance automático.
       (Experimento del 27-nov-2026: solo en web-experimental/, no en la web publicada.) */
    const paradas = [];
    for (let i = 1; i < timeline.length; i++) {
      if (timeline[i][1] !== timeline[i - 1][1]) paradas.push(timeline[i][0] > 0.95 ? 1 : timeline[i][0] + 0.005);
    }
    let avance = 0;
    const corta = () => { avance++; };
    ['wheel', 'touchstart', 'keydown'].forEach((ev) => window.addEventListener(ev, corta, { passive: true }));
    function irA(p) {
      const top = stage.getBoundingClientRect().top + window.scrollY;
      const total = stage.offsetHeight - window.innerHeight;
      const y0 = window.scrollY, d = top + p * total - y0;
      const dur = clamp(Math.abs(d) / window.innerHeight * 1300, 1400, 2600);     // un gesto, algo más de un segundo
      const t0 = performance.now(), id = ++avance;
      const paso = (now) => {
        if (id !== avance) return;
        const t = clamp((now - t0) / dur, 0, 1);
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(2 - 2 * t, 2) / 2;
        window.scrollTo({ top: y0 + d * e, behavior: 'instant' });
        if (t < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    }
    stage.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) return;
      const p = progress();
      const siguiente = paradas.find((q) => q > p + 0.01);
      if (siguiente !== undefined) irA(siguiente);
    });

    applySections(0);
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          start();
        }
      }, { rootMargin: '150% 0px 150% 0px' });
      io.observe(wrap);
    } else {
      start();
    }
  }
})();

/* Tocar la película del reloj también avanza, de texto en texto, como la de la caja: quien acaba de
   aprender a tocar en la caja lo va a intentar aquí. Deslizar sigue igual y corta el avance.
   Cada parada es el centro del tramo de su texto, donde el texto está entero.
   (Experimento del 27-nov-2026: solo en web-experimental/, no en la web publicada.) */
(() => {
  'use strict';
  const stage = document.querySelector('[data-stage]');
  if (!stage || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rangos = Array.from(stage.querySelectorAll('[data-range]')).map((el) => el.dataset.range.split(',').map(Number));
  if (!rangos.length) return;
  const paradas = rangos.slice(1).map(([a, b], i, todos) => (i === todos.length - 1 ? 1 : (a + b) / 2));
  const progress = () => {
    const r = stage.getBoundingClientRect(), total = r.height - window.innerHeight;
    return total <= 0 ? 0 : clamp(-r.top / total, 0, 1);
  };
  let avance = 0;
  ['wheel', 'touchstart', 'keydown'].forEach((ev) => window.addEventListener(ev, () => { avance++; }, { passive: true }));
  function irA(p) {
    const top = stage.getBoundingClientRect().top + window.scrollY;
    const total = stage.offsetHeight - window.innerHeight;
    const y0 = window.scrollY, d = top + p * total - y0;
    const dur = clamp(Math.abs(d) / window.innerHeight * 1300, 1400, 2600);
    const t0 = performance.now(), id = ++avance;
    const paso = (now) => {
      if (id !== avance) return;
      const t = clamp((now - t0) / dur, 0, 1);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(2 - 2 * t, 2) / 2;
      window.scrollTo({ top: y0 + d * e, behavior: 'instant' });
      if (t < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }
  stage.addEventListener('click', (e) => {
    if (e.target.closest('a, button') || document.documentElement.dataset.motion === 'reduced') return;
    const p = progress();
    const siguiente = paradas.find((q) => q > p + 0.01);
    if (siguiente !== undefined) irA(siguiente);
  });
})();

/* Mientras el tutorial de la caja está en pantalla, el teléfono no se apaga solo: quien lo sigue tiene las dos
   manos en la caja y el bloqueo automático le apagaría la pantalla a mitad de un paso (como el «modo cocina»
   de las webs de recetas). Se suelta al salir del tutorial, al cambiar de aplicación o tras 10 minutos sin
   tocar la página; vuelve al tocar o deslizar. Donde el navegador no lo permite, no pasa nada.
   (Experimento del 27-nov-2026: solo en web-experimental/, no en la web publicada.) */
(() => {
  'use strict';
  const caja = document.querySelector('[data-caja]');
  if (!caja || !('wakeLock' in navigator) || !('IntersectionObserver' in window)) return;
  const QUIETO = 10 * 60 * 1000;
  let candado = null, pidiendo = false, enPantalla = false, ultimo = Date.now();
  const quiere = () => enPantalla && document.visibilityState === 'visible' && Date.now() - ultimo < QUIETO;
  async function ajusta() {
    if (quiere()) {
      if (candado || pidiendo) return;
      pidiendo = true;
      try {
        candado = await navigator.wakeLock.request('screen');
        candado.addEventListener('release', () => { candado = null; });
      } catch (_) { candado = null; }
      pidiendo = false;
      if (!quiere()) ajusta();
    } else if (candado) {
      const c = candado; candado = null;
      try { await c.release(); } catch (_) {}
    }
  }
  new IntersectionObserver((entries) => { enPantalla = entries.some((e) => e.isIntersecting); ajusta(); }).observe(caja);
  document.addEventListener('visibilitychange', ajusta);
  ['scroll', 'touchstart', 'click', 'keydown'].forEach((ev) => window.addEventListener(ev, () => { ultimo = Date.now(); if (!candado) ajusta(); }, { passive: true }));
  setInterval(ajusta, 30 * 1000);
})();

/* El reflejo del cristal (styles.css, .watch__cristal). Con ratón, el reloj sigue al puntero; en el teléfono,
   la luz resbala al pasar el reloj por la pantalla. Mientras alguien mueve las agujas, se queda quieto.
   (Experimento del 27-nov-2026: solo en web-experimental/, no en la web publicada.) */
(() => {
  'use strict';
  const watch = document.querySelector('[data-clock]');
  if (!watch || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  let raton = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let nx = 0, ny = 0, pendiente = false;
  const pon = () => {
    pendiente = false;
    if (watch.classList.contains('is-mano')) return;
    const s = watch.style;
    s.setProperty('--ty', (nx * 9).toFixed(2) + 'deg');
    s.setProperty('--tx', (-ny * 7).toFixed(2) + 'deg');
    s.setProperty('--gx', (32 - nx * 26).toFixed(1) + '%');
    s.setProperty('--gy', (28 - ny * 24).toFixed(1) + '%');
    s.setProperty('--b', (50 - nx * 30 - ny * 30).toFixed(1) + '%');
  };
  const pide = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pon); } };
  window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      raton = true;
      const r = watch.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      nx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width * 0.9), -1, 1);
      ny = clamp((e.clientY - (r.top + r.height / 2)) / (r.height * 0.9), -1, 1);
      pide();
    }, { passive: true });
  const alDeslizar = () => {
    const r = watch.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    const v = clamp(((r.top + r.height / 2) / window.innerHeight - 0.5) * 2, -1, 1);   // -1 arriba, 1 abajo
    if (raton) { ny = v * 0.6; } else { ny = v; nx = -v * 0.35; }
    pide();
  };
  window.addEventListener('scroll', alDeslizar, { passive: true });
  alDeslizar();
})();

/* El expositor de la caja (sección .giro): 48 vistas de la caja abierta alrededor. Gira sola, una vuelta cada
   18 segundos, mientras está a la vista; con el dedo o el ratón se le da la vuelta, y al soltar sigue un poco
   por inercia y vuelve a girar sola. No se descarga hasta que se acerca.
   (Experimento del 27-nov-2026: solo en web-experimental/, no en la web publicada.) */
(() => {
  'use strict';
  const sec = document.querySelector('[data-giro]');
  if (!sec) return;
  const escena = sec.querySelector('.giro__escena'), img = sec.querySelector('.giro__img');
  const lienzo = document.createElement('canvas'); lienzo.className = 'giro__lienzo'; lienzo.setAttribute('aria-hidden', 'true');
  const ctx = lienzo.getContext('2d');
  const mide = () => { const dpr = Math.min(window.devicePixelRatio || 1, 2), w = escena.clientWidth; lienzo.width = lienzo.height = Math.round(w * dpr); mostrado = -1; };
  const quieta = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let fotos = [], n = 0, angulo = 0, vel = 0, visto = false, mano = null, previo = 0, ultimo = 0, tPrev = 0, soltada = 0, mostrado = -1, corriendo = false;
  const muestra = () => {                       // se dibuja en un lienzo: cambiar la foto de un <img> tantas veces parpadea
    if (!n) return;
    const i = ((Math.round(angulo / 360 * n) % n) + n) % n;
    const f = fotos[i];
    if (i === mostrado || !f || !f.complete || !f.naturalWidth) return;
    if (!lienzo.isConnected) { escena.appendChild(lienzo); mide(); escena.classList.add('is-lista'); }
    ctx.clearRect(0, 0, lienzo.width, lienzo.height); ctx.drawImage(f, 0, 0, lienzo.width, lienzo.height); mostrado = i;
  };
  window.addEventListener('resize', () => { if (lienzo.isConnected) { mide(); muestra(); } });
  const paso = (t) => {
    const dt = Math.min(0.05, (t - (tPrev || t)) / 1000); tPrev = t;
    if (mano === null) {
      if (Math.abs(vel) > 2) { angulo += vel * dt; vel *= Math.pow(0.04, dt); }       // inercia
      else if (!quieta && t - soltada > 1500) angulo += (360 / 18) * dt;                 // y vuelve a girar sola
    }
    muestra();
    if (visto && !document.hidden) requestAnimationFrame(paso); else { corriendo = false; tPrev = 0; }
  };
  const arranca = () => { if (!corriendo && visto && !document.hidden) { corriendo = true; requestAnimationFrame(paso); } };
  const carga = () => fetch('frames/giro/manifest.json', { cache: 'no-cache' }).then((r) => r.json()).then((m) => {
    n = m.frameCount;
    fotos = Array.from({ length: n }, (_, i) => { const im = new Image(); im.decoding = 'async'; im.src = `${m.path}/${m.pattern.replace('%03d', String(i + 1).padStart(3, '0'))}?v=${m.version}`; return im; });
  }).catch(() => {});
  if ('IntersectionObserver' in window) {
    let pedido = false;
    new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting) && !pedido) { pedido = true; carga(); } }, { rootMargin: '120% 0px' }).observe(sec);
    new IntersectionObserver((es) => { visto = es.some((e) => e.isIntersecting); arranca(); }).observe(escena);
  }
  document.addEventListener('visibilitychange', arranca);
  escena.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    mano = e.pointerId; previo = e.clientX; ultimo = performance.now(); vel = 0;
    escena.setPointerCapture(e.pointerId); escena.classList.add('is-mano');
  });
  escena.addEventListener('pointermove', (e) => {
    if (e.pointerId !== mano) return;
    const dx = e.clientX - previo, ahora = performance.now(), dt = Math.max(1, ahora - ultimo) / 1000;
    const d = -dx * 360 / Math.max(260, escena.clientWidth * 1.3);       // arrastrar el ancho del expositor, casi una vuelta
    angulo += d; vel = 0.7 * vel + 0.3 * (d / dt); previo = e.clientX; ultimo = ahora;
    muestra();
  });
  const suelta = (e) => { if (e.pointerId !== mano) return; mano = null; soltada = performance.now(); escena.classList.remove('is-mano'); if (performance.now() - ultimo > 80) vel = 0; };
  escena.addEventListener('pointerup', suelta);
  escena.addEventListener('pointercancel', suelta);
})();


/* «Fondo de pantalla»: la foto del reloj no tiene agujas (las dibuja la página), así que de fondo de la pantalla
   de bloqueo la hora del propio teléfono queda encima de la esfera y hace de agujas. La imagen se hace en el
   momento, a la medida de la pantalla de quien lo pulsa: el papel, el reloj sin agujas y «Más o menos.» con la
   letra de la esfera. En el móvil se abre el menú de compartir (ahí está «Guardar imagen»); si no, se descarga.
   Se prepara antes de pulsar, al acercarse el botón, porque el menú de compartir solo se abre justo al tocar.
   Experimento del 27-nov-2026. */
(() => {
  const boton = document.querySelector('[data-fondo]');
  if (!boton || !window.HTMLCanvasElement) return;
  const NOMBRE = 'eventually-fondo.png';
  let listo = null;          // promesa del fichero

  const medida = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    let w = Math.round(Math.min(screen.width, screen.height) * dpr);
    let h = Math.round(Math.max(screen.width, screen.height) * dpr);
    const movil = matchMedia('(pointer: coarse)').matches && h / w > 1.5;
    if (!movil) { w = 1290; h = 2796; }                      // en el ordenador, la de un móvil grande
    const k = Math.max(Math.min(1, 1290 / w, 2796 / h), 720 / w);   // ni más grande que eso, ni borrosa
    return { w: Math.round(w * k), h: Math.round(h * k) };
  };

  const carga = (src) => new Promise((ok, mal) => { const im = new Image(); im.onload = () => ok(im); im.onerror = mal; im.src = src; });

  const dibuja = async () => {
    const foto = await carga('img/reloj.webp');
    try { await document.fonts.load('100px "Reenie Beanie"'); await document.fonts.load('600 20px "Instrument Sans"'); } catch (e) { /* letra de repuesto */ }
    const { w, h } = medida();
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');

    // el papel: el mismo blanco de la pared de la foto, para que no se vea dónde acaba
    const m = document.createElement('canvas'); m.width = 8; m.height = 8;
    const mx = m.getContext('2d'); mx.drawImage(foto, 0, 0, 60, 60, 0, 0, 8, 8);
    const d = mx.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    const papel = `rgb(${Math.round(r / 64)} ${Math.round(g / 64)} ${Math.round(b / 64)})`;
    x.fillStyle = papel; x.fillRect(0, 0, w, h);

    // el reloj, en una capa aparte que se deshace por arriba y por abajo, como en la página
    const fw = w * 1.08, fh = fw * foto.height / foto.width;
    const cy = h * 0.22;                                     // el centro de la esfera, donde suele ir la hora
    const top = cy - fh * 0.497, left = (w - fw) / 2 + fw * (0.5 - 0.494);
    const capa = document.createElement('canvas'); capa.width = w; capa.height = h;
    const cx = capa.getContext('2d');
    cx.drawImage(foto, left, top, fw, fh);
    cx.globalCompositeOperation = 'destination-in';
    const y0 = Math.max(0, top), y1 = top + fh;
    const gr = cx.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.10, '#000'); gr.addColorStop(0.84, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = gr; cx.fillRect(0, 0, w, h);
    x.drawImage(capa, 0, 0);

    // «Más o menos.», con la tinta de la esfera
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.fillStyle = '#1F3FA8';
    x.font = `${Math.round(w * 0.15)}px "Reenie Beanie", "Bradley Hand", cursive`;
    x.save(); x.translate(w / 2, h * 0.71); x.rotate(-1.5 * Math.PI / 180); x.fillText('Más o menos.', 0, 0); x.restore();
    x.fillStyle = 'rgba(21, 23, 28, 0.42)';
    x.font = `600 ${Math.round(w * 0.024)}px "Instrument Sans", system-ui, sans-serif`;
    if ('letterSpacing' in x) x.letterSpacing = `${Math.round(w * 0.006)}px`;
    x.fillText('EVENTUALLY · LATE EDITION · 1 OF 1', w / 2, h * 0.75);

    const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
    if (!blob) throw new Error('sin imagen');
    return new File([blob], NOMBRE, { type: 'image/png' });
  };

  const prepara = () => { if (!listo) { listo = dibuja(); listo.catch(() => { listo = null; }); } return listo; };

  const baja = (f) => {
    const url = URL.createObjectURL(f), a = document.createElement('a');
    a.href = url; a.download = NOMBRE; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  let fichero = null;
  const usa = (f) => {
    const movil = matchMedia('(pointer: coarse)').matches;
    if (movil && navigator.canShare && navigator.canShare({ files: [f] })) {
      navigator.share({ files: [f], title: 'Eventually' }).catch((e) => { if (e && e.name !== 'AbortError') baja(f); });
    } else baja(f);
  };
  boton.addEventListener('click', () => {
    if (fichero) { usa(fichero); return; }                   // ya hecha: se comparte en el mismo toque
    boton.setAttribute('aria-busy', 'true');
    prepara().then((f) => { fichero = f; usa(f); }).catch(() => {}).finally(() => boton.removeAttribute('aria-busy'));
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const hazla = () => prepara().then((f) => { fichero = f; }).catch(() => {});
      if ('requestIdleCallback' in window) requestIdleCallback(hazla, { timeout: 2000 }); else setTimeout(hazla, 400);
    }, { rootMargin: '60% 0px' });
    io.observe(boton);
  }
})();
