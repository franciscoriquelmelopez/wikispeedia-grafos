// metro.js — Piezas comunes del Metro de Wikipedia: líneas (temas), dibujo de rutas
// octilineales (0/45/90 grados), trenes, animaciones pausables y "Cómo funciona".
(function () {
  "use strict";
  const D = window.DATOS;
  const G = D.grafo;
  const NS = "http://www.w3.org/2000/svg";

  // ------------------------------------------------------------ líneas = temas
  const NOMBRES = {
    History: "Historia", Countries: "Países", People: "Personas", Business_Studies: "Economía", Science: "Ciencia",
    Everyday_life: "Vida cotidiana", Geography: "Geografía", Design_and_Technology: "Tecnología", Music: "Música",
    IT: "Informática", Language_and_literature: "Lengua y literatura", Religion: "Religión", Art: "Arte",
    Citizenship: "Ciudadanía", Mathematics: "Matemáticas",
  };
  const COLORES = ["#c62828", "#0d47a1", "#ef6c00", "#6d4c41", "#2e7d32", "#f9a825", "#00838f", "#546e7a",
    "#ad1457", "#6a1b9a", "#c0ca33", "#4fc3f7", "#f48fb1", "#00bfa5", "#212121"];
  const textoSobre = (hex) => {
    const c = parseInt(hex.slice(1), 16), r = c >> 16, g = (c >> 8) & 255, b = c & 255;
    return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#1b1b19" : "#ffffff";
  };
  const LINEAS = G.temas.map((t, i) => ({ id: i, num: i + 1, nombre: NOMBRES[t] || t, color: COLORES[i % COLORES.length], texto: textoSobre(COLORES[i % COLORES.length]) }));
  const SIN_LINEA = { id: -1, num: "–", nombre: "Sin línea", color: "#9e9e9e", texto: "#fff" };
  const lineaDe = (v) => (G.tema[v] >= 0 ? LINEAS[G.tema[v]] : SIN_LINEA);
  const insignia = (linea, conNombre = false) =>
    `<span class="linea" style="background:${linea.color};color:${linea.texto}" title="Línea ${linea.num}: ${linea.nombre}">${linea.num}</span>` +
    (conNombre ? `<span class="linea-nombre">${linea.nombre}</span>` : "");

  // ------------------------------------------------------------- utilidades
  const $ = (sel, raiz = document) => raiz.querySelector(sel);
  const fmt = (x, d = 0) => Number(x).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const idDe = new Map(G.titulos.map((t, i) => [t, i]));
  const gradoEnt = new Array(G.ady.length).fill(0);
  G.ady.forEach((l) => l.forEach((u) => gradoEnt[u]++));
  const el = (tag, attrs = {}, padre) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (padre) padre.appendChild(e);
    return e;
  };
  // Generador pseudoaleatorio con semilla para las elecciones "al azar" de la web
  // (así la demo y las capturas son repetibles); por defecto usa Math.random.
  let azar = Math.random;
  const sembrar = (semilla) => {
    let s = semilla >>> 0;
    azar = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  const enGigante = () => { for (;;) { const v = Math.floor(azar() * G.ady.length); if (G.scc[v]) return v; } };

  // ----------------------------------------------------- animación pausable
  // ?captura: sin animaciones (lo mismo que con prefers-reduced-motion), para capturas
  const captura = /[?&]captura\b/.test(location.search);
  if (captura) document.documentElement.classList.add("captura");
  const mm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reducido = { get matches() { return captura || mm.matches; } };
  let pausado = false;
  const escuchas = new Set();
  // tramos de pausa [inicio, fin] para descontarlos al medir duraciones
  const pausas = [];
  function setPausa(p) {
    if (p === pausado) return;
    pausado = p;
    if (p) pausas.push([performance.now(), Infinity]);
    else if (pausas.length) pausas[pausas.length - 1][1] = performance.now();
    const b = $("#btnPausa");
    if (b) { b.setAttribute("aria-pressed", String(p)); b.textContent = p ? "Reanudar" : "Pausar"; }
    escuchas.forEach((f) => f(p));
  }
  // anima(duración ms, cada(t de 0 a 1)) -> promesa. Respeta la pausa global y el
  // movimiento reducido (en ese caso salta directamente al final).
  function anima(dur, cada) {
    return new Promise((fin) => {
      if (reducido.matches || dur <= 0) { cada(1); fin(); return; }
      let hecho = 0, ultimo = null, id = 0;
      const paso = (ts) => {
        if (ultimo === null) ultimo = ts;
        if (!pausado) hecho += ts - ultimo;
        ultimo = ts;
        const t = Math.min(1, hecho / dur);
        cada(t);
        if (t < 1) id = requestAnimationFrame(paso); else fin();
      };
      id = requestAnimationFrame(paso);
      anima.cancelar.add(() => cancelAnimationFrame(id));
    });
  }
  anima.cancelar = new Set();
  // Espera en tiempo real que se detiene con la pausa (también con movimiento reducido).
  const espera = (ms) => new Promise((fin) => {
    let hecho = 0, ultimo = performance.now();
    const t = setInterval(() => {
      const ahora = performance.now();
      if (!pausado) hecho += ahora - ultimo;
      ultimo = ahora;
      if (hecho >= ms) { clearInterval(t); fin(); }
    }, 50);
  });
  const suave = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  // ---------------------------------------------- ruta octilineal (0/45/90°)
  // Coloca k estaciones en zigzag: tramo recto, bajada a 45°, recto, subida a 45°…
  // En vertical (móvil) se intercambian los ejes.
  function trazado(k, ancho, vertical) {
    const pts = [];
    const tramos = Math.max(1, k - 1);
    const paso = vertical ? 95 : Math.min(250, (ancho - 140) / Math.max(1, tramos * 0.85));
    const d = Math.min(paso * 0.6, 110);
    let x = 0, y = 0;
    pts.push([x, y]);
    for (let i = 0; i < tramos; i++) {
      const tipo = i % 4;
      if (tipo === 1) { x += d; y += d; } else if (tipo === 3) { x += d; y -= d; } else x += paso;
      pts.push([x, y]);
    }
    return vertical ? pts.map(([a, b]) => [-b, a]) : pts;
  }

  // Dibuja una ruta (lista de nodos) como línea de metro dentro de un <svg>.
  // Devuelve { g, puntos, tren(t) } para animar un tren a lo largo.
  function dibujarRuta(svg, ruta, op = {}) {
    const vertical = op.vertical ?? false;
    const ancho = op.ancho ?? 900;
    const raw = trazado(ruta.length, ancho, vertical);
    const xs = raw.map((p) => p[0]), ys = raw.map((p) => p[1]);
    const mx = Math.min(...xs), my = Math.min(...ys);
    const off = op.desplaza || [vertical ? 30 : 70, vertical ? 30 : 70];
    const P = raw.map(([x, y]) => [x - mx + off[0], y - my + off[1]]);
    const g = el("g", { class: "ruta" }, svg);
    const grosor = op.grosor ?? 12;
    // tramos: color de la línea de la estación de llegada; patrón de trazos si cambia de línea
    for (let i = 0; i + 1 < ruta.length; i++) {
      const l = lineaDe(ruta[i + 1]);
      el("line", { x1: P[i][0], y1: P[i][1], x2: P[i + 1][0], y2: P[i + 1][1], stroke: l.color, "stroke-width": grosor, "stroke-linecap": "round" }, g);
    }
    const tren = el("g", { class: "tren" }, svg);  // bajo las estaciones: pasa por debajo al parar
    const etiquetas = el("g", {}, svg);
    const yAlto = Math.min(...P.map((p) => p[1]));
    const abajo = (i) => P[i][1] > yAlto + 1;  // nivel bajo: etiqueta debajo; alto: encima
    const pasoX = P.length > 1 ? Math.max(...P.slice(1).map((p, i) => Math.abs(p[0] - P[i][0]))) : 400;
    const maxLetras = vertical ? 24 : Math.max(10, Math.floor(Math.max(pasoX, 150) / 8.6));
    ruta.forEach((v, i) => {
      const [x, y] = P[i];
      const l = lineaDe(v);
      const cambia = i > 0 && i + 1 < ruta.length && lineaDe(ruta[i + 1]).id !== l.id;
      const extremo = i === 0 || i === ruta.length - 1;
      el("circle", { cx: x, cy: y, r: extremo ? 13 : cambia ? 11 : 8, fill: "#fff", stroke: "#1b1b19", "stroke-width": extremo ? 6 : cambia ? 5 : 4 }, etiquetas);
      // insignia de línea (número) junto a la estación
      const b = el("g", { transform: `translate(${x + (vertical ? 18 : -11)},${y + (vertical ? -11 : abajo(i) ? 22 : -42)})` }, etiquetas);
      el("rect", { width: 22, height: 20, rx: 4, fill: l.color }, b);
      const tn = el("text", { x: 11, y: 15, "text-anchor": "middle", "font-size": 13, "font-weight": 700, style: `fill:${l.texto}` }, b);
      tn.textContent = l.num;
      const nombre = G.titulos[v];
      const corto = nombre.length > maxLetras ? nombre.slice(0, maxLetras - 1).trimEnd() + "…" : nombre;
      const t = el("text", vertical
        ? { x: x + 46, y: y + 5, class: "nombre nombre-fondo" }
        : { x, y: abajo(i) ? y + 62 : y - (op.sub ? 52 : 50), "text-anchor": "middle", class: "nombre nombre-fondo" }, etiquetas);
      t.textContent = corto;
      if (op.sub) {  // segunda línea bajo el nombre (p. ej. número de salidas)
        const ts = el("text", vertical
          ? { x: x + 46, y: y + 21, class: "sub nombre-fondo" }
          : { x, y: abajo(i) ? y + 78 : y - 68, "text-anchor": "middle", class: "sub nombre-fondo" }, etiquetas);
        ts.textContent = op.sub(v, i);
      }
      const tit = el("title", {}, t);
      tit.textContent = `${nombre} · línea ${l.num} (${l.nombre}) · ${gradoEnt[v]} enlaces de entrada`;
    });
    const largos = [0];
    for (let i = 1; i < P.length; i++) largos.push(largos[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const total = largos.at(-1) || 1;
    el("rect", { x: -16, y: -9, width: 32, height: 18, rx: 6 }, tren);
    el("rect", { x: -10, y: -4, width: 7, height: 7, rx: 1, class: "ventana" }, tren);
    el("rect", { x: 3, y: -4, width: 7, height: 7, rx: 1, class: "ventana" }, tren);
    const ponTren = (t) => {
      const dist = t * total;
      let i = 1;
      while (i < largos.length - 1 && largos[i] < dist) i++;
      const a = P[i - 1], b = P[i] || a, seg = (largos[i] - largos[i - 1]) || 1, f = Math.min(1, (dist - largos[i - 1]) / seg);
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
      tren.setAttribute("transform", `translate(${a[0] + (b[0] - a[0]) * f},${a[1] + (b[1] - a[1]) * f}) rotate(${ang})`);
    };
    ponTren(0);
    // tren según coste: costes[i] = coste del tramo i; c = coste recorrido hasta ahora
    const trenCoste = (costes, c) => {
      let i = 0, acum = 0;
      while (i < costes.length - 1 && acum + costes[i] < c) { acum += costes[i]; i++; }
      const f = Math.max(0, Math.min(1, (c - acum) / (costes[i] || 1)));
      const a = largos[i] / (largos.at(-1) || 1), b = largos[i + 1] / (largos.at(-1) || 1);
      ponTren(a + (b - a) * f);
    };
    const caja = [Math.max(...P.map((p) => p[0])) + (vertical ? 240 : 80), Math.max(...P.map((p) => p[1])) + (vertical ? 30 : op.sub ? 90 : 75)];
    return { g, puntos: P, largos, tren: ponTren, trenCoste, caja, tramoDe: (i) => largos[i] / total };
  }

  // Ajusta el viewBox: una ruta corta no se amplía más allá de 'ancho' unidades (centrada).
  function encajar(svg, dib, ancho) {
    const w = Math.max(dib.caja[0], ancho), x0 = -(w - dib.caja[0]) / 2;
    svg.setAttribute("viewBox", `${x0} 0 ${w} ${dib.caja[1]}`);
  }

  // ------------------------------------------------------ "Cómo funciona"
  function resaltar(codigo) {
    return esc(codigo)
      .replace(/(\/\/[^\n]*)/g, '<span class="com">$1</span>')
      .replace(/\b(for|while|if|else|return|const|int|double|bool|void|static|auto|std|struct)\b/g, '<span class="pal">$1</span>');
  }
  function comoFunciona({ pasos, orden, ordenNota, fragmentos }) {
    const cod = fragmentos.map((k) => {
      const c = D.codigo[k];
      return `<pre class="codigo"><code>${resaltar(c.codigo)}</code></pre><p class="fuente">${c.fichero}:${c.linea}</p>`;
    }).join("");
    return `<details class="como"><summary>Cómo funciona</summary><div class="cuerpo">
      <div><ol class="pasos">${pasos.map((p) => `<li>${p}</li>`).join("")}</ol>
      <p class="orden">Orden: <code>${orden}</code></p><p class="nota">${ordenNota || ""}</p></div>
      <div>${cod}</div></div></details>`;
  }

  // ------------------------------------------------- buscador de estaciones
  function rellenarLista() {
    const dl = document.createElement("datalist");
    dl.id = "estaciones";
    dl.innerHTML = G.titulos.map((t) => `<option value="${esc(t)}">`).join("");
    document.body.appendChild(dl);
  }
  const leerEstacion = (input) => { const v = idDe.get(input.value.trim()); return v === undefined ? -1 : v; };

  window.Metro = { D, G, LINEAS, SIN_LINEA, lineaDe, insignia, $, fmt, esc, el, NS, idDe, gradoEnt, anima, espera, suave, setPausa,
    estaPausado: () => pausado, tiempoPausado: (desde) => pausas.reduce((a, [i, f]) => a + Math.max(0, Math.min(f, performance.now()) - Math.max(i, desde)), 0), alPausar: (f) => escuchas.add(f), reducido, dibujarRuta, encajar, comoFunciona, rellenarLista, leerEstacion,
    sembrar, azar: () => azar(), enGigante, estado: {} };
})();
