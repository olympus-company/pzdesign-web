// Planta de oficina isométrica de la portada («Lo que hacemos, de principio a fin»).
// Se dibuja en SVG al compilar: cada pieza lleva data-e = paso en que aparece (0 a 6) y la hoja v6.css decide qué se ve según data-p.
// Geometría: x hacia la derecha-abajo, y hacia la izquierda-abajo, z hacia arriba. La cámara mira desde +x +y +z,
// así que las dos paredes del fondo (y = 0 y x = 0) dejan ver el interior. Estilo plano: sin degradados ni sombras, contornos finos.
const C = Math.cos(Math.PI / 6);
const K = 34; // px por unidad
const OX = 14.2 * C * K + 14;
const OY = 5.5 * K + 16;
type V = [number, number, number];
const P = ([x, y, z]: V) => [OX + (x - y) * C * K, OY + (x + y) * 0.5 * K - z * K] as const;
const f = (n: number) => (Math.round(n * 10) / 10).toString();
const pts = (vs: V[]) => vs.map((v) => P(v).map(f).join(',')).join(' ');
const poly = (vs: V[], cls: string, extra = '') => `<polygon class="${cls}" points="${pts(vs)}"${extra}/>`;

interface Caja { x0: number; y0: number; x1: number; y1: number; z0: number; z1: number }
interface Pieza extends Caja { id: string; e: number; svg: string }

/** Las tres caras visibles de una caja: arriba, la que mira a +y (izquierda en pantalla) y la que mira a +x (derecha en pantalla). */
const caras = (b: Caja, cls: [string, string, string], extra = '') => {
  const { x0, y0, x1, y1, z0, z1 } = b;
  return (
    poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], cls[0], extra) +
    poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], cls[1], extra) +
    poly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], cls[2], extra)
  );
};
const caja = (id: string, e: number, b: Caja, cls: [string, string, string], extra = ''): Pieza => ({ id, e, ...b, svg: caras(b, cls, extra) });
const cb = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Caja => ({ x0, y0, z0, x1, y1, z1 });

/** Orden de pintado: una caja A va detrás de B si queda entera hacia atrás en algún eje (x, y o z menores). Orden topológico, empate por profundidad. */
const ordenar = (ps: Pieza[]) => {
  const E = 1e-6;
  const detras = (a: Pieza, b: Pieza) => a.x1 <= b.x0 + E || a.y1 <= b.y0 + E || a.z1 <= b.z0 + E;
  const aristas = ps.map(() => [] as number[]);
  const entra = ps.map(() => 0);
  ps.forEach((a, i) => ps.forEach((b, j) => { if (i !== j && detras(a, b) && !detras(b, a)) { aristas[i].push(j); entra[j]++; } }));
  const prof = (p: Pieza) => p.x0 + p.y0 + p.z0 + (p.x1 + p.y1 + p.z1) * 0.01;
  const listo = ps.map((_, i) => i).filter((i) => entra[i] === 0);
  const sal: Pieza[] = [];
  while (listo.length) {
    listo.sort((a, b) => prof(ps[b]) - prof(ps[a]));
    const i = listo.pop()!;
    sal.push(ps[i]);
    for (const j of aristas[i]) if (--entra[j] === 0) listo.push(j);
  }
  if (sal.length !== ps.length) return [...ps].sort((a, b) => prof(a) - prof(b));
  return sal;
};

const W = 20, D = 12, H = 5.5, T = 0.4; // losa 20 × 12, muros de 5,5 de alto y 0,4 de grueso
const g = (e: number, id: string, inner: string) => `<g data-e="${e}" data-id="${id}">${inner}</g>`;

export function planta() {
  const piezas: Pieza[] = [];
  // ── Paso 1 · Levantamiento: muros del fondo con ventanales y puerta, pilares y cotas
  const muroA = cb(0, 0, 0, W, T, H);
  const muroB = cb(0, 0, 0, T, D, H);
  const ventA = [2, 8, 14].map((x) => poly([[x, T, 1.2], [x + 4, T, 1.2], [x + 4, T, 4.4], [x, T, 4.4]], 'vidrio'));
  const ventB = poly([[T, 1.6, 1.2], [T, 5.6, 1.2], [T, 5.6, 4.4], [T, 1.6, 4.4]], 'vidrio');
  const puerta = poly([[T, 8.2, 0], [T, 10.2, 0], [T, 10.2, 3.6], [T, 8.2, 3.6]], 'puerta');
  const marcosA = [2, 8, 14].map((x) => `<line class="trazo" x1="${P([x + 2, T, 1.2]).map(f).join('" y1="')}" x2="${P([x + 2, T, 4.4])[0].toFixed(1)}" y2="${P([x + 2, T, 4.4])[1].toFixed(1)}"/>`);
  piezas.push(caja('muro-a', 1, muroA, ['muro-c', 'muro', 'muro-d'], ' data-m="a"'));
  piezas.push(caja('muro-b', 1, muroB, ['muro-c', 'muro', 'muro-d'], ' data-m="b"'));
  piezas[0].svg += ventA.join('') + marcosA.join('');
  piezas[1].svg += ventB + puerta;
  for (const [i, [x, y]] of ([[4, 5.6], [11.6, 5.6], [4, 11.2], [11.6, 11.2]] as [number, number][]).entries())
    piezas.push(caja(`pilar-${i}`, 1, cb(x, y, 0, x + 0.6, y + 0.6, H), ['pilar-c', 'pilar', 'pilar-d']));
  // ── Paso 3 · Solución 3D: mamparas de vidrio de la sala y muros de sala y recepción
  const vid = (id: string, b: Caja) => piezas.push(caja(id, 3, b, ['mampara-c', 'mampara', 'mampara-d']));
  vid('mampara-1', cb(11.9, T, 0, 12.05, 5.5, 4.2));
  vid('mampara-2', cb(12.05, 5.5, 0, 17.4, 5.65, 4.2));
  vid('mampara-3', cb(17.4, 5.5, 0, 19, 5.65, 4.2));
  piezas.push(caja('sala-muro', 3, cb(19, T, 0, 19.3, 5.65, 4.2), ['muro-c', 'muro', 'muro-d'], ' data-m="s"'));
  piezas.push(caja('recepcion-muro', 3, cb(T, 6.8, 0, 3.8, 7.1, 3.2), ['muro-c', 'muro', 'muro-d'], ' data-m="r"'));
  // ── Paso 4 · cornisa blanca del cielo
  piezas.push(caja('cornisa-a', 4, cb(0, 0, H - 0.22, W + 0.05, T + 0.12, H), ['cielo-c', 'cielo', 'cielo-d']));
  piezas.push(caja('cornisa-b', 4, cb(0, 0, H - 0.22, T + 0.12, D + 0.05, H), ['cielo-c', 'cielo', 'cielo-d']));
  // ── Paso 5 · escritorios, recepción, mesa de la sala y luminarias
  const xs = [4.9, 8.1], ys = [1.9, 4.5, 7.1];
  for (const [r, y] of ys.entries()) for (const [c, x] of xs.entries()) {
    const id = `esc-${r}${c}`;
    piezas.push(caja(`${id}-t`, 5, cb(x, y, 0.72, x + 2.6, y + 1.3, 0.86), ['mesa-c', 'mesa', 'mesa-d']));
    piezas.push(caja(`${id}-p1`, 5, cb(x + 0.1, y + 0.1, 0, x + 0.22, y + 1.2, 0.72), ['pata-c', 'pata', 'pata-d']));
    piezas.push(caja(`${id}-p2`, 5, cb(x + 2.38, y + 0.1, 0, x + 2.5, y + 1.2, 0.72), ['pata-c', 'pata', 'pata-d']));
    piezas.push(caja(`${id}-m`, 5, cb(x + 0.85, y + 0.35, 0.86, x + 1.75, y + 0.45, 1.5), ['pantalla-c', 'pantalla', 'pantalla-d']));
  }
  piezas.push(caja('recep-mostrador', 5, cb(1.1, 8.6, 0, 3.4, 9.5, 1.15), ['mostrador-c', 'mostrador', 'mostrador-d']));
  piezas.push(caja('recep-tapa', 5, cb(1.0, 8.5, 1.15, 3.5, 9.6, 1.27), ['mesa-c', 'mesa', 'mesa-d']));
  piezas.push(caja('sala-mesa', 5, cb(13.2, 2.0, 0.72, 18.0, 3.7, 0.86), ['mesa-c', 'mesa', 'mesa-d']));
  piezas.push(caja('sala-mesa-p1', 5, cb(14.0, 2.4, 0, 14.15, 3.3, 0.72), ['pata-c', 'pata', 'pata-d']));
  piezas.push(caja('sala-mesa-p2', 5, cb(17.0, 2.4, 0, 17.15, 3.3, 0.72), ['pata-c', 'pata', 'pata-d']));
  const luces: Pieza[] = [];
  for (const [i, y] of [3.25, 5.85, 8.45].entries()) {
    const b = cb(4.9, y - 0.12, 4.1, 10.7, y + 0.12, 4.25);
    luces.push(caja(`luz-${i}`, 5, b, ['luz-c', 'luz', 'luz-d']));
  }
  piezas.push(...luces);
  // ── Paso 6 · sillas
  const silla = (id: string, cx: number, cy: number, hacia: 1 | -1) => {
    // hacia = 1: la silla mira a −y (respaldo hacia +y); hacia = −1: mira a +y (respaldo hacia −y)
    piezas.push(caja(`${id}-b`, 6, cb(cx - 0.06, cy - 0.06, 0, cx + 0.06, cy + 0.06, 0.46), ['pata-c', 'pata', 'pata-d']));
    piezas.push(caja(`${id}-s`, 6, cb(cx - 0.36, cy - 0.36, 0.46, cx + 0.36, cy + 0.36, 0.58), ['silla-c', 'silla', 'silla-d']));
    const by = hacia === 1 ? cy + 0.3 : cy - 0.42;
    piezas.push(caja(`${id}-r`, 6, cb(cx - 0.34, by, 0.62, cx + 0.34, by + 0.12, 1.28), ['silla-c', 'silla', 'silla-d']));
  };
  for (const [r, y] of ys.entries()) for (const [c, x] of xs.entries()) silla(`silla-${r}${c}`, x + 1.3, y + 1.3 + 0.62, 1);
  for (const [i, x] of [14.2, 15.6, 17].entries()) { silla(`sala-a${i}`, x, 1.5, -1); silla(`sala-b${i}`, x, 4.3, 1); }
  // Planta: maceta y hojas verdes (paso 6)
  const maceta = caja('maceta', 6, cb(1.0, 4.9, 0, 1.7, 5.6, 0.7), ['maceta-c', 'maceta', 'maceta-d']);
  const [mx, my] = P([1.35, 5.25, 0.7]);
  const hoja = (dx: number, dy: number, w: number, tono: number) => {
    const ex = mx + dx, ey = my + dy;
    const nx = -dy, ny = dx, l = Math.hypot(nx, ny);
    const ax = (nx / l) * w, ay = (ny / l) * w;
    return `<path class="hoja hoja-${tono}" d="M${f(mx)},${f(my)} Q${f(mx + dx / 2 + ax)},${f(my + dy / 2 + ay)} ${f(ex)},${f(ey)} Q${f(mx + dx / 2 - ax)},${f(my + dy / 2 - ay)} ${f(mx)},${f(my)}Z"/>`;
  };
  maceta.svg += hoja(-26, -70, 11, 1) + hoja(24, -78, 11, 2) + hoja(2, -92, 12, 1) + hoja(-42, -42, 10, 2) + hoja(40, -48, 10, 1) + hoja(-12, -56, 9, 2);
  piezas.push(maceta);

  // Pintado: primero el piso y lo que va a ras de piso, después las piezas ordenadas
  const losa = cb(0, 0, -0.6, W, D, 0);
  const piso =
    caras(losa, ['piso', 'losa', 'losa-d']) +
    g(4, 'piso-fin', poly([[0, 0, 0.02], [W, 0, 0.02], [W, D, 0.02], [0, D, 0.02]], 'piso-fin')) +
    g(4, 'tablones', Array.from({ length: 11 }, (_, i) => `<line class="trazo-fino" x1="${P([0, 1.1 * (i + 1), 0.03])[0].toFixed(1)}" y1="${P([0, 1.1 * (i + 1), 0.03])[1].toFixed(1)}" x2="${P([W, 1.1 * (i + 1), 0.03])[0].toFixed(1)}" y2="${P([W, 1.1 * (i + 1), 0.03])[1].toFixed(1)}"/>`).join(''));
  const rect = (x0: number, y0: number, x1: number, y1: number, cls: string) => poly([[x0, y0, 0.04], [x1, y0, 0.04], [x1, y1, 0.04], [x0, y1, 0.04]], cls);
  let huellas = rect(12.3, T + 0.2, 18.8, 5.3, 'huella');
  huellas += rect(T + 0.2, 7.3, 3.6, 11.6, 'huella');
  for (const y of ys) for (const x of xs) huellas += rect(x, y, x + 2.6, y + 1.3, 'huella');
  // Luz encendida (paso 6): manchas tibias en el piso bajo cada luminaria
  const brillo = [3.25, 5.85, 8.45].map((y) => poly([[4.4, y - 1.1, 0.05], [11.2, y - 1.1, 0.05], [11.2, y + 1.1, 0.05], [4.4, y + 1.1, 0.05]], 'brillo')).join('');
  // Cotas (paso 1): líneas de medida fuera de la losa, con topes
  const cota = (a: V, b: V, t: V) => {
    const [ax, ay] = P(a), [bx, by] = P(b);
    const tk = (p: V) => { const [x, y] = P(p), [x2, y2] = P([p[0] + t[0], p[1] + t[1], p[2]]), [x3, y3] = P([p[0] - t[0], p[1] - t[1], p[2]]); return `<line class="cota" x1="${f(x2)}" y1="${f(y2)}" x2="${f(x3)}" y2="${f(y3)}"/>`; };
    return `<line class="cota" x1="${f(ax)}" y1="${f(ay)}" x2="${f(bx)}" y2="${f(by)}"/>` + tk(a) + tk(b);
  };
  const cotas = cota([0, D + 1.7, 0], [W, D + 1.7, 0], [0, 0.45, 0]) + cota([W + 1.7, 0, 0], [W + 1.7, D, 0], [0.45, 0, 0]);

  // Guías discretas bajo el dibujo para los pasos 1 y 2 (puntos de apoyo de los pilares)
  const orden = ordenar(piezas);
  const cuerpo = orden.map((p) => g(p.e, p.id, p.svg)).join('');
  const vbW = Math.ceil(OX + 21.4 * C * K + 14), vbH = Math.ceil(OY + (W + D + 1.7) * 0.5 * K + 0.6 * K + 18);
  return (
    `<svg class="planta" data-p="6" viewBox="0 0 ${vbW} ${vbH}" role="img" aria-labelledby="planta-t" focusable="false"><title id="planta-t">Planta de oficina en isométrica que se habilita paso a paso, del levantamiento a la entrega llave en mano</title>` +
    `<g class="plano">${piso}${g(2, 'huellas', huellas)}${g(6, 'brillo', brillo)}${g(1, 'cotas', cotas)}${cuerpo}</g></svg>`
  );
}
