// Uso: node huecos5.mjs "http://localhost:4321/?caja"   (con MODULOS apuntando a node_modules si no estan aqui)
// Recorre la pelicula de la caja de 0 a 1 y mira, en cada punto, cuanto se ve el texto mas visible. Lo que importa son las pausas:
// los tramos en que la imagen esta quieta entre gesto y gesto, que es donde uno se para a leer.
import { createRequire } from 'node:module';
const puppeteer = createRequire((process.env.MODULOS || new URL('./node_modules', import.meta.url).pathname) + '/x.js')('puppeteer-core');
const url = process.argv[2];
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--hide-scrollbars'] });
const page = await browser.newPage(); await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.goto(url, { waitUntil: 'networkidle2' }); await new Promise((r) => setTimeout(r, 2000));
const tl = await page.evaluate(async () => (await (await fetch('frames/caja/manifest.json')).json()).timeline);
const pausas = []; for (let i = 1; i < tl.length; i++) if (tl[i][1] === tl[i - 1][1] && tl[i - 1][0] > 0) pausas.push([tl[i - 1][0], tl[i][0]]);
const res = [];
for (let k = 0; k <= 200; k++) {
  const p = k / 200;
  const v = await page.evaluate((p) => { const st = document.querySelector('[data-caja] .stage'); scrollTo(0, st.getBoundingClientRect().top + scrollY + p * (st.offsetHeight - innerHeight)); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(Math.max(...Array.from(document.querySelectorAll('[data-caja-range]')).map((el) => Number(getComputedStyle(el).opacity))))))); }, p);
  res.push([p, v]);
}
const malos = res.filter(([, v]) => v < 0.5).length;
const enPausa = res.filter(([p]) => pausas.some(([a, b]) => p >= a && p <= b));
console.log('pausas', JSON.stringify(pausas));
console.log('puntos sin texto legible (opacidad < 0,5): %d de %d; en las pausas: %d de %d; peor opacidad en una pausa: %s', malos, res.length, enPausa.filter(([, v]) => v < 0.5).length, enPausa.length, Math.min(...enPausa.map(([, v]) => v)).toFixed(2));
await browser.close();
