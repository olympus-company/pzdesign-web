// Miniaturas de la portada v6, hechas solo con fotos aprobadas (-m2611):
//  · mini/<proyecto>/<foto>  (960 px) para la lista de proyectos, si todavía no existe;
//  · pie/<proyecto>/<foto>   (480 px) para las fotos chicas de los pasos y de la frase.
// Uso: node scripts/miniaturas-v6.mjs
import fs from 'node:fs';
import sharp from 'sharp';
const imagenes = JSON.parse(fs.readFileSync('src/data/imagenes.json', 'utf8'));
const proy = JSON.parse(fs.readFileSync('src/data/proyectos.json', 'utf8'));
const fotos = JSON.parse(fs.readFileSync('src/data/fotos-portada.json', 'utf8'));
const lista = fotos.portada.map((sl) => fotos.fotoProyecto[sl] ?? proy.find((p) => p.slug === sl).imagen);
const pies = ['/img/proyectos/pesco-edificio-comercial/03-m2611.jpg', '/img/proyectos/kupfer-2/01-m2611.jpg', '/img/proyectos/chile-food-oficinas/03-m2611.jpg', '/img/proyectos/sadia-brf/01-m2611.jpg', '/img/proyectos/radio-40-principales/01-m2611.jpg', '/img/proyectos/pesco-casino/01-m2611.jpg'];
const hacer = async (fuente, carpeta, ancho) => {
  if (!fuente.includes('-m2611')) throw new Error(`Foto no aprobada: ${fuente}`);
  const [, , , slug, archivo] = fuente.split('/');
  const dest = `/img/proyectos/${carpeta}/${slug}/${archivo}`;
  if (!fs.existsSync(`public${dest}`)) {
    fs.mkdirSync(`public/img/proyectos/${carpeta}/${slug}`, { recursive: true });
    await sharp(`public${fuente}`).resize({ width: ancho, withoutEnlargement: true }).jpeg({ quality: 80, mozjpeg: true }).toFile(`public${dest}`);
    console.log('creada', dest);
  }
  const m = await sharp(`public${dest}`).metadata();
  imagenes[dest] = { width: m.width, height: m.height };
};
for (const f of lista) await hacer(f, 'mini', 960);
for (const f of pies) await hacer(f, 'pie', 480);
fs.writeFileSync('src/data/imagenes.json', JSON.stringify(imagenes, null, 2) + '\n');
