import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    titulo: z.string().min(1).max(60).refine(v => !v.endsWith('.'), 'Sin punto final'),
    descripcion: z.string().min(120).max(160),
    respuesta: z.string().refine(v => { const n=v.trim().split(/\s+/).length; return n>=40 && n<=60; }, 'Entre 40 y 60 palabras'),
    publicado: z.coerce.date(), actualizado: z.coerce.date(),
    autora: z.literal('paola-zaid').default('paola-zaid'),
    tema: z.enum(['Planificación', 'Diseño', 'Normativa', 'Entrega']),
    orden: z.number().int().positive(),
    imagen: z.string().startsWith('/blog/'), imagen_alt: z.string().min(13), imagen_credito: z.string().min(1),
    faq: z.array(z.object({ pregunta: z.string().min(1), respuesta: z.string().min(1) })).min(2),
    fuentes: z.array(z.object({ nombre: z.string().min(1), url: z.url() })).min(2),
    borrador: z.boolean(),
  }).refine(v => v.actualizado >= v.publicado, 'Actualización anterior a publicación'),
});
export const collections = { blog };
