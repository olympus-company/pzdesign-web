// Lista de cotización: vive en el navegador (localStorage), sin precios. Termina en un mensaje a Paola (WhatsApp o correo), no en un pago.
export interface Linea { slug: string; modelo: string; imagen: string; cantidad: number }
const CLAVE = 'pz-cotizacion';
export const leer = (): Linea[] => { try { return JSON.parse(localStorage.getItem(CLAVE) ?? '[]'); } catch { return []; } };
export const guardar = (l: Linea[]) => { try { localStorage.setItem(CLAVE, JSON.stringify(l)); } catch { /* sin almacenamiento: la lista vive solo en esta página */ } document.dispatchEvent(new CustomEvent('cotizacion')); };
export const agregar = (x: Omit<Linea, 'cantidad'>, cantidad = 1) => { const l = leer(); const i = l.findIndex((y) => y.slug === x.slug); if (i >= 0) l[i].cantidad += cantidad; else l.push({ ...x, cantidad }); guardar(l); };
export const unidades = () => leer().reduce((a, x) => a + x.cantidad, 0);
export interface Datos { nombre: string; empresa: string; correo: string; telefono: string; comuna: string; fecha: string; comentario: string }
/** Texto del pedido que recibe Paola: productos con cantidad y los datos de contacto. */
export const mensaje = (l: Linea[], d: Datos) => [
  'Hola Paola, quiero una cotización de PZ Design.',
  '',
  'Productos:',
  ...l.map((x) => `- ${x.cantidad} × ${x.modelo}`),
  '',
  `Nombre: ${d.nombre}`,
  d.empresa ? `Empresa: ${d.empresa}` : null,
  `Correo: ${d.correo}`,
  `Teléfono: ${d.telefono}`,
  `Comuna: ${d.comuna}`,
  d.fecha ? `Fecha estimada: ${d.fecha.split("-").reverse().join("-")}` : null,
  d.comentario ? `Comentario: ${d.comentario}` : null,
].filter((x) => x !== null).join('\n');
