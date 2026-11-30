// Genera los WebP del héroe de la portada a partir de src/data/fotos-portada.json (clave «heroeSlides»).
// Uso: npm run fotos. Cambiar una foto = editar el JSON y correr este comando. El nombre lleva un hash del archivo (caché de 1 año).
// Las fotos aprobadas miden menos de 1920 px: el tamaño de 1920 se agranda con lanczos3 (nítido y sin halos); los chicos se reducen.
// Cada foto tiene además un recorte vertical 4:5 centrado en su enfoque para el celular.
import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
const datos = JSON.parse(fs.readFileSync('src/data/fotos-portada.json', 'utf8'));
const imagenes = JSON.parse(fs.readFileSync('src/data/imagenes.json', 'utf8'));
fs.mkdirSync('public/img/portada', { recursive: true });
const slides = [];
for (const s of datos.heroeSlides) {
  if (!s.fuente.includes('-m2611')) throw new Error(`Foto no aprobada (sin -m2611): ${s.fuente}`);
  const bytes = fs.readFileSync(`public${s.fuente}`);
  const meta = await sharp(bytes).metadata();
  const hash = crypto.createHash('sha1').update(bytes).digest('hex').slice(0, 8);
  const slug = s.fuente.split('/')[3];
  const [px, py] = s.enfoque.split(' ').map((v) => parseFloat(v) / 100);
  const salidas = [];
  for (const w of [768, 1280, 1920]) {
    const nombre = `heroe-${slug}-${w}-${hash}.webp`;
    const info = await sharp(bytes).resize({ width: w, kernel: 'lanczos3' }).webp({ quality: 78, effort: 5 }).toFile(`public/img/portada/${nombre}`);
    imagenes[`/img/portada/${nombre}`] = { width: info.width, height: info.height };
    salidas.push({ url: `/img/portada/${nombre}`, width: info.width, height: info.height, kb: Math.round(info.size / 1024) });
  }
  const mayor = salidas.at(-1);
  const ancho = Math.min(meta.width, Math.round(meta.height * 0.8));
  const izq = Math.round(Math.min(Math.max(meta.width * px - ancho / 2, 0), meta.width - ancho));
  const nombreMovil = `heroe-${slug}-movil-${hash}.webp`;
  const im = await sharp(bytes).extract({ left: izq, top: 0, width: ancho, height: meta.height }).resize({ width: 768, kernel: 'lanczos3' }).webp({ quality: 76, effort: 5 }).toFile(`public/img/portada/${nombreMovil}`);
  imagenes[`/img/portada/${nombreMovil}`] = { width: im.width, height: im.height };
  salidas.push({ url: `/img/portada/${nombreMovil}`, width: im.width, height: im.height, kb: Math.round(im.size / 1024) });
  slides.push({ fuente: s.fuente, enfoque: s.enfoque, fuenteAncho: meta.width, src: mayor.url, width: mayor.width, height: mayor.height, srcset: salidas.slice(0, 3).map((o) => `${o.url} ${o.width}w`).join(', '), movil: { src: `/img/portada/${nombreMovil}`, width: im.width, height: im.height } });
  console.log(`${slug} (fuente ${meta.width}x${meta.height})\n` + salidas.map((o) => `  ${o.url} ${o.width}x${o.height} ${o.kb} KB`).join('\n'));
}
fs.writeFileSync('src/data/fotos-portada-gen.json', JSON.stringify({ heroeSlides: slides }, null, 2) + '\n');
fs.writeFileSync('src/data/imagenes.json', JSON.stringify(imagenes, null, 2) + '\n');
