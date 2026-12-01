// Retoque LOCAL de luz de la recepción de Sadia-BRF para «Del plano a la obra» (1-dic): misma foto real, solo
// balance neutro + curva que levanta sombras y medios + contraste local suave + nitidez. Nada se agrega ni se quita.
import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
const src = 'public/img/proyectos/sadia-brf/06.jpg';
const st = await sharp(src).stats(); const [r, g, b] = st.channels.map(c => c.mean); const m = (r + g + b) / 3; const k = 0.6;
const { data, info } = await sharp(src).linear([1 + (m / r - 1) * k, 1 + (m / g - 1) * k, 1 + (m / b - 1) * k], [0, 0, 0]).raw().toBuffer({ resolveWithObject: true });
const lut = new Uint8Array(256); for (let x = 0; x < 256; x++) lut[x] = Math.round(Math.pow(x / 255, 0.72) * 255);
for (let i = 0; i < data.length; i++) data[i] = lut[data[i]];
const buf = await sharp(data, { raw: info }).clahe({ width: 128, height: 128, maxSlope: 2 }).modulate({ saturation: 0.97 }).sharpen({ sigma: 0.8, m1: 0.5, m2: 1.6 }).png().toBuffer();
const h = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8);
const reg = JSON.parse(fs.readFileSync('src/data/imagenes.json', 'utf8'));
for (const w of [960, 1600, 2400]) { const n = `/img/servicios-n/plano-luz-${w}-${h}.webp`; const i = await sharp(buf).resize({ width: w }).webp({ quality: 82, effort: 5 }).toFile('public' + n); reg[n] = { width: i.width, height: i.height }; console.log(n, i.width, i.height); }
fs.writeFileSync('src/data/imagenes.json', JSON.stringify(reg, null, 2) + '\n');
