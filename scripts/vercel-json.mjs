// Genera vercel.json desde src/data/redirecciones.json: cada redirección del sitio viejo sale como 301 real en Vercel
// (las páginas HTML de Astro con refresco responden 200 y no traspasan el posicionamiento).
import fs from 'node:fs'
const red = JSON.parse(fs.readFileSync(new URL('../src/data/redirecciones.json', import.meta.url), 'utf8'))
const sinBarra = (r) => (r.length > 1 && r.endsWith('/') ? r.slice(0, -1) : r)
const redirects = Object.entries(red).flatMap(([source, destination]) => {
  const variantes = [...new Set([source, sinBarra(source)])]
  return variantes.map((s) => ({ source: s, destination, statusCode: 301 }))
})
fs.writeFileSync(new URL('../vercel.json', import.meta.url), JSON.stringify({ trailingSlash: true, redirects }, null, 2) + '\n')
console.log(`vercel.json: ${Object.keys(red).length} redirecciones (${redirects.length} reglas con y sin barra final)`)
