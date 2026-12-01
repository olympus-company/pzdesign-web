// Fotos de «Lo que hacemos» y de «Del plano a la obra» (1-dic): la mayor resolución real de cada proyecto,
// balance neutro + contraste suave, a webp con nombre por hash (caché de 1 año). Solo fotos reales de PZ.
import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
const trata = async (src, k) => { const st = await sharp(src).stats(); const [r, g, b] = st.channels.map(c => c.mean); const m = (r + g + b) / 3;
  return sharp(src).linear([1 + (m / r - 1) * k, 1 + (m / g - 1) * k, 1 + (m / b - 1) * k], [0, 0, 0]).linear(1.07, -8).modulate({ saturation: 0.9 }).toBuffer(); };
const fotos = { oficinas: ['sadia-brf/02', .5], interior: ['kupfer-2/05-m2611', .6], radios: ['radio-40-principales/01-m2611', .3], locales: ['la-folie/01', .3], plano: ['sadia-brf/06', .6] };
const reg = JSON.parse(fs.readFileSync('src/data/imagenes.json', 'utf8')); const out = {};
fs.mkdirSync('public/img/servicios-n', { recursive: true });
for (const [clave, [rel, k]] of Object.entries(fotos)) {
  const buf = await trata(`public/img/proyectos/${rel}.jpg`, k); const h = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8);
  const meta = await sharp(buf).metadata(); out[clave] = {};
  for (const w0 of (clave === 'plano' ? [960, 1600, 2400] : [800, 2000])) { const w = Math.min(w0, meta.width); if (Object.values(out[clave]).some(n => n.includes(`-${w}-`))) continue;
    const n = `/img/servicios-n/${clave}-${w}-${h}.webp`; const i = await sharp(buf).resize({ width: w }).sharpen({ sigma: .5 }).webp({ quality: 80, effort: 5 }).toFile('public' + n);
    out[clave][w] = n; reg[n] = { width: i.width, height: i.height }; }
}
fs.writeFileSync('src/data/imagenes.json', JSON.stringify(reg, null, 2) + '\n');
console.log(JSON.stringify(out, null, 1));
