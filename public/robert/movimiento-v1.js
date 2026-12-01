/* =====================================================================================================
   PZ Design · home v2 — motor de movimiento (un solo archivo, sin librerías)
   Lo que mueve, declarado en el HTML con atributos:
     data-revela      → sus hijos suben y aparecen escalonados al entrar en pantalla (.visto)
     data-trazo       → la firma se dibuja con su trazo y luego se rellena (.visto)
     data-llenado     → el párrafo se enciende palabra por palabra con el desplazamiento (--p)
     data-paralaje=N  → se corre ±N px mientras cruza la pantalla
     data-foco        → un foco de luz sigue al puntero dentro de la tarjeta (--mx, --my)
     data-iman        → el botón se deja atraer un poco por el puntero
     data-cuenta      → la cifra cuenta hasta su valor la primera vez que se ve (el HTML ya trae el final)
     data-tema=noche  → al cruzar el centro de la pantalla, el fondo de la página pasa a noche
     data-pie         → el pie: «el foco que prende las letras»
   «Reducir movimiento» NO apaga nada (orden de Robert, 20-oct): todo anima igual y siempre termina visible.
   ===================================================================================================== */
(() => {
  'use strict';
  const d = document;
  const html = d.documentElement;
  // Orden de Robert (20-oct-2026): las animaciones van SIEMPRE, también con «reducir movimiento» (la dueña y Robert lo
  // tienen activo y un sitio quieto les parece «sin animaciones»). Por eso no se apaga nada: todo termina visible.
  // PZ 30-nov (SALVI/Patricio): «reducir movimiento» SÍ se respeta: quien lo tiene activo ve el estado final, sin animación.
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const puntero = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = d) => r.querySelector(s);
  const $$ = (s, r = d) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const suaviza = (k, dt) => 1 - Math.pow(1 - k, dt / 16.67); // lerp independiente de los cuadros por segundo
  const salida = (t) => 1 - Math.pow(1 - t, 3);
  html.classList.add('motor', 'tema-vivo');

  /* ---------- 1 · Desplazamiento suave propio (sólo rueda de ratón, sin «reducir movimiento») ---------- */
  const suave = { meta: scrollY, actual: scrollY, andando: false, ultimo: 0 };
  const maxScroll = () => d.documentElement.scrollHeight - innerHeight;
  if (puntero && !quieto) {
    addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (html.classList.contains('menu-abierto')) return;
      if (e.target.closest && e.target.closest('[data-scroll-propio]')) return;
      // Trackpad (deltas chicos y continuos): desplazamiento nativo, para que no se sienta pesado en el Mac.
      if (e.deltaMode === 0 && Math.abs(e.deltaY) < 40) { suave.andando = false; return; }
      e.preventDefault();
      const k = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1;
      if (!suave.andando) suave.actual = suave.meta = scrollY;
      suave.meta = clamp(suave.meta + e.deltaY * k, 0, maxScroll());
      if (!suave.andando) { suave.andando = true; suave.ultimo = performance.now(); requestAnimationFrame(pasoSuave); }
    }, { passive: false });
  }
  function pasoSuave(ahora) {
    const dt = Math.min(ahora - suave.ultimo, 50); suave.ultimo = ahora;
    suave.actual += (suave.meta - suave.actual) * suaviza(0.14, dt);
    if (Math.abs(suave.meta - suave.actual) < 0.4) { suave.actual = suave.meta; suave.andando = false; }
    scrollTo(0, suave.actual);
    if (suave.andando) requestAnimationFrame(pasoSuave);
  }
  // Teclado, barra o enlace interno: el suavizado se entera y no pelea.
  addEventListener('scroll', () => { if (!suave.andando) suave.actual = suave.meta = scrollY; }, { passive: true });

  /* ---------- 2 · Referencias ---------- */
  const cabecera = $('[data-cabecera]');
  const progreso = $('[data-progreso]');
  const temas = $$('[data-tema]');
  const heroeFoto = $('[data-heroe-foto]');
  const heroeCopia = $('[data-heroe-copia]');
  const heroe = $('[data-heroe]');
  const paralajes = $$('[data-paralaje]');
  const llenados = $$('[data-llenado]');
  const filas = $$('[data-servicio]');
  const planos = $$('[data-plano]');
  const proyectos = $('[data-proyectos]');
  const pista = $('[data-pr-pista]');
  const ventana = $('[data-pr-ventana]');
  const avance = $('[data-pr-avance]');
  const cinta = $('[data-cinta]');
  const planta = $('[data-planta]');
  const abanico = $('[data-abanico]');
  const abPaneles = abanico ? $$('.ab-panel', abanico) : [];
  const abRiel = abanico ? $$('.ab-riel i', abanico) : [];

  /* ---------- 2b · Franjas decorativas: «el plano que se dibuja» y «abanico de espacios» ---------- */
  // El plano: el motor sólo escribe --p (0→1) y --n (0→100) en cuadro(); la mira de dibujante sigue al ratón.
  if (planta && puntero) {
    const fijo = planta.firstElementChild; const mira = $('.planta-mira', planta);
    planta.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !mira) return;
      const r = fijo.getBoundingClientRect();
      mira.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(0)}px`);
      mira.style.setProperty('--my', `${(e.clientY - r.top).toFixed(0)}px`);
      planta.classList.add('mira');
    }, { passive: true });
    planta.addEventListener('pointerleave', () => planta.classList.remove('mira'));
  }
  // El abanico: al bajar se abre un panel tras otro; el ratón (movimiento real) o un toque abren otro hasta que el
  // desplazamiento cambie de tramo.
  let abActivo = 0; let abTramo = 0; let abElegido = -1;
  const activarAb = (i) => {
    if (i === abActivo || i < 0) return;
    abActivo = i;
    abPaneles.forEach((el, k) => el.classList.toggle('activo', k === i));
  };
  abPaneles.forEach((el, k) => {
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || (!e.movementX && !e.movementY) || k === abActivo) return;
      abElegido = k; activarAb(k);
    }, { passive: true });
    el.addEventListener('click', () => { abElegido = k; activarAb(k); });
  });
  const cuadroFranjas = (vh) => {
    if (planta) {
      const r = planta.getBoundingClientRect();
      if (r.bottom > -40 && r.top < vh + 40) {
        const p = clamp((vh * 0.15 - r.top) / Math.max(1, r.height - vh * 0.85), 0, 1); // casi todo el avance con la escena ya fija
        planta.style.setProperty('--p', p.toFixed(4));
        planta.style.setProperty('--n', String(Math.round(p * 100)));
      }
    }
    if (abanico) {
      const r = abanico.getBoundingClientRect();
      if (r.bottom > -40 && r.top < vh + 40) {
        if (r.top < vh * 0.82) abanico.classList.add('visto');
        const p = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
        abRiel.forEach((el, k) => el.style.setProperty('--f', clamp(p * abRiel.length - k, 0, 1).toFixed(3)));
        const i = Math.min(abPaneles.length - 1, Math.floor(p * abPaneles.length));
        if (i !== abTramo) { abTramo = i; abElegido = -1; }
        activarAb(abElegido >= 0 ? abElegido : i);
      }
    }
  };

  /* ---------- 3 · Manifiesto: palabras que se encienden ---------- */
  for (const p of llenados) {
    const texto = p.textContent;
    const palabras = texto.split(/(\s+)/);
    p.textContent = '';
    let k = 0; let acento = true;
    for (const w of palabras) {
      if (/^\s+$/.test(w)) { p.append(w); continue; }
      const s = d.createElement('span');
      s.className = 'w' + (acento ? ' acento' : '');
      s.style.setProperty('--k', k++);
      s.textContent = w;
      p.append(s);
      if (acento && /\.$/.test(w)) acento = false; // la primera frase («Tu empresa cambia.») va en arcilla clara
    }
    p.style.setProperty('--n', k);
    if (quieto) p.style.setProperty('--p', '1');
  }

  /* ---------- 4 · Servicios: escenario que cambia con el desplazamiento o el puntero ---------- */
  let servicioActivo = -1; let servicioPuntero = -1; let capa = 1;
  const activarServicio = (i) => {
    if (i === servicioActivo || i < 0) return;
    const previo = servicioActivo;
    servicioActivo = i;
    filas.forEach((f, j) => f.classList.toggle('activa', j === i));
    planos.forEach((pl, j) => {
      pl.classList.remove('sale');
      if (j === previo) pl.classList.add('sale');
      if (j === i) { pl.style.zIndex = ++capa; pl.classList.add('activo'); }
      else if (j !== previo) pl.classList.remove('activo');
    });
    if (previo >= 0) setTimeout(() => { if (servicioActivo !== previo) planos[previo]?.classList.remove('activo', 'sale'); }, 1200);
  };
  filas.forEach((f, i) => {
    // En pantalla ancha manda el desplazamiento (escena fija, ~100 vh por servicio); el puntero solo en pantallas chicas.
    f.addEventListener('focus', () => { activarServicio(i); });
  });
  if (filas.length) activarServicio(0);

  /* ---------- 5 · Proyectos: carril horizontal fijo ---------- */
  const anchoCarril = 900;
  let distancia = 0;
  const medirCarril = () => {
    if (!proyectos || !pista) return;
    const fijo = innerWidth >= anchoCarril;
    proyectos.classList.toggle('carril', fijo);
    if (fijo) {
      distancia = Math.max(0, pista.scrollWidth - innerWidth);
      proyectos.style.setProperty('--alto', `${distancia + innerHeight}px`);
    } else {
      distancia = 0;
      proyectos.style.removeProperty('--alto');
      pista.style.removeProperty('--x');
    }
  };
  if (ventana) ventana.addEventListener('scroll', () => {
    if (proyectos.classList.contains('carril')) return;
    const p = ventana.scrollLeft / Math.max(1, ventana.scrollWidth - ventana.clientWidth);
    avance?.style.setProperty('--av', Math.max(0.06, p).toFixed(3));
    pedir();
  }, { passive: true });

  /* ---------- 6 · Cuadro de desplazamiento (un solo rAF por evento) ---------- */
  let raf = 0; let yPrevio = scrollY; let velocidad = 0;
  const pedir = () => { if (!raf) raf = requestAnimationFrame(medir); };
  function medir() {
    raf = 0;
    const y = scrollY; const vh = innerHeight; const vw = innerWidth;
    velocidad = y - yPrevio; yPrevio = y;
    // progreso total
    progreso && (progreso.style.transform = `scaleX(${(y / Math.max(1, maxScroll())).toFixed(4)})`);
    // cabecera: sólida al bajar, se esconde bajando y vuelve al subir; sabe si está sobre una franja noche
    if (cabecera && !html.classList.contains('menu-abierto')) {
      cabecera.classList.toggle('solida', y > 40);
      if (velocidad > 4 && y > 320) cabecera.classList.add('oculta');
      else if (velocidad < -4 || y < 320) cabecera.classList.remove('oculta');
    }
    let noche = false; let bajoCabecera = false;
    for (const s of temas) {
      const r = s.getBoundingClientRect();
      if (s !== heroe && r.top < vh * 0.55 && r.bottom > vh * 0.55 && s.dataset.tema === 'noche') noche = true;
      if (r.top <= 40 && r.bottom > 40 && s.dataset.tema === 'noche') bajoCabecera = true;
    }
    html.classList.toggle('tema-noche', noche);
    html.classList.toggle('cursor-noche', noche || bajoCabecera);
    cabecera?.classList.toggle('sobre-noche', bajoCabecera || noche);
    // héroe: la foto se acerca y baja más lento que la página; el texto se despide
    if (!quieto && heroeFoto && y < vh * 1.2) {
      const t = y / vh;
      heroeFoto.style.transform = `translate3d(0,${(y * 0.32).toFixed(1)}px,0) scale(${(1 + t * 0.12).toFixed(4)})`;
      if (heroeCopia) { heroeCopia.style.transform = `translate3d(0,${(y * -0.12).toFixed(1)}px,0)`; heroeCopia.style.opacity = clamp(1 - t * 1.25, 0, 1).toFixed(3); }
    }
    // paralaje
    if (!quieto) for (const el of paralajes) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      const p = clamp((vh - r.top) / (vh + r.height), 0, 1);
      el.style.transform = `translate3d(0,${((0.5 - p) * 2 * Number(el.dataset.paralaje)).toFixed(1)}px,0)`;
    }
    // manifiesto
    if (!quieto) for (const el of llenados) {
      const r = el.getBoundingClientRect();
      const p = clamp((vh * 0.85 - r.top) / (vh * 0.45 + r.height * 0.6), 0, 1);
      el.style.setProperty('--p', p.toFixed(3));
    }
    // servicios por desplazamiento (pantalla ancha y sin puntero encima)
    if (filas.length && vw > 980) {
      // la grilla es sticky: el avance es cuánto ha bajado la caja mientras la grilla sigue fija
      const grilla = filas[0].closest('.sv-grilla'); const caja = grilla.parentElement.getBoundingClientRect();
      const enc = grilla.previousElementSibling; const h0 = enc.getBoundingClientRect().bottom - caja.top + parseFloat(getComputedStyle(enc).marginBottom) + parseFloat(getComputedStyle(grilla).marginTop);
      const fijo = parseFloat(getComputedStyle(grilla).top) || 0;
      const recorrido = Math.max(1, caja.height - h0 - grilla.offsetHeight);
      // a = servicios recorridos (sin acotar: antes de fijarse ya es negativo y la foto ya se mueve)
      const n = filas.length; const a = (fijo - (caja.top + h0)) / recorrido * n;
      activarServicio(clamp(Math.floor(a + 0.45), 0, n - 1));
      // todo ligado al desplazamiento: barrido de la foto siguiente, zoom continuo y barra de avance de cada fila
      planos.forEach((pl, j) => {
        pl.style.zIndex = String(j + 1);
        const w = j === 0 ? 1 : clamp((a - j + 0.45) / 0.45, 0, 1); // en los bordes se completa: sin franjitas de la foto anterior
        pl.style.setProperty('--w', (w > 0.96 ? 1 : w < 0.04 ? 0 : w).toFixed(4));
        pl.style.setProperty('--z', clamp((a - j + 1) / 2.2, 0, 1).toFixed(4));
      });
      filas.forEach((f, i) => f.style.setProperty('--b', clamp(a - i, 0, 1).toFixed(4)));
    }
    // carril de proyectos
    if (proyectos && proyectos.classList.contains('carril')) {
      const r = proyectos.getBoundingClientRect();
      const p = distancia ? clamp(-r.top / distancia, 0, 1) : 0;
      pista.style.setProperty('--x', (p * distancia).toFixed(1));
      avance?.style.setProperty('--av', Math.max(0.06, p).toFixed(3));
    }
    if (pista && !quieto) for (const t of pista.children) {
      const r = t.getBoundingClientRect();
      if (r.right < -100 || r.left > vw + 100) continue;
      const c = (r.left + r.width / 2 - vw / 2) / vw; // -1 … 1
      t.style.setProperty('--px', clamp(9 - c * 9, 0, 18).toFixed(2));
    }
    // franjas decorativas (plano y abanico)
    cuadroFranjas(vh);
    // cinta: se acelera un poco con la velocidad de desplazamiento
    velocidadCinta = clamp(Math.abs(velocidad) / 26, 0, 3);
    if (!animandoCinta) { animandoCinta = true; requestAnimationFrame(pasoCinta); }
    // fondo de la página: todo lo que espera se revela
    if (y >= maxScroll() - 8) revelarTodo();
  }
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', () => { medirCarril(); pedir(); });
  addEventListener('load', () => { medirCarril(); pedir(); });

  /* ---------- 7 · Cinta de clientes (Web Animations: sin repintar) ---------- */
  let velocidadCinta = 0; let tasa = 1; let animandoCinta = false; let cintaPausa = false; let ultimoCinta = performance.now();
  const animCinta = cinta ? $('.v2-cinta-pista', cinta)?.getAnimations?.()[0] : null;
  if (cinta) {
    cinta.addEventListener('pointerenter', () => { cintaPausa = true; if (!animandoCinta) { animandoCinta = true; requestAnimationFrame(pasoCinta); } });
    cinta.addEventListener('pointerleave', () => { cintaPausa = false; if (!animandoCinta) { animandoCinta = true; requestAnimationFrame(pasoCinta); } });
  }
  function pasoCinta(ahora) {
    const dt = Math.min(ahora - ultimoCinta, 50); ultimoCinta = ahora;
    const meta = cintaPausa ? 0.18 : 1 + velocidadCinta;
    tasa += (meta - tasa) * suaviza(0.06, dt);
    velocidadCinta *= Math.pow(0.9, dt / 16.67);
    if (animCinta) animCinta.playbackRate = tasa;
    if (Math.abs(meta - tasa) > 0.01 || velocidadCinta > 0.01) requestAnimationFrame(pasoCinta);
    else animandoCinta = false;
  }

  /* ---------- 8 · Revelado, trazo y contadores ---------- */
  const formato = new Intl.NumberFormat('es-CL');
  const contar = (el) => {
    if (el.dataset.contado) return; el.dataset.contado = '1'; if (quieto) return;
    const fin = Number(el.dataset.cuenta); const pre = el.dataset.prefijo || ''; const suf = el.dataset.sufijo || '';
    const final = el.textContent; const t0 = performance.now(); const dur = 1900;
    const cuadro = (ahora) => {
      const t = Math.min((ahora - t0) / dur, 1);
      el.textContent = t >= 1 ? final : `${pre}${formato.format(Math.round(fin * salida(t)))}${suf}`;
      if (t < 1) requestAnimationFrame(cuadro);
    };
    requestAnimationFrame(cuadro);
  };
  const ver = (el) => { el.classList.add('visto'); $$('[data-cuenta]', el).forEach(contar); };
  const io = new IntersectionObserver((entradas) => {
    for (const en of entradas) if (en.isIntersecting) { ver(en.target); io.unobserve(en.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
  const esperan = $$('[data-revela],[data-trazo]');
  esperan.forEach((el) => io.observe(el));
  if (quieto) esperan.forEach((el) => { el.classList.add('visto'); io.unobserve(el); });
  function revelarTodo() { esperan.forEach((el) => { if (!el.classList.contains('visto')) { ver(el); io.unobserve(el); } }); abanico?.classList.add('visto'); encenderPie(); }

  /* ---------- 9 · Puntero: foco en tarjetas, imán y cursor ---------- */
  if (puntero) {
    $$('[data-foco]').forEach((el) => el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(0)}px`);
      el.style.setProperty('--my', `${(e.clientY - r.top).toFixed(0)}px`);
    }, { passive: true }));
    if (!quieto) $$('[data-iman]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.18; const y = (e.clientY - r.top - r.height / 2) * 0.28;
        el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    const cursor = $('[data-cursor]');
    if (cursor) {
      let cx = -100, cy = -100, mx = -100, my = -100, andando = false, ult = 0;
      const paso = (ahora) => {
        const dt = Math.min(ahora - ult, 50); ult = ahora;
        const k = suaviza(quieto ? 0.3 : 0.2, dt);
        cx += (mx - cx) * k; cy += (my - cy) * k;
        cursor.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
        if (Math.abs(mx - cx) + Math.abs(my - cy) > 0.3) requestAnimationFrame(paso); else andando = false;
      };
      addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        mx = e.clientX; my = e.clientY;
        html.classList.add('cursor-activo');
        if (!andando) { andando = true; ult = performance.now(); requestAnimationFrame(paso); }
      }, { passive: true });
      d.addEventListener('pointerleave', () => html.classList.remove('cursor-activo'));
      addEventListener('blur', () => html.classList.remove('cursor-activo'));
      d.addEventListener('pointerover', (e) => {
        const t = e.target.closest && e.target.closest('a,button,summary,[data-foco]');
        html.classList.toggle('cursor-grande', !!t);
      });
    }
  }

  /* ---------- 10 · «Leer más»: la altura real crece en 500 ms por rAF (también con «reducir movimiento») ---------- */
  const animarAltura = (el, cambiar, ms = 500) => {
    const desde = el.getBoundingClientRect().height;
    cambiar();
    const hasta = el.getBoundingClientRect().height;
    if (Math.abs(hasta - desde) < 1) return;
    el.style.height = `${desde}px`;
    const t0 = performance.now();
    const cuadro = (ahora) => {
      const t = Math.min((ahora - t0) / ms, 1);
      el.style.height = `${desde + (hasta - desde) * salida(t)}px`;
      if (t < 1) requestAnimationFrame(cuadro); else el.style.height = '';
    };
    requestAnimationFrame(cuadro);
  };
  const mas = $('[data-intro-mas]'); const intro = $('.intro.answer-first');
  mas?.addEventListener('click', () => {
    const abierto = mas.getAttribute('aria-expanded') === 'true';
    animarAltura(intro, () => {
      mas.setAttribute('aria-expanded', String(!abierto));
      mas.textContent = abierto ? 'Leer más' : 'Leer menos';
      d.getElementById('intro-resto')?.classList.toggle('abierto', !abierto);
    }, abierto ? 500 : 560);
  });

  /* ---------- 11 · Menú móvil a pantalla completa (abre en 550 ms, cierra en 500 ms) ---------- */
  const menu = $('[data-menu]');
  if (menu) {
    const sumario = $('summary', menu);
    let cierre = 0;
    const abrir = () => {
      clearTimeout(cierre);
      menu.open = true;
      requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('activo')));
      html.classList.add('menu-abierto'); cabecera?.classList.add('menu-abierto'); cabecera?.classList.remove('oculta');
      d.body.style.overflow = 'hidden';
    };
    const cerrar = () => {
      menu.classList.remove('activo');
      html.classList.remove('menu-abierto'); cabecera?.classList.remove('menu-abierto');
      d.body.style.overflow = '';
      cierre = setTimeout(() => { menu.open = false; }, 520);
    };
    sumario.addEventListener('click', (e) => { e.preventDefault(); menu.classList.contains('activo') ? cerrar() : abrir(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('activo')) { cerrar(); sumario.focus(); } });
    $$('a', menu).forEach((a) => a.addEventListener('click', cerrar));
    matchMedia('(min-width: 1181px)').addEventListener('change', (e) => { if (e.matches && menu.open) { cerrar(); } });
  }

  /* ---------- 12 · Cotización (vista previa: se guarda en este navegador) ---------- */
  const clave = 'pz-cotizacion'; // la misma de /cotizacion/ (src/lib/cotizacion.ts)
  const leer = () => { try { return JSON.parse(localStorage.getItem(clave) || '[]'); } catch { return []; } };
  const cuenta = $('[data-cotizacion-cuenta]');
  const pintarCuenta = () => { if (cuenta) cuenta.textContent = String(leer().reduce((s, x) => s + (x.cantidad || 1), 0)); };
  pintarCuenta();
  $$('[data-agregar]').forEach((b) => b.addEventListener('click', () => {
    let item; try { item = JSON.parse(b.dataset.agregar); } catch { return; }
    const lista = leer(); const ya = lista.find((x) => x.slug === item.slug);
    if (ya) ya.cantidad = (ya.cantidad || 1) + 1; else lista.push({ ...item, cantidad: 1 });
    try { localStorage.setItem(clave, JSON.stringify(lista)); } catch { /* sin almacenamiento: sólo se anima */ }
    pintarCuenta(); d.dispatchEvent(new CustomEvent('cotizacion'));
    const n = cuenta?.closest('.cb-n');
    for (const el of [n, b]) { if (!el) continue; el.classList.remove('late', 'agregado'); void el.offsetWidth; el.classList.add(el === b ? 'agregado' : 'late'); }
    cabecera?.classList.remove('oculta');
  }));

  /* ---------- 13 · El pie: «el foco que prende las letras» ---------- */
  const pie = $('[data-pie]');
  const letreros = pie ? $$('[data-encender],[data-encender-firma]', pie) : [];
  const titular = pie ? $('.pie-titular', pie) : null;
  const firma = pie ? $('[data-firma-pie]', pie) : null;
  const foco = { x: -400, y: 0, mx: -400, my: 0, l: 0, k: 1, modo: 'espera', t0: 0, ultimoPuntero: -1e9, andando: false, visible: false, ult: 0, encendido: false };
  function encenderPie() {
    if (!pie || foco.encendido) return;
    foco.encendido = true;
    pie.classList.add('encendido');
    foco.modo = 'ceremonia'; foco.t0 = performance.now();
    const r = pie.getBoundingClientRect(); const rt = titular.getBoundingClientRect();
    foco.x = foco.mx = r.left - r.width * 0.15; foco.y = foco.my = rt.top + rt.height * 0.35;
    arrancarPie();
  }
  function arrancarPie() { if (!foco.andando && foco.encendido) { foco.andando = true; foco.ult = performance.now(); requestAnimationFrame(pasoPie); } }
  function pasoPie(ahora) {
    const dt = Math.min(ahora - foco.ult, 50); foco.ult = ahora;
    const rp = pie.getBoundingClientRect();
    const rt = titular.getBoundingClientRect(); const rf = firma.getBoundingClientRect();
    if (foco.modo === 'ceremonia') {
      // barrido de izquierda a derecha por el título, y baja a la firma
      const t = Math.min((ahora - foco.t0) / 2300, 1);
      const e = 0.5 - 0.5 * Math.cos(Math.PI * t);
      foco.mx = rp.left - rp.width * 0.15 + rp.width * 1.3 * e;
      const tituloVisible = rt.bottom > 60 && rt.top < innerHeight - 60;
      const y0 = tituloVisible ? rt.top + rt.height * 0.35 : rf.top + rf.height * 0.4;
      const y1 = rf.top + rf.height * 0.5;
      foco.my = y0 + (y1 - y0) * Math.max(0, (t - 0.55) / 0.45);
      foco.l = Math.min(1, (ahora - foco.t0) / 380);
      foco.k = 1.35 - 0.35 * t;
      foco.x += (foco.mx - foco.x) * suaviza(0.35, dt); foco.y += (foco.my - foco.y) * suaviza(0.35, dt);
      if (t >= 1) foco.modo = 'auto';
    } else {
      const sinPuntero = ahora - foco.ultimoPuntero > 2600;
      if (sinPuntero) {
        // recorrido solo, en bucle: una lemniscata suave entre el título y la firma
        const s = ahora / 1000;
        // sólo entre los letreros que están a la vista (si el título ya salió por arriba, la luz se queda en la firma)
        const vh = innerHeight;
        const aLaVista = (r) => r.bottom > 40 && r.top < vh - 40;
        const centros = [rt, rf].filter(aLaVista).map((r) => clamp(r.top + r.height * 0.5, 60, vh - 60));
        if (!centros.length) centros.push(rf.top + rf.height * 0.5);
        const cyA = Math.min(...centros) - (centros.length === 1 ? rf.height * 0.18 : 0);
        const cyB = Math.max(...centros) + (centros.length === 1 ? rf.height * 0.18 : 0);
        foco.mx = rp.left + rp.width * (0.5 + 0.4 * Math.sin(s * 0.38));
        foco.my = cyA + (cyB - cyA) * (0.5 + 0.5 * Math.sin(s * 0.53 + 0.8));
      }
      foco.k += (1 - foco.k) * suaviza(0.05, dt);
      foco.l += (1 - foco.l) * suaviza(0.08, dt);
      const k = suaviza(sinPuntero ? 0.045 : 0.16, dt);
      foco.x += (foco.mx - foco.x) * k; foco.y += (foco.my - foco.y) * k;
    }
    // lectura primero, escritura después (sin forzar maquetación en el bucle)
    const rects = letreros.map((el) => el.getBoundingClientRect());
    letreros.forEach((el, i) => {
      const r = rects[i];
      const radio = clamp(Math.min(r.height * 0.95, innerWidth * 0.22), 90, 330) * foco.k;
      el.style.setProperty('--x', `${(foco.x - r.left).toFixed(1)}px`);
      el.style.setProperty('--y', `${(foco.y - r.top).toFixed(1)}px`);
      el.style.setProperty('--r', `${radio.toFixed(1)}px`);
      el.style.setProperty('--l', foco.l.toFixed(3));
    });
    pie.style.setProperty('--hx', `${(foco.x - rp.left).toFixed(1)}px`);
    pie.style.setProperty('--hy', `${(foco.y - rp.top).toFixed(1)}px`);
    pie.style.setProperty('--l', foco.l.toFixed(3));
    if (foco.visible || foco.modo === 'ceremonia') requestAnimationFrame(pasoPie); else foco.andando = false;
  }
  if (pie) {
    const seguir = (e) => {
      if (e.pointerType === 'touch' && e.type === 'pointermove' && !e.isPrimary) return;
      foco.mx = e.clientX; foco.my = e.clientY; foco.ultimoPuntero = performance.now();
      if (!foco.encendido) encenderPie();
    };
    pie.addEventListener('pointermove', seguir, { passive: true });
    pie.addEventListener('pointerdown', seguir, { passive: true });
    pie.addEventListener('pointerleave', () => { foco.ultimoPuntero = performance.now() - 1800; });
    // tres disparadores: asoma cualquier parte, se llega al fondo, o el puntero entra
    new IntersectionObserver(([en]) => {
      foco.visible = en.isIntersecting;
      if (en.isIntersecting) arrancarPie();
    }, { threshold: 0 }).observe(pie);
    // la ceremonia espera a que el título esté a la vista (o al fondo de la página, o al puntero)
    const ioTitular = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { encenderPie(); ioTitular.disconnect(); }
    }, { rootMargin: '0px 0px -15% 0px', threshold: 0 });
    ioTitular.observe(titular);
    d.addEventListener('visibilitychange', () => { if (!d.hidden && foco.visible) arrancarPie(); });
  }

  /* ---------- Volver arriba con anillo de avance ---------- */
  const subir = d.querySelector('[data-subir]');
  if (subir) {
    const anillo = subir.querySelector('.avance');
    const L = 163.4;
    let tic = false;
    const medir = () => {
      tic = false;
      const y = window.scrollY, max = Math.max(1, d.documentElement.scrollHeight - window.innerHeight);
      subir.classList.toggle('isVisible', y > window.innerHeight * 0.6);
      anillo.style.strokeDashoffset = String(L * (1 - Math.min(1, y / max)));
    };
    window.addEventListener('scroll', () => { if (!tic) { tic = true; requestAnimationFrame(medir); } }, { passive: true });
    window.addEventListener('resize', medir);
    subir.addEventListener('click', () => {
      const desde = window.scrollY, dur = Math.min(4000, 1800 + desde * 0.3), t0 = performance.now();
      const paso = (t) => {
        const k = Math.min(1, (t - t0) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; // arranque y llegada suaves
        window.scrollTo(0, desde * (1 - e));
        if (k < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    });
    medir();
  }

  /* ---------- Carrusel del héroe: 3 fotos, 5 s cada una, fundido suave y barra de avance ---------- */
  (() => {
    const slides = [...d.querySelectorAll('.heroe-slide')];
    const barra = [...d.querySelectorAll('[data-heroe-barra] i')];
    if (quieto || slides.length < 2 || barra.length !== slides.length) return;
    const DUR = 5000;
    let i = 0, t = 0, ultimo = 0;
    const pintar = () => barra.forEach((b, k) => { b.style.transform = 'scaleX(' + (k < i ? 1 : k === i ? (t / DUR).toFixed(4) : 0) + ')'; });
    const ir = n => {
      slides[i].classList.remove('is-activa');
      slides[i].setAttribute('aria-hidden', 'true');
      slides[i].removeAttribute('data-inicial');
      i = n; t = 0;
      slides[i].classList.add('is-activa');
      if (i === 0) barra.forEach(b => { b.style.transform = 'scaleX(0)'; });
    };
    const paso = ahora => {
      const dt = Math.min(ahora - (ultimo || ahora), 100); ultimo = ahora;
      const fuera = d.hidden || window.scrollY > innerHeight * 1.1;
      if (!fuera) { t += dt; if (t >= DUR) ir((i + 1) % slides.length); pintar(); }
      requestAnimationFrame(paso);
    };
    pintar();
    requestAnimationFrame(paso);
  })();

  /* ---------- Arranque ---------- */
  medirCarril();
  pedir();
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => { medirCarril(); pedir(); });
})();
