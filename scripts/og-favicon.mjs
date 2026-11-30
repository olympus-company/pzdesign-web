// Favicon (svg, ico, apple-touch) e imagen para compartir (og:image 1200×630) de cada página.
// Proyectos: su foto. Productos: su foto sobre blanco. Resto: imagen genérica de marca. Uso: node scripts/og-favicon.mjs
// Los nombres llevan hash del contenido (caché de 1 año en /public).
import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
const leer = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const proyectos = leer('src/data/proyectos.json');
const catalogo = leer('src/data/catalogo.json').filter(p => !p.pendiente && p.visible !== false);
const firma = fs.readFileSync('public/img/marca/firma-pz.svg', 'utf8');
const trazos = firma.replace(/^[\s\S]*?<g/, '<g').replace(/<\/svg>\s*$/, '');
const hash = b => crypto.createHash('sha1').update(b).digest('hex').slice(0, 8);
const tinta = '#2E2420', fondo = '#F3EFE9';

// Favicon: la firma PZ en tinta sobre hueso, cuadrada.
const favSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="${fondo}"/><svg x="5" y="9" width="54" height="46" viewBox="120 300 920 700">${trazos.replace(/currentColor/g, tinta)}</svg></svg>`;
fs.writeFileSync('public/favicon.svg', favSvg);
const png = n => sharp(Buffer.from(favSvg), { density: 72 * n / 64 * 4 }).resize(n, n).png().toBuffer();
fs.writeFileSync('public/apple-touch-icon.png', await png(180));
// .ico con PNG embebidos (16, 32, 48): cabecera + directorio + imágenes.
const tam = [16, 32, 48], imgs = await Promise.all(tam.map(png));
const cab = Buffer.alloc(6 + 16 * tam.length); cab.writeUInt16LE(0, 0); cab.writeUInt16LE(1, 2); cab.writeUInt16LE(tam.length, 4);
let off = cab.length;
tam.forEach((n, i) => { const e = 6 + 16 * i; cab.writeUInt8(n, e); cab.writeUInt8(n, e + 1); cab.writeUInt16LE(1, e + 4); cab.writeUInt16LE(32, e + 6); cab.writeUInt32LE(imgs[i].length, e + 8); cab.writeUInt32LE(off, e + 12); off += imgs[i].length; });
fs.writeFileSync('public/favicon.ico', Buffer.concat([cab, ...imgs]));

// og:image: foto + pestaña blanca con la firma abajo a la izquierda.
const pestana = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect x="48" y="490" width="200" height="96" rx="6" fill="#FFFFFF"/><svg x="70" y="500" width="156" height="76" viewBox="120 300 920 700">${trazos.replace(/currentColor/g, tinta)}</svg></svg>`);
fs.mkdirSync('public/og', { recursive: true });
const mapa = {};
const guardar = async (clave, base) => { const buf = await sharp(base).composite([{ input: pestana }]).jpeg({ quality: 80, mozjpeg: true }).toBuffer(); const nombre = `/og/${clave}-${hash(buf)}.jpg`; fs.writeFileSync('public' + nombre, buf); return nombre; };
const foto = src => sharp('public' + src).resize(1200, 630, { fit: 'cover', position: 'attention' }).toBuffer();
mapa['*'] = await guardar('pz-design', await foto('/img/proyectos/pesco-edificio-comercial/03-m2611.jpg'));
for (const p of proyectos) mapa[`/proyectos/${p.slug}/`] = await guardar(`proyecto-${p.slug}`, await foto(p.imagen));
for (const p of catalogo) {
  const prod = await sharp('public' + p.imagen).resize(900, 520, { fit: 'inside' }).toBuffer();
  const base = await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#FFFFFF' } }).composite([{ input: prod, gravity: 'center' }]).png().toBuffer();
  mapa[`/mobiliario-de-oficina/${p.slug}/`] = await guardar(`producto-${p.slug}`, base);
}
fs.writeFileSync('src/data/og.json', JSON.stringify(mapa, null, 1) + '\n');
console.log(Object.keys(mapa).length, 'imágenes og');
