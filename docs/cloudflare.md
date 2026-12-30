# PZ Design en Cloudflare

Preparación para salir de Replit. **La web sigue en Replit y el dominio no se ha movido.** Cambia solo con el OK de Bernardo y de Patricio, con fecha y hora avisadas.

## Generar la versión final
```sh
PUBLIC_LANZADO=true npm run build   # sin esto sale oculta para Google. PUBLIC_TIENDA sigue apagado.
npm run cloudflare                  # agrega redirecciones, caché y configuración
npx wrangler deploy
```
Copia oculta para revisar: `npm run cloudflare -- --prueba`. Queda en https://pzdesign-prueba.pzdesign-web.workers.dev

## Caché
| Archivos | Tiempo |
|---|---|
| Páginas, sitemap y robots | Se revisan en cada visita |
| Con huella en el nombre (`_astro`) y letras | 1 año |
| Imágenes, fichas PDF e íconos | 30 días |
| CSS y JS sin huella (`/robert/`) | 1 hora |

Todos llevan `X-Content-Type-Options: nosniff`.

## Antes de mover el dominio
- [ ] Medición del 5 de enero terminada
- [ ] Copia completa de la Zona DNS de SiteGround: MX, SPF, DKIM, DMARC, verificaciones y subdominios. Los de correo, en «solo DNS»
- [ ] Correo probado de ida y vuelta, antes y después
- [ ] Regla de redirección en Cloudflare: `www.pzdesign.cl` a `https://pzdesign.cl`, 301, conservando ruta y parámetros. No se hace con `_redirects`
- [ ] Versión final sin `noindex`; `robots.txt` declara `/sitemap-index.xml`
- [ ] Contacto real por WhatsApp y Analytics probados
- [ ] Velocidad con el dominio definitivo y carga completa en celular. Si sigue más lenta que Replit, se conversa antes de apagarlo
- [ ] Replit encendido 30 días

Volver atrás: en NIC Chile, reponer `ns1.siteground.net` y `ns2.siteground.net`.
