// Deja lista para Cloudflare una web de páginas fijas ya construida.
// Uso, parado en la web: node <ruta>/preparar-cloudflare.mjs <nombre> [redirecciones.json] [--carpeta=dist] [--prueba]
// --prueba: copia oculta para los buscadores y que no suma visitas a Analytics. Sin eso, queda como versión final.
import fs from 'node:fs';
import path from 'node:path';
const args = process.argv.slice(2), prueba = args.includes('--prueba');
const [nombre, archivo] = args.filter((a) => !a.startsWith('--'));
const carpeta = args.find((a) => a.startsWith('--carpeta='))?.slice(10) ?? 'dist';
if (!nombre || !fs.existsSync(`${carpeta}/index.html`)) { console.error('Falta el nombre, o no hay index.html en la carpeta'); process.exit(1); }
const reglas = new Map();
for (const [desde, hacia] of Object.entries(archivo ? JSON.parse(fs.readFileSync(archivo, 'utf8')) : {})) {
  reglas.set(desde, hacia);
  if (desde.length > 1 && desde.endsWith('/')) reglas.set(desde.slice(0, -1), hacia);
}
// /pagina pasa a /pagina/ con 301, igual que en Replit.
(function recorrer(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) if (e.isDirectory()) {
    const q = path.join(dir, e.name);
    if (fs.existsSync(path.join(q, 'index.html'))) {
      const u = '/' + path.relative(carpeta, q).split(path.sep).map(encodeURIComponent).join('/');
      if (!reglas.has(u)) reglas.set(u, u + '/');
    }
    recorrer(q);
  }
})(carpeta);
fs.writeFileSync(`${carpeta}/_redirects`, [...reglas].map(([a, b]) => `${a} ${b} 301`).join('\n') + '\n');

// Encabezados generales y caché sin solapar reglas.
const bloques = ["/*\n  X-Content-Type-Options: nosniff" + (prueba ? "\n  X-Robots-Tag: noindex, nofollow\n  Content-Security-Policy: script-src 'self' 'unsafe-inline'" : '')];
const cache = new Map();
const codificar = (s) => encodeURIComponent(s).replaceAll('*', '%2A');
(function recorrer(dir, primera = '') {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const q = path.join(dir, e.name);
    const ruta = '/' + codificar(e.name);
    if (e.isDirectory()) {
      if (!primera && ['_astro', 'assets', 'fonts'].includes(e.name)) {
        cache.set(`${ruta}/*`, 'public, max-age=31536000, immutable');
      } else recorrer(q, primera || ruta);
    } else if (e.isFile()) {
      if (!primera && (e.name.startsWith('.') || ['_headers', '_redirects'].includes(e.name))) continue;
      const ext = path.extname(e.name);
      if (/^\.(html|xml|txt|json)$/i.test(ext)) continue;
      // Sin extensión se usa la ruta exacta para evitar solapamientos.
      const patron = primera && ext ? `${primera}/*${codificar(ext)}` : '/' + path.relative(carpeta, q).split(path.sep).map(codificar).join('/');
      cache.set(patron, /\.(css|js)$/i.test(ext) ? 'public, max-age=3600' : 'public, max-age=2592000');
    }
  }
})(carpeta);
for (const [ruta, valor] of cache) bloques.push(`${ruta}\n  Cache-Control: ${valor}`);
if (bloques.length > 100) { console.error(`_headers tiene ${bloques.length} bloques y Cloudflare permite como máximo 100`); process.exit(1); }
fs.writeFileSync(`${carpeta}/_headers`, bloques.join('\n') + '\n');
fs.writeFileSync('wrangler.jsonc', JSON.stringify({
  name: nombre + (prueba ? '-prueba' : ''), compatibility_date: '2026-12-01',
  workers_dev: prueba, preview_urls: false, // La versión final solo se ve en el dominio propio.
  assets: { directory: `./${carpeta}`, html_handling: 'force-trailing-slash', not_found_handling: '404-page' },
}, null, 2) + '\n');
console.log(`${reglas.size} redirecciones · ${prueba ? 'copia oculta para buscadores' : 'versión final'}`);