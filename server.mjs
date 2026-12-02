// Servidor de producción para Replit (Autoscale). Sirve el sitio estático de dist/ y responde las redirecciones de
// src/data/redirecciones.json como 301 reales: el despliegue «Static» de Replit solo hace reescrituras internas.
// Sin dependencias: solo Node.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const DIST = path.resolve('dist')
const PUERTO = Number(process.env.PORT) || 3000
const redirecciones = JSON.parse(fs.readFileSync('src/data/redirecciones.json', 'utf8'))
const destino = new Map()
for (const [desde, hacia] of Object.entries(redirecciones)) {
  destino.set(desde, hacia)
  if (desde.length > 1 && desde.endsWith('/')) destino.set(desde.slice(0, -1), hacia)
}
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.pdf': 'application/pdf', '.webmanifest': 'application/manifest+json' }
const COMPRIMIBLE = /^(text\/|application\/(json|xml|manifest))|image\/svg/

const archivo = (ruta) => { try { const s = fs.statSync(ruta); return s.isFile() ? ruta : null } catch { return null } }

function enviar(req, res, ruta, estado = 200) {
  const tipo = TIPOS[path.extname(ruta).toLowerCase()] ?? 'application/octet-stream'
  // HTML siempre fresco; lo demás (archivos con nombre nuevo al cambiar) se guarda 1 año.
  const cache = tipo.startsWith('text/html') ? 'public, max-age=0, must-revalidate' : 'public, max-age=31536000, immutable'
  const cabeceras = { 'Content-Type': tipo, 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff' }
  const gzip = COMPRIMIBLE.test(tipo) && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')
  if (gzip) { cabeceras['Content-Encoding'] = 'gzip'; cabeceras.Vary = 'Accept-Encoding' }
  res.writeHead(estado, cabeceras)
  if (req.method === 'HEAD') return res.end()
  const flujo = fs.createReadStream(ruta)
  ;(gzip ? flujo.pipe(zlib.createGzip()) : flujo).pipe(res)
}

const redirigir = (res, hacia) => { res.writeHead(301, { Location: hacia, 'Cache-Control': 'public, max-age=3600' }); res.end() }

// Host canónico sin www: se mira x-forwarded-host (Replit va detrás de un proxy) y luego host, sin puerto.
const hostDe = (req) => String(req.headers['x-forwarded-host'] ?? req.headers.host ?? '').split(',')[0].trim().toLowerCase().replace(/:\d+$/, '')

http.createServer((req, res) => {
  if (hostDe(req) === 'www.pzdesign.cl') return redirigir(res, 'https://pzdesign.cl' + req.url)
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end() }
  const url = new URL(req.url, 'http://x')
  let p
  try { p = decodeURIComponent(url.pathname) } catch { res.writeHead(400); return res.end() }
  const q = url.search
  if (destino.has(p)) return redirigir(res, destino.get(p) + q)
  const ruta = path.join(DIST, p)
  if (!ruta.startsWith(DIST)) { res.writeHead(400); return res.end() }
  const directo = archivo(ruta)
  if (directo && !p.endsWith('/')) return enviar(req, res, directo)
  const indice = archivo(path.join(ruta, 'index.html'))
  // El sitio usa barra final (trailingSlash: 'always'): /pagina → /pagina/ con 301.
  if (indice && !p.endsWith('/')) return redirigir(res, p + '/' + q)
  if (indice) return enviar(req, res, indice)
  const noEncontrado = archivo(path.join(DIST, '404.html'))
  if (noEncontrado) return enviar(req, res, noEncontrado, 404)
  res.writeHead(404); res.end('No encontrado')
}).listen(PUERTO, '0.0.0.0', () => console.log(`PZ Design en el puerto ${PUERTO} · ${destino.size} reglas de redirección`))
