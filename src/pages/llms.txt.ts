import { lanzado } from '../lib/lanzamiento';
import { negocio, direccion, absoluto } from '../lib/negocio';
import servicios from '../data/servicios.json';

// Resumen para asistentes de IA. Solo con el sitio lanzado: en la vista previa no se anuncia nada.
// La frase es la de la descripción de la portada; los títulos son los de cada página.
const enlaces: [string, string][] = [
  ...servicios.map((s): [string, string] => [s.titulo, `/${s.slug}/`]),
  ['Mobiliario de oficina y cabinas acústicas', '/mobiliario-de-oficina/'],
  ['Proyectos de oficinas, radios y locales', '/proyectos/'],
  ['Paola Zaid, diseñadora industrial', '/paola-zaid/'],
  ['Cómo trabajamos: del diseño a la entrega', '/como-trabajamos/'],
  ['Contacto y cotizaciones para tu empresa', '/contacto/'],
  ['Mi cotización de mobiliario', '/cotizacion/'],
];

const texto = lanzado
  ? `# ${negocio.nombre}

> Diseñamos y habilitamos oficinas, radios y locales comerciales en Santiago.

- Dirección: ${direccion}
- Teléfono: ${negocio.telefono}
- Correo: ${negocio.correo}
- Web: ${negocio.web}

## Páginas principales

${enlaces.map(([titulo, ruta]) => `- [${titulo}](${absoluto(ruta)})`).join('\n')}
`
  : `# ${negocio.nombre}\n\nSitio en preparación.\n`;

export const GET = () => new Response(texto, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
