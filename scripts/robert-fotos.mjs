// Portada estilo Robert (30-nov): copias con balance de blancos neutro de las fotos de proyectos que usa la portada
// (carpeta nueva por la caché de 1 año) y las 3 fotos del héroe a 1920 px, de borde a borde. Solo fotos reales de PZ.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
const neutra = async (src) => { const st = await sharp(src).stats(); const [r, g, b] = st.channels.map(c => c.mean); const m = (r + g + b) / 3;
  const k = /panini|radio-40|la-folie/.test(src) ? 0.3 : 0.7; return sharp(src).linear([1 + (m / r - 1) * k, 1 + (m / g - 1) * k, 1 + (m / b - 1) * k], [0, 0, 0]).modulate({ saturation: 0.85, brightness: 1.03 }); };
const usadas = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n');
for (const u of usadas) { const dest = 'public' + u.replace('/img/proyectos/', '/img/proyectos-n/'); fs.mkdirSync(path.dirname(dest), { recursive: true }); await (await neutra('public' + u)).jpeg({ quality: 82, mozjpeg: true }).toFile(dest); }
const heroe = [['sadia-brf/04-m2611', .7, 'Planta libre de oficinas de Sadia-BRF, proyecto de oficinas realizado por PZ Design'], ['pesco-edificio-comercial/03-m2611', .78, 'Edificio comercial de Pesco, proyecto de oficinas realizado por PZ Design'], ['kupfer-2/05-m2611', .5, 'Edificio comercial de Küpfer, proyecto de oficinas realizado por PZ Design']];
const out = [];
fs.mkdirSync('public/img/portada-n', { recursive: true });
for (const [k, x, alt] of heroe) { const f = `public/img/proyectos/${k}.jpg`; const bytes = await (await neutra(f)).toBuffer(); const h = crypto.createHash('sha1').update(bytes).digest('hex').slice(0, 8); const slug = k.split('/')[0];
  const tam = {}; for (const w of [768, 1280, 1920]) { const n = `/img/portada-n/${slug}-${w}-${h}.webp`; const i = await sharp(bytes).resize({ width: w }).sharpen({ sigma: .6 }).webp({ quality: 78, effort: 5 }).toFile('public' + n); tam[w] = { n, h: i.height }; }
  const meta = await sharp(bytes).metadata(); const rec = Math.min(meta.width, Math.round(meta.height * .75)); const izq = Math.round(Math.min(Math.max(meta.width * x - rec / 2, 0), meta.width - rec));
  const movil = `/img/portada-n/${slug}-movil-${h}.webp`; await sharp(bytes).extract({ left: izq, top: 0, width: rec, height: meta.height }).resize({ width: 768, height: 1024, fit: 'cover' }).webp({ quality: 76, effort: 5 }).toFile('public' + movil);
  out.push({ alt, movil, src: tam[1920].n, alto: tam[1920].h, srcset: [768, 1280, 1920].map(w => `${tam[w].n} ${w}w`).join(', ') }); }
fs.writeFileSync('src/robert/heroe.json', JSON.stringify(out, null, 1) + '\n');
console.log(usadas.length, 'fotos neutras ·', out.length, 'fotos de héroe');
