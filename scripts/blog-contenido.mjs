import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
// Misma fuente Markdown que la colección; el sitemap nunca mantiene una lista paralela.
export function leerBlog() {
  return readdirSync(new URL('../src/content/blog/', import.meta.url)).filter(f=>f.endsWith('.md')).map(file=>{
    const source=readFileSync(new URL(`../src/content/blog/${file}`,import.meta.url),'utf8');
    const [,frontmatter,body]=source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)??[];
    if(!frontmatter)throw new Error(`Frontmatter inválido: ${file}`);
    return {id:file.slice(0,-3),data:parse(frontmatter),body};
  }).sort((a,b)=>a.data.orden-b.data.orden);
}
