import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readFileSync } from 'node:fs';
import react from '@astrojs/react';
import { loadEnv } from 'vite';
import { leerBlog } from './scripts/blog-contenido.mjs';
const lanzado = (process.env.PUBLIC_LANZADO ?? loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), 'PUBLIC_').PUBLIC_LANZADO) === 'true';
const blog = leerBlog();
const hayPublicados = blog.some(a=>a.data.borrador===false);
const blogPorRuta = new Map(blog.map(a=>[`/blog/${a.id}/`,a.data]));
const negocio = JSON.parse(readFileSync(new URL('./src/data/negocio.json', import.meta.url)));
const redirecciones = JSON.parse(readFileSync(new URL('./src/data/redirecciones.json', import.meta.url)));
export default defineConfig({
  site: negocio.web,
  trailingSlash: 'always',
  output: 'static',
  experimental: { redirectPage: true },
  redirects: Object.fromEntries(Object.entries(redirecciones).map(([from, destination]) => [from, { destination, status: 301 }])),
  integrations: [sitemap({
    filter: (page) => {
      const ruta = new URL(page).pathname;
      if (ruta.startsWith('/blog/')) return lanzado && ((ruta === '/blog/' && hayPublicados) || blogPorRuta.get(ruta)?.borrador === false);
      return !Object.hasOwn(redirecciones, ruta) && !['/404/', '/404.html', '/3xx/'].includes(ruta);
    },
    serialize: (item) => {
      const articulo = blogPorRuta.get(new URL(item.url).pathname);
      if (articulo) item.lastmod = new Date(articulo.actualizado).toISOString();
      return item;
    },
  }), react()],
});