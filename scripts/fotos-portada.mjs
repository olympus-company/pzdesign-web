// Genera los tamaños WebP de la foto del héroe a partir de src/data/fotos-portada.json (clave «heroe»).
// Uso: npm run fotos. Cambiar la foto = editar el JSON y correr este comando. El nombre lleva un hash del archivo (caché de 1 año).
// Nunca agranda: si la foto fuente es más chica que un ancho pedido, ese tamaño se omite y el mayor es el ancho real.
import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
const datos = JSON.parse(fs.readFileSync('src/data/fotos-portada.json', 'utf8'));
const fuente = datos.heroe;
const bytes = fs.readFileSync(`public${fuente}`);
const meta = await sharp(bytes).metadata();
const hash = crypto.createHash('sha1').update(bytes).digest('hex').slice(0, 8);
const anchos = [...new Set([768, 1280, 1920].filter(w => w < meta.width).concat(Math.min(meta.width, 1920)))].sort((a, b) => a - b);
const imagenes = JSON.parse(fs.readFileSync('src/data/imagenes.json', 'utf8'));
fs.mkdirSync('public/img/portada', { recursive: true });
for (const f of fs.readdirSync('public/img/portada')) if (f.startsWith('heroe-') && !f.includes(hash)) console.log(`aviso: queda un archivo anterior sin usar: ${f}`);
const salidas = [];
for (const w of anchos) {
  const nombre = `heroe-${w}-${hash}.webp`;
  const info = await sharp(bytes).resize({ width: w, withoutEnlargement: true }).webp({ quality: 78, effort: 5 }).toFile(`public/img/portada/${nombre}`);
  imagenes[`/img/portada/${nombre}`] = { width: info.width, height: info.height };
  salidas.push({ url: `/img/portada/${nombre}`, width: info.width, height: info.height, kb: Math.round(info.size / 1024) });
}
const mayor = salidas.at(-1);
const gen = { heroe: { fuente, src: mayor.url, width: mayor.width, height: mayor.height, srcset: salidas.map(s => `${s.url} ${s.width}w`).join(', '), anchoMax: mayor.width } };
fs.writeFileSync('src/data/fotos-portada-gen.json', JSON.stringify(gen, null, 2) + '\n');
fs.writeFileSync('src/data/imagenes.json', JSON.stringify(imagenes, null, 2) + '\n');
console.log(salidas.map(s => `${s.url} ${s.width}x${s.height} ${s.kb} KB`).join('\n'));
