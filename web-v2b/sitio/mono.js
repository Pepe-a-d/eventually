/* Eventually · web-v2b «Monografía». Sin librerías. Un bucle (requestAnimationFrame) lee de una vez dónde está cada
   capítulo y luego solo escribe transform, opacity o dibuja en un lienzo. */
(() => {
  'use strict';
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tactil = matchMedia('(pointer: coarse)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const tramo = (p, a, b) => clamp((p - a) / (b - a));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const rects = new Map();
  const caja = (el) => rects.get(el) || el.getBoundingClientRect();
  const progreso = (sec) => { const r = caja(sec); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
  const visible = (sec, margen = 1) => { const r = caja(sec); return r.bottom > -innerHeight * (margen - 1) && r.top < innerHeight * margen; };
  const tareas = [];
  let pedido = false;
  const pide = () => { if (!pedido) { pedido = true; requestAnimationFrame(bucle); } };
  function bucle() {
    pedido = false;
    rects.clear(); for (const s of $$('main > *')) rects.set(s, s.getBoundingClientRect());
    for (const t of tareas) t();
  }
  addEventListener('scroll', pide, { passive: true });
  addEventListener('resize', () => { for (const t of tareas) t.medir && t.medir(); pide(); });

  /* ============================================================ el obturador: se quita cuando ha terminado */
  const obt = $('.obturador');
  if (quieto) obt.remove();
  else $('.obturador__hoja--b').addEventListener('animationend', (e) => { if (e.animationName === 'abre-b') obt.remove(); });

  /* ============================================================ el índice */
  const indice = $('.indice'), enlaces = $$('.indice a'), caps = $$('main [data-cap]');
  tareas.push(() => {
    let n = 0;
    for (const c of caps) if (caja(c).top <= innerHeight * 0.5) n = Number(c.dataset.cap);
    enlaces.forEach((a, i) => { a.classList.toggle('is-on', i + 1 === n); a.classList.toggle('is-hecho', i + 1 < n); });
    indice.classList.toggle('is-visible', n > 0);
  });

  /* ============================================================ las dos películas (los fotogramas de la web publicada) */
  function pelicula({ sec, lienzo, manifiesto, rangos, alInicio }) {
    const textos = $$('.txt', sec), ctx = lienzo.getContext('2d');
    let man = null, fotos = [], tier = null, ultimo = -1, dibujado = -1, W = 0, H = 0, dpr = 1, listo = false;
    const nombre = (i) => `${tier.path}/${tier.pattern.replace('%04d', String(i + 1).padStart(4, '0'))}?v=${man.version}`;
    const medir = () => {
      dpr = Math.min(devicePixelRatio || 1, 2); W = lienzo.clientWidth; H = lienzo.clientHeight;
      lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr); dibujado = -1;
    };
    const frameDe = (p) => {
      const tl = man.timeline;
      for (let i = 1; i < tl.length; i++) if (p <= tl[i][0]) { const [p0, f0] = tl[i - 1], [p1, f1] = tl[i]; return lerp(f0, f1, ease(tramo(p, p0, p1))); }
      return tl[tl.length - 1][1];
    };
    const carga = (nombreTier) => {
      tier = man.tiers.find((t) => t.name === nombreTier) || man.tiers[man.tiers.length - 1];
      const paradas = man.timeline.map((x) => x[1]);
      const orden = [...new Set([...paradas, ...Array.from({ length: man.frameCount }, (_, i) => i)])];
      fotos = new Array(man.frameCount);
      orden.forEach((i, k) => {
        const im = new Image(); im.decoding = 'async';
        im.onload = () => { if (dibujado < 0 || Math.abs(i - ultimo) < 2) { dibujado = -1; pide(); } };
        if (k === 0) im.onerror = () => { if (tier.name !== 'm') carga('m'); };       // en el PC solo van los fotogramas pequeños
        im.src = nombre(i); fotos[i] = im;
      });
    };
    const arranca = () => {
      if (listo) return; listo = true;
      fetch(manifiesto).then((r) => r.json()).then((m) => {
        man = m; medir();
        if (quieto) {                                  // sin movimiento: una foto quieta encima de cada texto
          const paradas = [...new Set(m.timeline.map((x) => x[1]))];
          tier = m.tiers.find((t) => t.name === 'm');
          textos.forEach((t, i) => { const im = new Image(); im.className = 'quieta'; im.loading = 'lazy'; im.alt = ''; im.src = nombre(paradas[Math.min(i, paradas.length - 1)]); t.prepend(im); });
          return;
        }
        carga(innerWidth >= 768 ? 'd' : 'm');
        pide();
      }).catch(() => {});
    };
    new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) arranca(); }, { rootMargin: '150% 0px' }).observe(sec);
    const dibuja = (i) => {
      let im = null;
      for (let d = 0; d < fotos.length && !im; d++) for (const j of [i - d, i + d]) { const f = fotos[j]; if (f && f.complete && f.naturalWidth) { im = f; ultimo = j; break; } }
      if (!im || ultimo === dibujado) return;
      dibujado = ultimo;
      const iw = im.naturalWidth, ih = im.naturalHeight;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      if (W / H < 0.9) {                               // móvil en vertical: la foto llena la pantalla (como object-fit: cover)
        const s = Math.max(W / iw, H / ih), dw = iw * s, dh = ih * s;
        ctx.drawImage(im, (W - dw) / 2, (H - dh) / 2, dw, dh);
      } else {                                         // pantalla ancha: la foto entera, a la derecha
        const s = H / ih, dw = iw * s; ctx.drawImage(im, W * 0.7 - dw / 2, 0, dw, H);
      }
    };
    tareas.push(Object.assign(() => {
      if (!man || quieto || !visible(sec, 1.2)) return;
      const p = progreso(sec);
      ultimo = Math.round(frameDe(p)); dibuja(ultimo);
      const i = rangos.findIndex(([a, b]) => p >= a && p < b);
      textos.forEach((t, k) => t.classList.toggle('is-on', k === (i < 0 ? rangos.length - 1 : i)));
      alInicio && alInicio(p);
    }, { medir: () => { if (man) medir(); } }));
  }

  /* 01 · la caja */
  const secCaja = $('#caja');
  const anilloGiro = $('[data-anillo-giro]'), dientes = $('.anillo__dientes'), anillo = $('[data-anillo]');
  dientes.innerHTML = Array.from({ length: 60 }, (_, i) => { const a = i * 6 * Math.PI / 180; return `<line x1="${41 * Math.sin(a)}" y1="${-41 * Math.cos(a)}" x2="${(i % 5 ? 44 : 46) * Math.sin(a)}" y2="${-(i % 5 ? 44 : 46) * Math.cos(a)}"/>`; }).join('');
  const VUELTA = 0.2;                                   // una vuelta del anillo = el 20 % del capítulo
  pelicula({
    sec: secCaja, lienzo: $('[data-lienzo-caja]'), manifiesto: 'frames/caja/manifest.json',
    rangos: [[0, 0.045], [0.045, 0.21], [0.21, 0.36], [0.36, 0.53], [0.53, 0.70], [0.70, 0.84], [0.84, 1.01]],
    alInicio: (p) => {
      const g = (p / VUELTA) * 360;
      anilloGiro.style.transform = `rotate(${g.toFixed(1)}deg)`;
      const v = String(Math.round(p * 100)); if (anillo.getAttribute('aria-valuenow') !== v) anillo.setAttribute('aria-valuenow', v);
    },
  });
  // Girar el anillo con el dedo mueve la página: hacia la derecha abre, hacia la izquierda vuelve
  (() => {
    let mano = null, prev = 0;
    const centro = () => { const r = anillo.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const ang = (e, c) => Math.atan2(e.clientX - c[0], -(e.clientY - c[1])) * 180 / Math.PI;
    const paso = (grados) => { const largo = secCaja.offsetHeight - innerHeight; scrollBy(0, (grados / 360) * VUELTA * largo); };
    anillo.addEventListener('pointerdown', (e) => { if (e.button) return; mano = e.pointerId; prev = ang(e, centro()); anillo.setPointerCapture(e.pointerId); anillo.classList.add('is-mano'); });
    anillo.addEventListener('pointermove', (e) => {
      if (e.pointerId !== mano) return;
      const a = ang(e, centro()); let d = a - prev; if (d > 180) d -= 360; if (d < -180) d += 360; prev = a;
      paso(d);
    });
    const suelta = (e) => { if (e.pointerId === mano) { mano = null; anillo.classList.remove('is-mano'); } };
    anillo.addEventListener('pointerup', suelta); anillo.addEventListener('pointercancel', suelta);
    anillo.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { paso(20); e.preventDefault(); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { paso(-20); e.preventDefault(); } });
  })();

  /* 02 · el montaje: la película del reloj de la web publicada */
  pelicula({
    sec: $('#montaje'), lienzo: $('[data-lienzo-reloj]'), manifiesto: 'frames/manifest.json',
    rangos: [[0, 0.05], [0.05, 0.17], [0.17, 0.39], [0.39, 0.59], [0.59, 0.79], [0.79, 1.01]],
  });

  /* ============================================================ 03 · el reloj: crece, da la hora, brilla y tiene lupa */
  (() => {
    const sec = $('#reloj'), fig = $('[data-reloj]'), vitrina = $('[data-vitrina]'), texto = $('.reloj__texto', sec);
    const hora = $('[data-hora]'), lupa = $('[data-lupa]'), lupaDentro = $('[data-lupa-dentro]'), brillo = $('[data-brillo]');
    const AGUJAS = `
      <div class="aguja aguja--h"><svg viewBox="0 0 900 1170"><defs><linearGradient id="ac-h-ID" x1="0" x2="1"><stop offset="0" stop-color="#4b4f56"/><stop offset="0.22" stop-color="#d9dce0"/><stop offset="0.5" stop-color="#f4f5f6"/><stop offset="0.78" stop-color="#b9bdc3"/><stop offset="1" stop-color="#43474e"/></linearGradient></defs><g transform="translate(444.6 582)"><rect fill="url(#ac-h-ID)" x="-9" y="-178" width="18" height="232" rx="1.5"/><rect class="luz" x="-3.6" y="-162" width="7.2" height="80" rx="0.8"/></g></svg></div>
      <div class="aguja aguja--m"><svg viewBox="0 0 900 1170"><defs><linearGradient id="ac-m-ID" x1="0" x2="1"><stop offset="0" stop-color="#4b4f56"/><stop offset="0.22" stop-color="#d9dce0"/><stop offset="0.5" stop-color="#f4f5f6"/><stop offset="0.78" stop-color="#b9bdc3"/><stop offset="1" stop-color="#43474e"/></linearGradient></defs><g transform="translate(444.6 582)"><rect fill="url(#ac-m-ID)" x="-7.5" y="-268" width="15" height="316" rx="1.5"/><rect class="luz" x="-3" y="-254" width="6" height="152" rx="0.8"/></g></svg></div>
      <svg class="aguja-eje" viewBox="0 0 900 1170"><circle cx="444.6" cy="582" r="15" fill="#c9ccd1" stroke="#5d6168"/></svg>
      <div class="aguja aguja--s"><svg viewBox="0 0 900 1170"><g transform="translate(444.6 582)"><path class="azul-f" d="M-1.4 -270 L1.4 -270 L1.4 -236 L12 -204 L1.4 -204 L1.4 0 L3.6 62 L11 119 L-11 119 L-3.6 62 L-1.4 0 L-1.4 -204 L-12 -204 L-1.4 -236 Z"/><path class="luz" d="M0 -230 L7.6 -207.5 L-7.6 -207.5 Z"/><circle class="azul-f" cy="60" r="8.5"/><circle class="azul-f" r="11.5"/><circle r="2.6" fill="#14297A"/></g></svg></div>`;
    $('[data-agujas]', fig).innerHTML = AGUJAS.replaceAll('ID', 'a');
    brillo.innerHTML = '<i></i>';
    // la lupa lleva dentro una copia del reloj, más grande
    const copia = fig.cloneNode(true); copia.removeAttribute('data-reloj'); copia.querySelector('.reloj__agujas').innerHTML = AGUJAS.replaceAll('ID', 'b');
    copia.querySelector('.reloj__foto').loading = 'eager'; lupaDentro.append(copia);
    const juegos = [fig, copia].map((f) => ({ h: $('.aguja--h', f), m: $('.aguja--m', f), s: $('.aguja--s', f) }));
    const luz = $('i', brillo);
    Object.assign(luz.style, { position: 'absolute', inset: '-50%', background: 'radial-gradient(circle at 50% 50%, rgb(255 255 255 / 0.55), rgb(255 255 255 / 0) 22%)', willChange: 'transform' });
    brillo.style.overflow = 'hidden';

    const texto24 = (h, m) => `${h === 1 || h === 13 ? 'Es la' : 'Son las'} ${h}:${String(m).padStart(2, '0')}.`;
    const inc = { x: 0, y: 0, ox: 0, oy: 0 };          // inclinación: objetivo y actual, de -1 a 1
    let escala = 1;
    tareas.push(() => {
      if (!visible(sec)) return;
      const p = quieto ? 1 : progreso(sec);
      escala = lerp(0.6, 1, ease(tramo(p, 0, 0.55)));
      inc.x = lerp(inc.x, inc.ox, 0.1); inc.y = lerp(inc.y, inc.oy, 0.1);
      fig.style.transform = `translateY(${lerp(-12, 0, ease(tramo(p, 0, 0.55))).toFixed(2)}svh) scale(${escala.toFixed(4)}) rotateX(${(inc.y * -7).toFixed(2)}deg) rotateY(${(inc.x * 9).toFixed(2)}deg)`;
      luz.style.transform = `translate(${(-inc.x * 28).toFixed(1)}%, ${(-inc.y * 28 - 10).toFixed(1)}%)`;
      const t = ease(tramo(p, 0.42, 0.62));
      texto.style.opacity = t.toFixed(3); texto.style.transform = innerWidth >= 900 ? `translateY(calc(-50% + ${((1 - t) * 1.2).toFixed(2)}rem))` : `translateY(${((1 - t) * 1.2).toFixed(2)}rem)`;
      const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, mi = d.getMinutes() + s / 60, h = (d.getHours() % 12) + mi / 60;
      for (const j of juegos) { j.h.style.transform = `rotate(${(h * 30).toFixed(2)}deg)`; j.m.style.transform = `rotate(${(mi * 6).toFixed(2)}deg)`; j.s.style.transform = `rotate(${(quieto ? Math.floor(s) : s) * 6}deg)`; }
      const tx = texto24(d.getHours(), d.getMinutes()); if (hora.textContent !== tx) hora.textContent = tx;
      pide();                                          // el segundero no para mientras se ve
    });

    /* La inclinación: con el ratón en el ordenador; en el móvil con el giroscopio (con permiso) o arrastrando de lado */
    vitrina.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || lupaActiva) return;
      const r = vitrina.getBoundingClientRect();
      inc.ox = ((e.clientX - r.left) / r.width - 0.5) * 2; inc.oy = ((e.clientY - r.top) / r.height - 0.5) * 2;
      fig.classList.add('is-luz'); pide();
    });
    vitrina.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { inc.ox = inc.oy = 0; fig.classList.remove('is-luz'); pide(); } });
    const boton = $('[data-mueve]');
    if (!tactil || !('DeviceOrientationEvent' in window) || quieto) boton.replaceWith(Object.assign(document.createElement('span'), { textContent: tactil ? 'Arrástralo de lado: brilla' : 'Pasa el ratón: brilla' }));
    let giroscopio = false;
    const alInclinar = (e) => {
      if (e.gamma == null) return;
      if (!giroscopio) { giroscopio = true; boton.textContent = 'Inclínalo: brilla'; fig.classList.add('is-luz'); }
      inc.ox = clamp(e.gamma / 30, -1, 1); inc.oy = clamp(((e.beta ?? 50) - 50) / 30, -1, 1); pide();
    };
    boton.addEventListener('click', async () => {
      try {
        if (typeof DeviceOrientationEvent.requestPermission === 'function' && (await DeviceOrientationEvent.requestPermission()) !== 'granted') { boton.textContent = 'Sin permiso: arrástralo de lado'; return; }
        addEventListener('deviceorientation', alInclinar);
        setTimeout(() => { if (!giroscopio) boton.textContent = 'Este móvil no lo da: arrástralo de lado'; }, 1500);
      } catch (err) { boton.textContent = 'Sin permiso: arrástralo de lado'; }
    });

    /* La lupa: mantener el dedo (o el botón del ratón) encima del reloj; arrastrar de lado sin esperar, lo inclina */
    let lupaActiva = false, mano = null, x0 = 0, y0 = 0, espera = null, arrastra = false;
    const Z = 2.6;
    const ponLupa = (e) => {
      const r = fig.getBoundingClientRect(), v = vitrina.getBoundingClientRect();
      const bw = fig.offsetWidth, bh = fig.offsetHeight;
      const px = (e.clientX - r.left) / r.width * bw, py = (e.clientY - r.top) / r.height * bh;
      const R = lupa.offsetWidth / 2, arriba = tactil ? 88 : 0;
      lupa.style.transform = `translate(${(e.clientX - v.left).toFixed(1)}px, ${(e.clientY - v.top - arriba).toFixed(1)}px)`;
      lupaDentro.style.transform = `translate(${(R - px * Z).toFixed(1)}px, ${(R - py * Z).toFixed(1)}px) scale(${Z})`;
      Object.assign(copia.style, { width: `${bw}px`, height: `${bh}px` });
    };
    fig.addEventListener('pointerdown', (e) => {
      if (e.button) return; mano = e.pointerId; x0 = e.clientX; y0 = e.clientY; arrastra = false;
      clearTimeout(espera);
      espera = setTimeout(() => { if (mano === null || arrastra) return; lupaActiva = true; fig.setPointerCapture(mano); ponLupa(e); lupa.classList.add('is-on'); }, tactil ? 260 : 120);
    });
    fig.addEventListener('pointermove', (e) => {
      if (e.pointerId !== mano) return;
      if (lupaActiva) { ponLupa(e); return; }
      const dx = e.clientX - x0;
      if (!arrastra && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(e.clientY - y0)) { arrastra = true; clearTimeout(espera); fig.setPointerCapture(mano); fig.classList.add('is-luz'); }
      if (arrastra && !giroscopio) { inc.ox = clamp(dx / 120, -1, 1); pide(); }
      else if (Math.hypot(dx, e.clientY - y0) > 10) clearTimeout(espera);
    });
    fig.addEventListener('touchmove', (e) => { if (lupaActiva || arrastra) e.preventDefault(); }, { passive: false });
    const suelta = (e) => {
      if (e.pointerId !== mano) return; mano = null; clearTimeout(espera);
      if (lupaActiva) { lupaActiva = false; lupa.classList.remove('is-on'); }
      if (arrastra && !giroscopio) { inc.ox = 0; setTimeout(() => fig.classList.remove('is-luz'), 500); pide(); }
      arrastra = false;
    };
    fig.addEventListener('pointerup', suelta); fig.addEventListener('pointercancel', suelta);
    fig.addEventListener('contextmenu', (e) => e.preventDefault());
  })();

  pide();
})();
