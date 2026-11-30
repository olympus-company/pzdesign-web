import { getCollection } from 'astro:content';
import { lanzado } from './lanzamiento';
export const articulosBlog = async () => (await getCollection('blog', ({data}) => !lanzado || !data.borrador)).sort((a,b)=>a.data.orden-b.data.orden);
export const fechaBlog = (fecha: Date) => new Intl.DateTimeFormat('es-CL', { day:'numeric', month:'long', year:'numeric', timeZone:'UTC' }).format(fecha);
export const minutosBlog = (body = '') => Math.max(1, Math.ceil(body.replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/<[^>]*>/g,'').split(/\s+/).filter(Boolean).length/200));
