// Foto de «Del plano a la obra» (30-nov): recepción de Sadia-BRF retocada con ChatGPT por decisión de Patricio
// (original: public/img/proyectos/sadia-brf/06.jpg) y escalada con Real-ESRGAN x4. En las letras chicas del letrero
// se usa el escalado simple, que no las ensucia. Uso: node scripts/robert-plano-foto.mjs <carpeta salida del pedido>
import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
const dir = process.argv[2];
const base = await sharp(`${dir}/sin-persona-x4.png`).resize({ width: 2400 }).png().toBuffer();
const simple = await sharp(`${dir}/sin-persona-4x5.png`).resize({ width: 2400, kernel: 'lanczos3' }).sharpen({ sigma: 0.7 }).png().toBuffer();
const z = { left: 912, top: 276, width: 262, height: 90 };
const mascara = Buffer.from(`<svg width="${z.width}" height="${z.height}"><filter id="f"><feGaussianBlur stdDeviation="5"/></filter><rect x="12" y="12" width="${z.width - 24}" height="${z.height - 24}" fill="#fff" filter="url(#f)"/></svg>`);
const parche = await sharp(simple).extract(z).ensureAlpha().composite([{ input: mascara, blend: 'dest-in' }]).png().toBuffer();
const buf = await sharp(base).composite([{ input: parche, left: z.left, top: z.top }]).png().toBuffer();
const h = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8);
const reg = JSON.parse(fs.readFileSync('src/data/imagenes.json', 'utf8'));
for (const k of Object.keys(reg)) if (k.includes('/servicios-n/plano-')) delete reg[k];
for (const w of [960, 1600, 2400]) { const n = `/img/servicios-n/plano-brf-${w}-${h}.webp`; const i = await sharp(buf).resize({ width: w }).webp({ quality: 82, effort: 5 }).toFile('public' + n); reg[n] = { width: i.width, height: i.height }; console.log(n, i.width, i.height, Math.round(i.size / 1024) + 'KB'); }
fs.writeFileSync('src/data/imagenes.json', JSON.stringify(reg, null, 2) + '\n');
