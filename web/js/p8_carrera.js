// p8_carrera.js — Pantalla 8, tiempos de BFS, Dijkstra y Floyd: "Carrera de trenes".
// Todos los tiempos son los medidos por el C++ (resultados/tiempos_fase2.json).
(function () {
  "use strict";
  const M = window.Metro, D = M.D;
  const T = D.tiempos2.filas;
  window.Pantallas = window.Pantallas || [];
  // trazo distinto para cada algoritmo, además del color
  const ALG = [
    { k: "bfs", nombre: "BFS", largo: "BFS desde cada estación", color: "#2e7d32", trazo: "", orden: "O(V·(V+E))" },
    { k: "dijkstra_monticulo", nombre: "Dijkstra (montículo)", largo: "Dijkstra con montículo desde cada estación", color: "#0d47a1", trazo: "18 6", orden: "O(V·(V+E)·log V)" },
    { k: "floyd", nombre: "Floyd", largo: "Floyd-Warshall", color: "#ef6c00", trazo: "4 6", orden: "O(V³)" },
    { k: "dijkstra_v2", nombre: "Dijkstra (apuntes)", largo: "Dijkstra O(V²) de los apuntes desde cada estación", color: "#6a1b9a", trazo: "12 5 3 5", orden: "O(V³)" },
  ];
  let log = false, tam = T.findIndex((f) => f.nodos === 2000);
  if (tam < 0) tam = T.length - 2;
  let apuesta = null, carreraId = 0;

  const pantalla = {
    id: "carrera", num: 8, corto: "8 Carrera", titulo: "Carrera de trenes", alg: "BFS · Dijkstra · Floyd",
    montar(s) {
      const f2000 = T[tam];
      s.innerHTML = `
        <header class="cartel"><span class="num">8</span><h2 id="t-carrera">Carrera de trenes</h2><span class="alg">Tiempos</span></header>
        <p class="reto">Cuatro trenes calculan las distancias entre todas las estaciones de una red. ¿Cuál llega el último?
          <small>Cada tren tarda lo que tardó el programa en C++ en el ordenador donde se generaron los datos. Las redes son trozos de Wikipedia de distinto tamaño.</small></p>
        <div class="mando">
          <div class="campo"><span class="etq" id="caEtqAp">Tu apuesta: el último</span>
            <div class="segmentado" role="group" aria-labelledby="caEtqAp">${ALG.map((a) => `<button data-a="${a.k}" aria-pressed="false">${a.nombre}</button>`).join("")}</div></div>
        </div>
        <div class="mando">
          <div class="campo"><label for="caTam">Estaciones</label><select id="caTam" class="selector">${T.map((f, i) => `<option value="${i}" ${i === tam ? "selected" : ""}>${M.fmt(f.nodos)} estaciones · ${M.fmt(f.aristas)} enlaces</option>`).join("")}</select></div>
          <div class="campo"><span class="etq" id="caEtqEsc">Escala</span>
            <div class="segmentado" role="group" aria-labelledby="caEtqEsc"><button data-e="lin" aria-pressed="true">Lineal</button><button data-e="log" aria-pressed="false">Logarítmica</button></div></div>
          <button class="boton principal" id="caSalida">Salida</button>
        </div>
        <div class="escenario">
          <div class="leyenda-esc"><span class="contador" id="caReloj">Reloj: <b>0</b> s</span><span id="caEscalaTxt"></span></div>
          <svg class="svg-metro" id="caPista" viewBox="0 0 900 330" role="img" aria-label="Carrera de los cuatro algoritmos"></svg>
        </div>
        <div class="hallazgo oculto" id="caRes" aria-live="polite"></div>

        <h3 class="subtitulo">Cómo crecen</h3>
        <div class="escenario"><div class="leyenda-esc"><span class="contador">Segundos según el número de estaciones</span><span>Ejes logarítmicos. Cada estación, una medición.</span></div>
          <svg class="svg-metro" id="caCrec" viewBox="0 0 900 420" role="img" aria-label="Tiempo frente a tamaño, escala logarítmica"></svg></div>
        <div class="datos-fila" id="caDatos"></div>
        ${M.comoFunciona({
          pasos: [
            "Floyd guarda una matriz D con las distancias directas (infinito si no hay enlace) y otra P para recuperar caminos.",
            "Para cada estación k, como posible intermedia: para cada par (i, j), si D[i][k] + D[k][j] &lt; D[i][j], se actualiza D[i][j] y P[i][j] = k.",
            "Tras probar todas las k, D tiene la distancia mínima entre cada par. Son tres bucles anidados de tamaño V: V³ operaciones, haya muchos o pocos enlaces.",
            "BFS y Dijkstra repetidos desde cada estación dependen de los enlaces: en una red con pocos (aquí, unos 26 por estación) ganan con diferencia.",
            "Las cuatro versiones dan exactamente las mismas distancias en todos los tamaños; el programa lo comprueba.",
          ],
          orden: "Floyd O(V³) · BFS O(V·(V+E))",
          ordenNota: "Dijkstra de los apuntes busca el mínimo recorriendo un vector: O(V²) por origen, O(V³) en total. Con montículo, O((V+E) log V) por origen.",
          fragmentos: ["floyd", "dijkstra_v2"],
        })}`;
      enlazar(s);
      crecimiento(M.$("#caCrec", s));
      datos(s);
      pista(s, 0);
    },
    alMostrar() {},
  };
  window.Pantallas.push(pantalla);

  function enlazar(s) {
    s.querySelectorAll("[data-a]").forEach((b) => b.addEventListener("click", () => {
      apuesta = b.dataset.a;
      s.querySelectorAll("[data-a]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    }));
    s.querySelectorAll("[data-e]").forEach((b) => b.addEventListener("click", () => {
      log = b.dataset.e === "log";
      s.querySelectorAll("[data-e]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      carreraId++;
      pista(s, 0);
    }));
    M.$("#caTam", s).addEventListener("change", (e) => { tam = +e.target.value; carreraId++; pista(s, 0); M.$("#caRes", s).classList.add("oculto"); });
    M.$("#caSalida", s).addEventListener("click", () => correr(s));
    pantalla.preparar = (i, ap) => { tam = i; M.$("#caTam", s).value = i; apuesta = ap; return correr(s); };
  }

  // Posición en la pista (0..1) para un tiempo t, según la escala.
  function escala(f) {
    const ts = ALG.map((a) => f[a.k]).filter((x) => x > 0);
    const max = Math.max(...ts), min = Math.min(...ts);
    if (!log) return { pos: (t) => Math.min(1, t / max), max, min, marcas: marcasLin(max) };
    const lo = Math.pow(10, Math.floor(Math.log10(min))), hi = Math.pow(10, Math.ceil(Math.log10(max)));
    return { pos: (t) => (t <= lo ? 0 : Math.min(1, Math.log10(t / lo) / Math.log10(hi / lo))), max, min, lo, hi, marcas: marcasLog(lo, hi) };
  }
  const marcasLin = (max) => { const p = Math.pow(10, Math.floor(Math.log10(max))); const paso = max / p > 5 ? p : max / p > 2 ? p / 2 : p / 5; const m = []; for (let x = 0; x <= max * 1.0001; x += paso) m.push(x); return m; };
  const marcasLog = (lo, hi) => { const m = []; for (let x = lo; x <= hi * 1.0001; x *= 10) m.push(x); return m; };
  const fmtS = (t) => (t === 0 ? "0" : t >= 1 ? `${M.fmt(t, 2)} s` : t >= 0.001 ? `${M.fmt(t * 1000, t >= 0.01 ? 0 : 1)} ms` : `${M.fmt(t * 1e6, 0)} µs`);

  // Dibuja la pista con los trenes en el instante "reloj" (segundos medidos).
  function pista(s, reloj) {
    const f = T[tam], svg = M.$("#caPista", s), e = escala(f);
    const movil = svg.clientWidth < 560;
    const W = movil ? 420 : 900, x0 = movil ? 20 : 220, x1 = W - (movil ? 30 : 110), alto = movil ? 82 : 66;
    svg.setAttribute("viewBox", `0 0 ${W} ${40 + ALG.length * alto + 30}`);
    svg.innerHTML = "";
    // marcas de la escala
    e.marcas.forEach((m) => {
      const x = x0 + (x1 - x0) * e.pos(m);
      M.el("line", { x1: x, y1: 26, x2: x, y2: 40 + ALG.length * alto, stroke: "#d5cfc0", "stroke-width": 1 }, svg);
      const t = M.el("text", { x, y: 18, "text-anchor": "middle", class: "sub" }, svg);
      t.textContent = fmtS(m).replace(" ", " ");
    });
    ALG.forEach((a, i) => {
      const y = 50 + i * alto + (movil ? 24 : 0), t = f[a.k];
      const et = M.el("text", movil ? { x: x0, y: y - 18, class: "nombre" } : { x: x0 - 16, y: y + 6, "text-anchor": "end", class: "nombre" }, svg);
      et.textContent = a.nombre;
      M.el("line", { x1: x0, y1: y, x2: x1, y2: y, stroke: "#e9e4d8", "stroke-width": 12, "stroke-linecap": "round" }, svg);
      if (t < 0) {
        const n = M.el("text", { x: x0 + 10, y: y + 5, class: "sub" }, svg);
        n.textContent = `no sale: ${a.orden} con ${M.fmt(f.nodos)} estaciones no se midió`;
        return;
      }
      const px = x0 + (x1 - x0) * e.pos(Math.min(reloj, t));
      M.el("line", { x1: x0, y1: y, x2: px, y2: y, stroke: a.color, "stroke-width": 12, "stroke-linecap": "round", "stroke-dasharray": a.trazo }, svg);
      M.el("circle", { cx: x0 + (x1 - x0) * e.pos(t), cy: y, r: 8, fill: "#fff", stroke: "#1b1b19", "stroke-width": 3 }, svg);
      const tren = M.el("g", { transform: `translate(${px},${y})` }, svg);
      M.el("rect", { x: -16, y: -10, width: 32, height: 20, rx: 6, fill: "#1b1b19" }, tren);
      M.el("rect", { x: -10, y: -4, width: 7, height: 7, fill: "#fff" }, tren);
      M.el("rect", { x: 3, y: -4, width: 7, height: 7, fill: "#fff" }, tren);
      if (reloj >= t) {
        const v = M.el("text", movil ? { x: x1, y: y - 18, "text-anchor": "end", class: "nombre" } : { x: x1 + 26, y: y + 6, class: "nombre" }, svg);
        v.textContent = fmtS(t);
      }
    });
    M.$("#caEscalaTxt", s).textContent = log ? "Escala logarítmica: cada marca, 10 veces más." : `Escala lineal: 0 a ${fmtS(e.max)}.`;
  }

  async function correr(s) {
    const id = ++carreraId;
    const f = T[tam], e = escala(f);
    const ts = ALG.map((a) => f[a.k]).filter((x) => x > 0);
    const max = Math.max(...ts);
    // la animación dura entre 3 y 8 s; se dice cuánto tiempo real representa
    const dur = Math.min(8000, Math.max(3000, 1500 + 6500 * Math.min(1, max / 5)));
    M.$("#caRes", s).classList.add("oculto");
    await M.anima(dur, (p) => {
      if (id !== carreraId) return;
      const reloj = log ? (p === 0 ? 0 : e.lo * Math.pow(e.hi / e.lo, p)) : p * max;
      pista(s, Math.min(reloj, max));
      M.$("#caReloj", s).innerHTML = `Reloj: <b>${fmtS(Math.min(reloj, max))}</b> · ${M.fmt(dur / 1000, 1)} s de animación = ${fmtS(max)} medidos`;
    });
    if (id !== carreraId) return;
    resultado(s);
  }

  function resultado(s) {
    const f = T[tam];
    const corren = ALG.filter((a) => f[a.k] > 0).sort((a, b) => f[a.k] - f[b.k]);
    const ultimo = corren.at(-1), primero = corren[0];
    const fuera = ALG.filter((a) => f[a.k] < 0);
    const res = M.$("#caRes", s);
    let txt = `<span class="grande">Gana ${primero.nombre}. Llega el último ${ultimo.nombre}.</span>`;
    if (apuesta) {
      const a = ALG.find((x) => x.k === apuesta);
      txt += `<p>${apuesta === ultimo.k ? "Acertaste." : f[apuesta] < 0 ? `Apostaste por ${a.nombre}, que ni siquiera sale con este tamaño.` : `Apostaste por ${a.nombre}.`}</p>`;
    }
    txt += `<p>${ultimo.nombre} tarda ${M.fmt(f[ultimo.k] / f[primero.k], 0)} veces lo que ${primero.nombre} con ${M.fmt(f.nodos)} estaciones.`;
    if (f.floyd > 0 && f.dijkstra_v2 > 0) txt += ` Floyd y Dijkstra de los apuntes son los dos O(V³), pero Floyd tiene un bucle más sencillo: ${M.fmt(f.dijkstra_v2 / f.floyd, 1)} veces más rápido.`;
    if (fuera.length) txt += ` ${fuera.map((a) => a.nombre).join(" y ")} no ${fuera.length === 1 ? "se midió" : "se midieron"} con la red completa: con O(V³) y ${M.fmt(f.nodos)} estaciones se dejaron fuera por lentos.`;
    txt += `</p>`;
    res.innerHTML = txt;
    res.classList.remove("oculto");
  }

  // Tiempo frente a tamaño en ejes logarítmicos, dibujado como líneas de metro.
  function crecimiento(svg) {
    const movil = svg.clientWidth < 560;
    const W = movil ? 420 : 900, H = movil ? 380 : 420;
    svg.setAttribute("viewBox", `0 0 ${W} ${H + (movil ? 80 : 0)}`);
    const x0 = movil ? 46 : 80, x1 = W - (movil ? 20 : 190), y0 = H - 40, y1 = 20;
    const ns = T.map((f) => f.nodos), todos = T.flatMap((f) => ALG.map((a) => f[a.k])).filter((x) => x > 0);
    const lx = (n) => x0 + (x1 - x0) * Math.log10(n / ns[0]) / Math.log10(ns.at(-1) / ns[0]);
    const tlo = Math.pow(10, Math.floor(Math.log10(Math.min(...todos)))), thi = Math.pow(10, Math.ceil(Math.log10(Math.max(...todos))));
    const ly = (t) => y0 - (y0 - y1) * Math.log10(t / tlo) / Math.log10(thi / tlo);
    for (let t = tlo; t <= thi * 1.0001; t *= 10) {
      M.el("line", { x1: x0, y1: ly(t), x2: x1, y2: ly(t), stroke: "#e9e4d8", "stroke-width": 1 }, svg);
      const e = M.el("text", { x: x0 - 8, y: ly(t) + 4, "text-anchor": "end", class: "sub" }, svg);
      e.textContent = fmtS(t);
    }
    ns.forEach((n) => { const e = M.el("text", { x: lx(n), y: y0 + 24, "text-anchor": "middle", class: "sub" }, svg); e.textContent = M.fmt(n); });
    const etiquetas = [];
    ALG.forEach((a) => {
      const pts = T.filter((f) => f[a.k] > 0).map((f) => [lx(f.nodos), ly(f[a.k])]);
      M.el("polyline", { points: pts.map((p) => p.join(",")).join(" "), fill: "none", stroke: a.color, "stroke-width": 7, "stroke-dasharray": a.trazo, "stroke-linejoin": "round" }, svg);
      pts.forEach(([x, y]) => M.el("circle", { cx: x, cy: y, r: 6, fill: "#fff", stroke: "#1b1b19", "stroke-width": 3 }, svg));
      etiquetas.push({ a, x: pts.at(-1)[0], y: pts.at(-1)[1] });
    });
    // etiquetas directas al final de cada línea, separadas para que no se pisen
    etiquetas.sort((p, q) => p.y - q.y);
    for (let i = 1; i < etiquetas.length; i++) if (etiquetas[i].y - etiquetas[i - 1].y < 20) etiquetas[i].y = etiquetas[i - 1].y + 20;
    if (movil) {  // en móvil no caben al final de las líneas: leyenda con el trazo de cada una
      ALG.forEach((a, i) => {
        const x = 20 + (i % 2) * 200, y = H + 20 + Math.floor(i / 2) * 34;
        M.el("line", { x1: x, y1: y, x2: x + 44, y2: y, stroke: a.color, "stroke-width": 7, "stroke-dasharray": a.trazo }, svg);
        const t = M.el("text", { x: x + 54, y: y + 5, class: "nombre", "font-size": 15 }, svg);
        t.textContent = a.nombre;
      });
      return;
    }
    etiquetas.forEach(({ a, x, y }) => {
      const t = M.el("text", { x: x + 14, y: y + 5, class: "nombre nombre-fondo" }, svg);
      t.textContent = a.nombre;
    });
  }

  function datos(s) {
    const g = (k, a, b) => T[b][k] / T[a][k];
    const i1 = T.findIndex((f) => f.nodos === 1000), i2 = T.findIndex((f) => f.nodos === 2000), iN = T.length - 1;
    M.$("#caDatos", s).innerHTML = `
      <div class="dato"><b>${M.fmt(g("floyd", i1, i2), 1)}×</b><span>Floyd al pasar de 1000 a 2000 estaciones (V³ predice 8×)</span></div>
      <div class="dato"><b>${M.fmt(g("bfs", i1, i2), 1)}×</b><span>BFS en el mismo salto: crece con los enlaces, que pasan de ${M.fmt(T[i1].aristas)} a ${M.fmt(T[i2].aristas)}</span></div>
      <div class="dato"><b>${fmtS(T[iN].bfs)}</b><span>BFS desde las ${M.fmt(T[iN].nodos)} estaciones: todas las distancias de Wikispeedia</span></div>`;
  }
})();
