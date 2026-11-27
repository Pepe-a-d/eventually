/* Eventually · web-v2 «Plano 1 de 1». Sin librerías.
   Un solo bucle (requestAnimationFrame) mira cuánto se ha deslizado cada escenario fijo y mueve las piezas
   solo con transform y opacity. Los dibujos del reloj están aquí, en SVG, y son PROVISIONALES: medidas a ojo
   sobre la foto (img/reloj.webp, centro de la esfera en 444,6 × 582, radio 290). Sustituir por dibujos de verdad. */
(() => {
  'use strict';
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const tramo = (p, a, b) => clamp((p - a) / (b - a));
  const rad = Math.PI / 180;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  // Todas las medidas se leen de una vez al principio de cada fotograma, y luego solo se escribe: así el navegador no
  // tiene que recolocar la página a mitad de fotograma.
  const rects = new Map();
  const caja = (el) => rects.get(el) || el.getBoundingClientRect();
  const progreso = (sec) => { const r = caja(sec); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
  const tareas = [];                  // lo que se recalcula en cada fotograma
  let pedido = false;
  const pide = () => { if (!pedido) { pedido = true; requestAnimationFrame(bucle); } };
  function bucle() {
    pedido = false;
    rects.clear(); for (const h of document.querySelectorAll('[data-hoja]')) rects.set(h, h.getBoundingClientRect());
    for (const t of tareas) t();
  }
  addEventListener('scroll', pide, { passive: true });
  addEventListener('resize', () => { for (const t of tareas) t.medir && t.medir(); pide(); });

  /* ============================================================ los dibujos (SVG, en unidades de la foto) */
  const TINTA = '#15171C', SUAVE = '#555A64', AZUL = '#1F3FA8', FANT = '#9AA0A8';
  let nId = 0;
  // estilo de un trazo: en «fantasma» todo es línea discontinua gris sin relleno
  const est = (modo, relleno, trazo = TINTA, ancho = 1) => modo === 'fantasma'
    ? `fill="none" stroke="${FANT}" stroke-width="1" stroke-dasharray="5 6" vector-effect="non-scaling-stroke"`
    : `fill="${relleno}" stroke="${trazo}" stroke-width="${ancho}" vector-effect="non-scaling-stroke"`;
  const circ = (r) => `M ${r} 0 A ${r} ${r} 0 1 0 ${-r} 0 A ${r} ${r} 0 1 0 ${r} 0 Z`;

  const DIBUJO = {
    // P—05 · la caja con el brazalete y la corona [provisional]
    caja(modo) {
      const id = 'ray' + (++nId), solida = modo !== 'fantasma';
      const eslabones = [];
      for (const s of [-1, 1]) for (let r = 0; r < 3; r++) {
        const y0 = s * (345 + r * 92), y1 = s * (345 + r * 92 + 86), y = Math.min(y0, y1), h = 86;
        eslabones.push(`<rect x="-98" y="${y}" width="196" height="${h}" rx="7" ${est(modo, '#E2E5E8')}/>`,
          `<rect x="-182" y="${y + 3}" width="80" height="${h - 6}" rx="7" ${est(modo, '#D5D8DC')}/>`,
          `<rect x="102" y="${y + 3}" width="80" height="${h - 6}" rx="7" ${est(modo, '#D5D8DC')}/>`);
      }
      const casco = 'M -225 -345 L 225 -345 Q 290 -345 305 -285 L 338 -70 Q 342 0 338 70 L 305 285 Q 290 345 225 345 L -225 345 Q -290 345 -305 285 L -338 70 Q -342 0 -338 -70 L -305 -285 Q -290 -345 -225 -345 Z';
      const moleteado = Array.from({ length: 7 }, (_, i) => `<line x1="${344 + i * 5}" y1="-30" x2="${344 + i * 5}" y2="30" stroke="${solida ? SUAVE : FANT}" stroke-width="0.6" vector-effect="non-scaling-stroke"/>`).join('');
      return `${solida ? `<defs><pattern id="${id}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><line x1="0" y1="0" x2="0" y2="9" stroke="${SUAVE}" stroke-width="0.5" stroke-opacity="0.35"/></pattern></defs>` : ''}
        ${eslabones.join('')}
        <path d="${casco} ${circ(298)}" fill-rule="evenodd" ${est(modo, '#DCDFE3', TINTA, 1.4)}/>
        ${solida ? `<path d="${casco} ${circ(298)}" fill-rule="evenodd" fill="url(#${id})"/>` : ''}
        <path d="${circ(322)} ${circ(298)}" fill-rule="evenodd" ${est(modo, '#EEF0F2')}/>
        <rect x="338" y="-34" width="38" height="68" rx="4" ${est(modo, '#D3D6DA')}/>${moleteado}
        ${solida ? `<g stroke="${SUAVE}" stroke-width="0.8" vector-effect="non-scaling-stroke"><line x1="-338" y1="372" x2="-338" y2="420" vector-effect="non-scaling-stroke"/><line x1="338" y1="372" x2="338" y2="420" vector-effect="non-scaling-stroke"/><line x1="-338" y1="408" x2="338" y2="408" vector-effect="non-scaling-stroke"/></g>
        <path d="M -338 408 l 16 -6 v 12 Z M 338 408 l -16 -6 v 12 Z" fill="${SUAVE}"/>
        <rect x="-42" y="392" width="84" height="32" fill="#ECEEF0"/><text x="0" y="417" text-anchor="middle" font-family="Instrument Sans, sans-serif" font-size="30" letter-spacing="2" fill="${SUAVE}">40 mm</text>` : ''}`;
    },
    // P—01 · el movimiento NH36 visto por el lado de la esfera; el rotor, por detrás, en línea oculta [provisional]
    mov(modo, conRotor = true) {
      const solida = modo !== 'fantasma';
      const tornillo = (x, y) => `<circle cx="${x}" cy="${y}" r="10" ${est(modo, '#C9CCD1')}/>${solida ? `<line x1="${x - 7}" y1="${y - 3}" x2="${x + 7}" y2="${y + 3}" stroke="${TINTA}" stroke-width="1" vector-effect="non-scaling-stroke"/>` : ''}`;
      const rubi = (x, y) => solida ? `<circle cx="${x}" cy="${y}" r="5.5" fill="${AZUL}"/>` : '';
      const dientes = solida ? Array.from({ length: 36 }, (_, i) => { const a = i * 10 * rad; return `<line x1="${95 + 72 * Math.cos(a)}" y1="${-95 + 72 * Math.sin(a)}" x2="${95 + 81 * Math.cos(a)}" y2="${-95 + 81 * Math.sin(a)}" stroke="${SUAVE}" stroke-width="0.6" vector-effect="non-scaling-stroke"/>`; }).join('') : '';
      return `<path d="${circ(246)}" ${est(modo, '#E6E8EB', TINTA, 1.4)}/>
        <path d="${circ(234)}" ${est(modo, 'none', SUAVE, 0.7)}/>
        <path d="M -30 -150 C 50 -232 190 -170 205 -48 L 132 -18 C 112 -104 50 -146 -18 -132 Z" ${est(modo, '#D9DCE0')}/>
        <path d="M -232 30 C -220 160 -110 236 10 230 L 2 168 C -80 170 -150 120 -168 40 Z" ${est(modo, '#D9DCE0')}/>
        <circle cx="95" cy="-95" r="82" ${est(modo, '#DEE1E4')}/>${dientes}<circle cx="95" cy="-95" r="26" ${est(modo, '#D0D3D7')}/>
        <circle cx="-120" cy="112" r="58" ${est(modo, 'none', TINTA, 1)}/><circle cx="-120" cy="112" r="50" ${est(modo, 'none', SUAVE, 0.7)}/>
        ${solida ? `<g stroke="${SUAVE}" stroke-width="0.8" vector-effect="non-scaling-stroke"><line x1="-120" y1="112" x2="-120" y2="62"/><line x1="-120" y1="112" x2="-163" y2="137"/><line x1="-120" y1="112" x2="-77" y2="137"/></g>` : ''}
        <path d="M 246 -9 L 300 -9 L 300 9 L 246 9" ${est(modo, '#C9CCD1')}/>
        <circle r="15" ${est(modo, '#C9CCD1')}/>
        ${tornillo(150, -168)}${tornillo(-200, -40)}${tornillo(60, 196)}${tornillo(206, 96)}${tornillo(-60, -205)}
        ${rubi(-120, 112)}${rubi(95, -95)}${rubi(0, 0)}${rubi(150, 52)}${rubi(28, -196)}${rubi(-182, 52)}
        ${solida ? `<text x="20" y="150" font-family="Instrument Sans, sans-serif" font-size="20" letter-spacing="4" fill="${SUAVE}">NH36A</text>` : ''}
        ${conRotor && solida ? `<path d="M -232 0 A 232 232 0 0 1 232 0 L 38 0 A 38 38 0 0 0 -38 0 Z" fill="none" stroke="${SUAVE}" stroke-width="0.9" stroke-dasharray="9 7" vector-effect="non-scaling-stroke" transform="rotate(-24)"/>` : ''}`;
    },
    // El rotor solo, visto por detrás (para la capa 2 de la revelación) [provisional]
    rotor(modo) {
      return `<path d="M -232 0 A 232 232 0 0 1 232 0 L 40 0 A 40 40 0 0 0 -40 0 Z" ${est(modo, '#D4D7DB', TINTA, 1.4)}/>
        <path d="M -200 0 A 200 200 0 0 1 200 0" fill="none" stroke="${SUAVE}" stroke-width="0.7" vector-effect="non-scaling-stroke"/>
        <path d="M -150 0 A 150 150 0 0 1 150 0" fill="none" stroke="${SUAVE}" stroke-width="0.7" vector-effect="non-scaling-stroke"/>
        <circle r="34" ${est(modo, '#C9CCD1')}/><circle r="12" ${est(modo, '#B5B9BF')}/>
        <text x="0" y="-92" text-anchor="middle" font-family="Instrument Sans, sans-serif" font-size="20" letter-spacing="6" fill="${SUAVE}">AUTOMATIC</text>`;
    },
    // P—02 · la esfera: los números donde están en la foto, con la letra de la esfera [provisional: posiciones a ojo]
    esfera(modo) {
      if (modo === 'fantasma') return `<path d="${circ(290)}" ${est(modo)}/><circle r="10" ${est(modo)}/>`;
      const n = [['3', 120, 38], ['9', 175, 73], ['7', 233, 90], ['6', -132, 113], ['11', 25, 100], ['1', -192, 163], ['4', -40, 140], ['8', 38, 168], ['12', 125, 168], ['10', -115, 203], ['2', -35, 226], ['5', 50, 230]];
      return `<path d="${circ(290)}" ${est(modo, '#F7F6F2', TINTA, 1.4)}/>
        <path d="${circ(282)}" fill="none" stroke="${SUAVE}" stroke-width="0.6" vector-effect="non-scaling-stroke"/>
        <circle r="10" fill="#C9A86A" stroke="${TINTA}" stroke-width="0.8" vector-effect="non-scaling-stroke"/>
        <g font-family="Reenie Beanie, cursive" fill="${AZUL}">
          <text x="-183" y="-160" font-size="62">Who cares</text>
          <text x="-196" y="-108" font-size="68">I’m already late</text>
          ${n.map(([t, x, y]) => `<text x="${x}" y="${y}" font-size="70" text-anchor="middle">${t}</text>`).join('')}
        </g>`;
    },
    // P—03 · las agujas, a las 10:08 (la hora de los dibujos de relojes)
    agujas(modo) {
      const f = modo === 'fantasma';
      return `<g transform="rotate(304)"><rect x="-9" y="-178" width="18" height="232" rx="1.5" ${est(modo, '#F2F3F5', TINTA, 1.2)}/>${f ? '' : `<rect x="-3.6" y="-162" width="7.2" height="80" rx="0.8" fill="#FBFBF6" stroke="${AZUL}" stroke-width="0.6" vector-effect="non-scaling-stroke"/>`}</g>
        <g transform="rotate(48)"><rect x="-7.5" y="-268" width="15" height="316" rx="1.5" ${est(modo, '#F2F3F5', TINTA, 1.2)}/>${f ? '' : `<rect x="-3" y="-254" width="6" height="152" rx="0.8" fill="#FBFBF6" stroke="${AZUL}" stroke-width="0.6" vector-effect="non-scaling-stroke"/>`}</g>
        <circle r="15" ${est(modo, '#C9CCD1')}/>`;
    },
    // P—04 · el segundero azul (la forma es la de la página publicada)
    seg(modo) {
      return `<g transform="rotate(200)"><path d="M-1.4 -270 L1.4 -270 L1.4 -236 L12 -204 L1.4 -204 L1.4 0 L3.6 62 L11 119 L-11 119 L-3.6 62 L-1.4 0 L-1.4 -204 L-12 -204 L-1.4 -236 Z" ${est(modo, AZUL, AZUL, 1)}/>
        ${modo === 'fantasma' ? '' : `<circle cy="60" r="8.5" fill="${AZUL}"/><circle r="11.5" fill="${AZUL}"/><circle r="2.6" fill="#14297A"/>`}</g>`;
    },
    // P—06 · el cristal de zafiro
    cristal(modo) {
      if (modo === 'fantasma') return `<path d="${circ(300)}" ${est(modo)}/>`;
      return `<path d="${circ(300)}" fill="rgba(255,255,255,0.22)" stroke="${SUAVE}" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <path d="M ${270 * Math.cos(205 * rad)} ${270 * Math.sin(205 * rad)} A 270 270 0 0 1 ${270 * Math.cos(250 * rad)} ${270 * Math.sin(250 * rad)}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
        <path d="M ${246 * Math.cos(212 * rad)} ${246 * Math.sin(212 * rad)} A 246 246 0 0 1 ${246 * Math.cos(228 * rad)} ${246 * Math.sin(228 * rad)}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
    },
  };
  const svg = (vb, cuerpo) => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${cuerpo}</svg>`;
  const VB_CAPA = '-500 -620 1000 1240';          // el origen es el centro de la esfera
  const VB_FOTO = '-444.6 -582 900 1170';         // lo mismo, encajado en la foto

  /* ============================================================ la cabecera: hoja, nombre y barra de avance */
  const hudNum = $('[data-hud-num]'), hudNombre = $('[data-hud-nombre]'), hudBarra = $('[data-hud-barra]');
  const hojas = $$('[data-hoja]');
  tareas.push(() => {
    const max = document.documentElement.scrollHeight - innerHeight;
    hudBarra.style.transform = `scaleX(${clamp(scrollY / Math.max(1, max)).toFixed(4)})`;
    let actual = hojas[0];
    for (const h of hojas) if (caja(h).top <= innerHeight * 0.45) actual = h;
    if (hudNum.textContent !== actual.dataset.hoja) { hudNum.textContent = actual.dataset.hoja; hudNombre.textContent = actual.dataset.nombre; }
  });

  const activa = (lista, i) => lista.forEach((el, k) => el.classList.toggle('is-on', k === i));

  /* ============================================================ 01 · la caja: fotogramas de plano en un lienzo */
  (() => {
    const sec = $('#caja'), lienzo = $('.caja__lienzo', sec), ctx = lienzo.getContext('2d');
    const pasos = $$('.paso', sec), regla = $$('.caja__regla li', sec);
    const RUTA = 'frames/caja/', N = 123, PARADAS = [0, 16, 36, 58, 78, 94, 122];
    const nombre = (i) => `${RUTA}f_${String(i + 1).padStart(3, '0')}.webp`;
    if (quieto) {                                   // sin movimiento: un dibujo fijo por paso, encima de su texto
      pasos.forEach((p, i) => { const im = new Image(); im.loading = 'lazy'; im.decoding = 'async'; im.alt = ''; im.width = 1080; im.height = 1350; im.src = nombre(PARADAS[i]); const d = document.createElement('div'); d.className = 'quieta'; d.append(im); p.prepend(d); });
      return;
    }
    const fotos = new Array(N); let cargadas = false, ultimo = -1;
    const carga = () => {
      if (cargadas) return; cargadas = true;
      const orden = [...PARADAS, ...Array.from({ length: N }, (_, i) => i).filter((i) => !PARADAS.includes(i))];
      for (const i of orden) { const im = new Image(); im.decoding = 'async'; im.onload = () => { if (i === ultimo || ultimo < 0) { ultimo = -1; pide(); } }; im.src = nombre(i); fotos[i] = im; }
    };
    new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) carga(); }, { rootMargin: '150% 0px' }).observe(sec);
    // el guion: un momento para la portada de la caja, y en cada paso el movimiento (62 %) y una pausa para leer (38 %)
    const INTRO = 0.05, L = (1 - INTRO) / 6;
    const fotograma = (p) => {
      if (p < INTRO) return { f: 0, paso: 0 };
      const k = Math.min(5, Math.floor((p - INTRO) / L)), x = ((p - INTRO) - k * L) / L;
      return { f: lerp(PARADAS[k], PARADAS[k + 1], ease(x / 0.62)), paso: k + 1 };
    };
    const dibuja = (i) => {
      // si aún no ha llegado, el más cercano que haya llegado
      for (let d = 0; d < N; d++) for (const j of [i - d, i + d]) { const im = fotos[j]; if (im && im.complete && im.naturalWidth) { if (j !== ultimo) { ctx.clearRect(0, 0, 1080, 1350); ctx.drawImage(im, 0, 0); ultimo = j; } return; } }
    };
    tareas.push(() => {
      const r = caja(sec);
      if (r.bottom < -innerHeight || r.top > innerHeight * 2) return;
      const { f, paso } = fotograma(progreso(sec));
      if (cargadas) dibuja(Math.round(f));
      activa(pasos, paso);
      regla.forEach((li, k) => li.classList.toggle('is-hecho', k < paso));
    });
  })();

  /* ============================================================ 02 · montaje: la vista explosionada en 3D (CSS) */
  const CAPAS = [   // z: separada (despiece) y junta (montado), en unidades del dibujo; fase en que entra; desde dónde llega
    { n: 'caja', zE: 0, zA: 0, fase: 5, llega: -190, globo: [376, 0], ref: '05', txt: 'Caja · 40 mm' },
    { n: 'mov', zE: 150, zA: 3, fase: 1, llega: 170, globo: [246, -70], ref: '01', txt: 'Seiko NH36 · 24 rubíes' },
    { n: 'esfera', zE: 290, zA: 6, fase: 2, llega: 170, globo: [290, 40], ref: '02', txt: 'Esfera · tinta azul' },
    { n: 'agujas', zE: 400, zA: 9, fase: 3, llega: 150, globo: [Math.sin(48 * rad) * 230, -Math.cos(48 * rad) * 230], ref: '03', txt: 'Agujas · acero y luz' },
    { n: 'seg', zE: 490, zA: 12, fase: 4, llega: 150, globo: [Math.sin(200 * rad) * -100, Math.cos(200 * rad) * 100], ref: '04', txt: 'Segundero azul' },
    { n: 'cristal', zE: 620, zA: 15, fase: 5, llega: 190, globo: [300 * Math.cos(-35 * rad), 300 * Math.sin(-35 * rad)], ref: '06', txt: 'Cristal de zafiro' },
  ];
  const montaje = (() => {
    const sec = $('#montaje'), escena = $('.montaje__escena', sec), pila = $('[data-pila]', sec), globosEl = $('[data-globos]', sec);
    const pasos = $$('.paso', sec);
    for (const c of CAPAS) {
      for (const modo of ['fantasma', 'solida']) {
        const d = document.createElement('div'); d.className = `capa capa--${c.n} capa--${modo}`;
        d.innerHTML = svg(VB_CAPA, DIBUJO[c.n](modo)); pila.append(d); c[modo] = d;
      }
      const g = document.createElement('div'); g.className = 'globo';
      g.innerHTML = `<i class="globo__linea"></i><span class="globo__num">${c.ref}</span><span class="globo__texto etq">${c.txt}</span>`;
      globosEl.append(g); c.globoEl = g; c.linea = g.firstElementChild; c.num = g.children[1]; c.texto = g.children[2];
    }
    let s = 0.3, W = 0, H = 0;
    const medir = () => {
      W = escena.clientWidth; H = escena.clientHeight;
      s = Math.min(W / 980, H / 1450, 0.62);
      for (const c of CAPAS) for (const m of ['fantasma', 'solida']) Object.assign(c[m].style, { width: `${1000 * s}px`, height: `${1240 * s}px`, left: `${-500 * s}px`, top: `${-620 * s}px` });
    };
    medir();
    // la inclinación del usuario (dedo, ratón o giroscopio), suavizada
    const giro = { b: 0, a: 0, bObj: 0, aObj: 0 };
    const pinta = (p) => {
      const fase = p < 0.08 ? 0 : p < 0.73 ? 1 + Math.min(4, Math.floor((p - 0.08) / 0.13)) : 6;
      const junta = ease(tramo(p, 0.74, 0.9));                 // 0 despiece, 1 montado
      const libre = 1 - junta;
      const alfa = lerp(56, 0, junta) + giro.a * libre, beta = lerp(-32, 0, junta) + giro.b * libre;
      const zMax = 620 * s, yOff = (zMax * Math.sin(alfa * rad)) / 2 * libre + lerp(0.04, 0, junta) * H;
      pila.style.transform = `translate3d(0, ${yOff.toFixed(1)}px, 0) rotateX(${alfa.toFixed(2)}deg) rotateZ(${beta.toFixed(2)}deg)`;
      const ca = Math.cos(alfa * rad), sa = Math.sin(alfa * rad), cb = Math.cos(beta * rad), sb = Math.sin(beta * rad);
      for (const c of CAPAS) {
        const ini = c.fase === 5 ? 0.08 + 4 * 0.13 : 0.08 + (c.fase - 1) * 0.13;
        const entra = quieto ? 1 : ease(tramo(p, ini, ini + 0.07));
        const z = lerp(c.zE, c.zA, junta) + c.llega * (1 - entra);
        c.solida.style.transform = `translateZ(${(z * s).toFixed(1)}px)`;
        c.solida.style.opacity = entra.toFixed(3);
        c.fantasma.style.transform = `translateZ(${(c.zE * s).toFixed(1)}px)`;
        c.fantasma.style.opacity = ((1 - entra) * (1 - junta) * ease(tramo(p, 0, 0.05) + (quieto ? 1 : 0))).toFixed(3);
        // el globo: el punto del borde de la pieza, proyectado como lo proyecta el navegador (sin perspectiva)
        const X = c.globo[0] * s, Y = c.globo[1] * s, Z = z * s;
        const x1 = X * cb - Y * sb, y1 = X * sb + Y * cb, y2 = y1 * ca - Z * sa;
        const ax = W / 2 + x1, ay = H / 2 + yOff + y2;
        const lx = Math.min(W - 18, ax + 46), ly = ay - 26;
        const dx = lx - ax, dy = ly - ay, len = Math.hypot(dx, dy);
        c.globoEl.style.transform = `translate3d(${ax.toFixed(1)}px, ${ay.toFixed(1)}px, 0)`;
        c.linea.style.transform = `rotate(${Math.atan2(dy, dx).toFixed(3)}rad) scaleX(${(len - 14).toFixed(1)})`;
        c.num.style.transform = c.texto.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
        c.globoEl.classList.toggle('is-on', entra > 0.6 && junta < 0.4);
        c.globoEl.classList.toggle('is-ahora', fase === c.fase);
      }
      activa(pasos, fase);
      sec.classList.toggle('is-montado', junta > 0.3);
    };
    tareas.push(Object.assign(() => {
      const r = caja(sec);
      if (r.bottom < -innerHeight || r.top > innerHeight * 2) return;
      giro.b = lerp(giro.b, giro.bObj, 0.12); giro.a = lerp(giro.a, giro.aObj, 0.12);
      const p = quieto ? 0.6 : progreso(sec);
      pinta(p);
      if (Math.abs(giro.b - giro.bObj) > 0.05 || Math.abs(giro.a - giro.aObj) > 0.05) pide();   // sigue hasta llegar
    }, { medir }));
    if (quieto) { escena.style.minHeight = '78svh'; }

    /* Girarlo con el dedo (o el ratón): solo en horizontal, el vertical sigue moviendo la página */
    let mano = null, x0 = 0, b0 = 0;
    escena.addEventListener('pointerdown', (e) => { if (e.button) return; mano = e.pointerId; x0 = e.clientX; b0 = giro.bObj; escena.classList.add('is-mano'); });
    escena.addEventListener('pointermove', (e) => {
      if (e.pointerId === mano) { giro.bObj = clamp(b0 + (e.clientX - x0) * 0.35, -60, 60); pide(); }
      else if (e.pointerType === 'mouse' && mano === null && !inclina.activa) {          // en el ordenador, sin tocar: un poco de paralaje
        const r = escena.getBoundingClientRect();
        giro.bObj = ((e.clientX - r.left) / r.width - 0.5) * 24; giro.aObj = ((e.clientY - r.top) / r.height - 0.5) * -10; pide();
      }
    });
    const suelta = (e) => { if (e.pointerId === mano) { mano = null; escena.classList.remove('is-mano'); } };
    escena.addEventListener('pointerup', suelta); escena.addEventListener('pointercancel', suelta);

    /* Inclinar el móvil: en iOS hay que pedir permiso con un toque; si no lo da, queda el dedo */
    const boton = $('[data-inclina]'), pista = $('[data-inclina-pista]');
    const inclina = { activa: false };
    const tieneSensor = 'DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches;
    if (!tieneSensor || quieto) { boton.hidden = true; pista.textContent = matchMedia('(pointer: coarse)').matches ? 'Gíralo con el dedo' : 'Arrastra para girarlo'; }
    const alInclinar = (e) => {
      if (e.gamma == null) return;
      if (!inclina.activa) { inclina.activa = true; boton.setAttribute('aria-pressed', 'true'); boton.textContent = 'Inclinación activa'; pista.textContent = 'Inclina el móvil'; }
      giro.bObj = clamp(e.gamma * 1.1, -40, 40); giro.aObj = clamp(((e.beta ?? 50) - 50) * -0.35, -12, 12); pide();
    };
    boton.addEventListener('click', async () => {
      if (inclina.activa) { removeEventListener('deviceorientation', alInclinar); inclina.activa = false; boton.setAttribute('aria-pressed', 'false'); boton.textContent = 'Inclinar el móvil'; pista.textContent = 'O gíralo con el dedo'; giro.bObj = giro.aObj = 0; pide(); return; }
      try {
        if (typeof DeviceOrientationEvent.requestPermission === 'function') {
          const r = await DeviceOrientationEvent.requestPermission();
          if (r !== 'granted') { pista.textContent = 'Sin permiso: gíralo con el dedo'; return; }
        }
        addEventListener('deviceorientation', alInclinar);
        setTimeout(() => { if (!inclina.activa) { removeEventListener('deviceorientation', alInclinar); pista.textContent = 'Este móvil no la da: gíralo con el dedo'; } }, 1500);
      } catch (err) { pista.textContent = 'Sin permiso: gíralo con el dedo'; }
    });
    return { medir };
  })();

  /* ============================================================ 03 · revelación: del plano a la foto, y la hora */
  (() => {
    const sec = $('#reloj'), fig = $('[data-reloj]', sec), foto = $('.reloj__foto', fig), plano = $('[data-reloj-plano]', fig);
    const pasos = $$('.paso', sec), hora = $('[data-hora]', sec), pistaCapa = $('[data-capa-pista]', sec);
    const aH = $('[data-aguja-h]', fig), aM = $('[data-aguja-m]', fig), aS = $('[data-aguja-s]', fig), agujas = $('.reloj__agujas', fig);
    const cotaM = $('[data-cota-m]', fig), cotaH = $('[data-cota-h]', fig);
    plano.innerHTML = svg(VB_FOTO, ['caja', 'esfera', 'agujas', 'seg', 'cristal'].map((n) => DIBUJO[n]('solida')).join(''));
    $('[data-capa-mov]', fig).innerHTML = svg(VB_FOTO, DIBUJO.mov('solida', false));
    $('[data-capa-rotor]', fig).innerHTML = svg(VB_FOTO, DIBUJO.rotor('solida'));

    const ahora = () => { const d = new Date(); return { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() + d.getMilliseconds() / 1000 }; };
    const texto = (h, m) => `${h === 1 || h === 13 ? 'Es la' : 'Son las'} ${h}:${String(m).padStart(2, '0')}.`;
    let manual = null;                          // ángulo del minutero mientras alguien lo mueve (grados acumulados)
    let volviendo = 0;
    const angulosReales = () => { const t = ahora(); return { m: (t.m + t.s / 60) * 6, h: ((t.h % 12) + t.m / 60 + t.s / 3600) * 30, s: t.s * 6, t }; };
    const pon = (el, a) => { el.style.transform = `rotate(${a.toFixed(2)}deg)`; };
    const DIBUJO_M = 48, DIBUJO_H = 304;        // las agujas del plano, a las 10:08

    tareas.push(() => {
      const r = caja(sec);
      if (r.bottom < 0 || r.top > innerHeight) return;
      const p = quieto ? 1 : progreso(sec);
      const mezcla = ease(tramo(p, 0.32, 0.66));             // del plano a la foto
      foto.style.opacity = mezcla.toFixed(3); plano.style.opacity = (1 - mezcla).toFixed(3);
      agujas.style.opacity = mezcla.toFixed(3);
      activa(pasos, p < 0.78 ? 0 : 1);
      const real = angulosReales();
      const k = ease(tramo(p, 0.6, 0.92));                    // las agujas van de las 10:08 del plano a la hora de verdad
      let m, h;
      if (manual !== null) { m = manual; h = manual / 12 + hBase; }
      else { m = lerp(DIBUJO_M, real.m, k); h = lerp(DIBUJO_H, real.h, k); }
      pon(aM, m); pon(aH, h);
      pon(aS, quieto ? Math.floor(real.t.s) * 6 : real.s);
      if (manual === null && !fig.classList.contains('is-mano')) { const t = real.t; const tx = texto(t.h, t.m); if (hora.textContent !== tx) hora.textContent = tx; }
      pide();                                                  // el segundero no para mientras esto está a la vista
    });

    /* Mover las agujas con el dedo; tocar la esfera para ver lo que hay debajo */
    let mano = null, x0 = 0, y0 = 0, t0 = 0, movido = false, ultimoAng = 0, acumulado = 0, hBase = 0, vuelta = null, minInicio = 0, angInicio = 0;
    const centro = () => { const b = fig.getBoundingClientRect(); return { x: b.left + b.width * 0.494, y: b.top + b.height * 0.4974, r: b.width * 0.322 }; };
    const angulo = (e, c) => Math.atan2(e.clientX - c.x, -(e.clientY - c.y)) / rad;
    fig.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      const c = centro(); if (Math.hypot(e.clientX - c.x, e.clientY - c.y) > c.r * 1.15) return;
      mano = e.pointerId; x0 = e.clientX; y0 = e.clientY; t0 = performance.now(); movido = false;
      ultimoAng = angulo(e, c);
    });
    fig.addEventListener('pointermove', (e) => {
      if (e.pointerId !== mano) return;
      if (!movido && Math.hypot(e.clientX - x0, e.clientY - y0) < 9) return;
      const c = centro();
      if (!movido) {
        if (fig.dataset.capa && fig.dataset.capa !== '0') return;   // con la esfera quitada no hay agujas que mover
        movido = true; fig.setPointerCapture(e.pointerId); fig.classList.add('is-mano'); fig.classList.remove('is-volviendo'); clearTimeout(vuelta);
        const real = angulosReales();
        if (manual === null) { acumulado = real.m; hBase = real.h - real.m / 12; minInicio = real.t.h * 60 + real.t.m; angInicio = real.m; } else acumulado = manual;
      }
      const a = angulo(e, c); let d = a - ultimoAng; if (d > 180) d -= 360; if (d < -180) d += 360; ultimoAng = a;
      acumulado += d; manual = acumulado;
      const hh = ((acumulado / 12 + hBase) % 360 + 360) % 360, mm = ((acumulado % 360) + 360) % 360;
      const total = ((Math.floor(minInicio + (acumulado - angInicio) / 6) % 1440) + 1440) % 1440;   // en 24 h, como la hora de verdad
      hora.textContent = texto(Math.floor(total / 60), total % 60);
      cotaM.textContent = `MIN ${String(Math.round(mm)).padStart(3, '0')}°`; cotaH.textContent = `HOR ${String(Math.round(hh)).padStart(3, '0')}°`;
      pide();
    });
    const suelta = (e) => {
      if (e.pointerId !== mano) return; mano = null;
      if (!movido && performance.now() - t0 < 450) {                 // un toque: la capa siguiente
        const n = ((Number(fig.dataset.capa || 0)) + 1) % 3; fig.dataset.capa = String(n);
        pistaCapa.textContent = ['Toca la esfera: capa 0/2', 'Capa 1/2 · Por detrás, el rotor: le da cuerda', 'Capa 2/2 · Sin rotor: el NH36'][n];
        return;
      }
      if (!movido) return;
      fig.classList.remove('is-mano');
      vuelta = setTimeout(() => {                                       // y vuelven solas a la hora de verdad, por el camino corto
        const real = angulosReales();
        const m = manual, dm = ((real.m - m) % 360 + 540) % 360 - 180;
        fig.classList.add('is-volviendo'); manual = m + dm; hBase = (real.h - manual / 12);
        setTimeout(() => { manual = null; fig.classList.remove('is-volviendo'); }, 1650);
        pide();
      }, 1200);
    };
    fig.addEventListener('pointerup', suelta); fig.addEventListener('pointercancel', suelta);
  })();

  /* ============================================================ 04 · el certificado se gira */
  const cert = $('[data-cert]');
  cert.addEventListener('click', () => cert.setAttribute('aria-pressed', cert.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'));

  document.fonts && document.fonts.ready.then(() => { montaje.medir(); pide(); });
  pide();
})();
