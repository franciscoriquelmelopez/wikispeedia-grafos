// p7_plano.js — Pantalla 7, Kruskal entre temas: "Plano de la red".
// Las aristas y su orden salen de kruskalPasos sobre la matriz de pesos de fase5; las
// pruebas comprueban que el árbol resultante es el mismo que el del C++.
(function () {
  "use strict";
  const M = window.Metro, D = M.D, G = M.G, N = window.Nucleo;
  const F5 = D.fase5;
  window.Pantallas = window.Pantallas || [];
  let modo = "kruskal_temas_corregido";
  let corriendo = 0;  // id de la animación en curso
  let pasoManual = null;

  const lineaTema = (nombre) => M.LINEAS[G.temas.indexOf(nombre)] || M.SIN_LINEA;

  const pantalla = {
    id: "plano", num: 7, corto: "7 Plano", titulo: "Plano de la red", alg: "Kruskal",
    montar(s) {
      const c = F5.kruskal_temas_corregido, b = F5.kruskal_temas;
      const nb = b.nodos.map((n) => n.nombre), nc = c.nodos.map((n) => n.nombre);
      const centroBruto = b.nodos.reduce((m, n, i) => (n.grado_en_arbol > b.nodos[m].grado_en_arbol ? i : m), 0);
      const e0 = c.aristas_arbol[0];
      s.innerHTML = `
        <header class="cartel"><span class="num">7</span><h2 id="t-plano">Plano de la red</h2><span class="alg">Kruskal</span></header>
        <p class="reto">Hay que unir las ${c.nodos.length} líneas con el mínimo de vía. ¿Qué líneas quedan juntas?
          <small>Cada línea es un tema. Coste de unir dos líneas: lo lejos que están sus estaciones (paradas de media). Kruskal coge siempre la conexión más barata que no cierre un círculo.</small></p>
        <div class="mando">
          <div class="campo"><span class="etq" id="plEtq">Distancia</span>
            <div class="segmentado" role="group" aria-labelledby="plEtq">
              <button data-m="kruskal_temas_corregido" aria-pressed="true">Corregida</button>
              <button data-m="kruskal_temas" aria-pressed="false">Bruta</button>
            </div></div>
          <button class="boton principal" id="plTrazar">Trazar</button>
          <button class="boton discreto" id="plPaso">Paso a paso</button>
        </div>
        <p class="nota" id="plModoNota"></p>
        <div class="plano-grid">
          <div class="escenario">
            <div class="leyenda-esc"><span class="contador" id="plCont"></span><span>Gruesa: vía construida. Discontinua tachada: descartada por cerrar un círculo.</span></div>
            <div class="plano-scroll"><svg class="svg-metro" id="plSvg" viewBox="0 0 900 620" role="img" aria-label="Árbol de expansión mínima entre temas"></svg></div>
            <p class="nota solo-movil">Desliza el plano hacia los lados.</p>
          </div>
          <ol class="bitacora" id="plLog" aria-live="polite" aria-label="Aristas consideradas"></ol>
        </div>
        <div class="hallazgo oculto" id="plRes"></div>
        <div class="datos-fila">
          <div class="dato"><b>${M.fmt(e0.peso, 3)}</b><span>la pareja más cercana con la distancia corregida: ${lineaTema(nc[e0.a]).nombre} y ${lineaTema(nc[e0.b]).nombre}</span></div>
          <div class="dato"><b>${b.nodos[centroBruto].grado_en_arbol}</b><span>de las ${b.nodos.length - 1} vías de la distancia bruta salen de ${lineaTema(nb[centroBruto]).nombre}</span></div>
          <div class="dato"><b>${c.coinciden && b.coinciden ? "Sí" : "No"}</b><span>coincide el coste con el de Prim en las dos versiones (${M.fmt(c.coste_prim, 4)} y ${M.fmt(b.coste_prim, 4)})</span></div>
        </div>
        ${M.comoFunciona({
          pasos: [
            "Se ordenan todas las conexiones posibles entre líneas por coste (empates: por número de línea).",
            "Se recorren en ese orden. Cada línea empieza siendo su propio grupo (Union-Find).",
            "Si los dos extremos están en grupos distintos, la conexión entra en el árbol y los grupos se unen.",
            "Si ya estaban en el mismo grupo, la conexión cerraría un círculo: se descarta.",
            "Se para al tener k − 1 conexiones. El proyecto comprueba que Prim, O(k²), da el mismo coste.",
          ],
          orden: "O(|E| log |E|)",
          ordenNota: `Por la ordenación. Con Union-Find (compresión de caminos y unión por rango) cada consulta es casi O(1). Aquí |E| = ${(c.nodos.length * (c.nodos.length - 1)) / 2} posibles conexiones.`,
          fragmentos: ["kruskal", "union_find"],
        })}`;
      enlazar(s);
      preparar(s);
    },
  };
  window.Pantallas.push(pantalla);

  function enlazar(s) {
    s.querySelectorAll(".segmentado button").forEach((b) => b.addEventListener("click", () => {
      modo = b.dataset.m;
      s.querySelectorAll(".segmentado button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      preparar(s);
    }));
    M.$("#plTrazar", s).addEventListener("click", () => trazar(s, false));
    M.$("#plPaso", s).addEventListener("click", () => (pasoManual ? pasoManual() : trazar(s, true)));
    pantalla.preparar = () => trazar(s, false);
  }

  // ---------------------------------------------------------- disposición
  // Árbol en capas a los dos lados de su centro (como un plano de metro): la profundidad da
  // la x, las hojas reparten la y. Cada vía va recta, baja a 45° y vuelve a ir recta.
  // En móvil se trasponen los ejes.
  function disposicion(k, aristas, W, H, movil) {
    const ady = Array.from({ length: k }, () => []);
    aristas.forEach(({ a, b }) => { ady[a].push(b); ady[b].push(a); });
    const bfsD = (r) => { const d = new Array(k).fill(-1), q = [r]; d[r] = 0; for (let i = 0; i < q.length; i++) for (const u of ady[q[i]]) if (d[u] < 0) { d[u] = d[q[i]] + 1; q.push(u); } return d; };
    let raiz = 0, mejor = Infinity;
    for (let v = 0; v < k; v++) { const e = Math.max(...bfsD(v)); if (e < mejor || (e === mejor && ady[v].length > ady[raiz].length)) { mejor = e; raiz = v; } }
    const hijos = Array.from({ length: k }, () => []), tam = new Array(k).fill(1), prof = new Array(k).fill(0);
    const orden = [raiz], padre = new Array(k).fill(-1);
    padre[raiz] = raiz;
    for (let i = 0; i < orden.length; i++) for (const u of ady[orden[i]]) if (padre[u] < 0) { padre[u] = orden[i]; hijos[orden[i]].push(u); prof[u] = prof[orden[i]] + 1; orden.push(u); }
    for (let i = orden.length - 1; i > 0; i--) tam[padre[orden[i]]] += tam[orden[i]];
    hijos.forEach((h) => h.sort((a, b) => tam[b] - tam[a]));
    // reparto de los hijos de la raíz a derecha (+1) e izquierda (−1), equilibrando tamaños
    const lado = new Array(k).fill(0);
    let sd = 0, si = 0;
    for (const h of hijos[raiz]) { if (sd <= si) { lado[h] = 1; sd += tam[h]; } else { lado[h] = -1; si += tam[h]; } }
    for (const v of orden) if (v !== raiz && padre[v] !== raiz) lado[v] = lado[padre[v]];
    const hojas = (l) => orden.filter((v) => v !== raiz && lado[v] === l && hijos[v].length === 0).length;
    const maxProf = Math.max(1, ...prof);
    // ejes "lógicos": a = profundidad (horizontal en escritorio), b = reparto (vertical)
    const A = movil ? H : W, B = movil ? W : H;
    const da = (A / 2 - 70) / maxProf, filas = Math.max(hojas(1), hojas(-1), 1);
    const db = Math.min(movil ? 70 : 95, (B - 80) / filas);
    const pa = new Array(k), pb = new Array(k);
    for (const l of [1, -1]) {
      let slot = 0;
      const n = hojas(l);
      const colocar = (v) => {
        pa[v] = A / 2 + l * prof[v] * da;
        if (!hijos[v].length) { pb[v] = B / 2 + (slot++ - (n - 1) / 2) * db; return; }
        hijos[v].forEach(colocar);
        pb[v] = pb[hijos[v][0]];  // sigue recto hacia el hijo mayor: la línea principal no se tuerce
      };
      hijos[raiz].filter((h) => lado[h] === l).forEach(colocar);
    }
    pa[raiz] = A / 2; pb[raiz] = B / 2;
    const P = (a, b) => (movil ? [b, a] : [a, b]);
    const pos = pa.map((a, v) => P(a, pb[v]));
    // camino de cada vía del árbol (padre -> hijo): recta, 45°, recta
    const via = new Map();
    for (const v of orden) {
      if (v === raiz) continue;
      const u = padre[v], a0 = pa[u], b0 = pb[u], a1 = pa[v], b1 = pb[v];
      const sa = Math.sign(a1 - a0), dbv = b1 - b0, diag = Math.min(Math.abs(dbv), Math.abs(a1 - a0) - 18);
      let pts;
      if (Math.abs(dbv) <= Math.abs(a1 - a0) - 18) {
        const am = a1 - sa * (18 + diag);
        pts = [[a0, b0], [am, b0], [am + sa * diag, b1], [a1, b1]];
      } else {  // demasiado desnivel: tramo vertical, 45° y recta
        const bm = b1 - Math.sign(dbv) * diag;
        pts = [[a0, b0], [a0, bm], [a0 + sa * diag, b1], [a1, b1]];
      }
      via.set(Math.min(u, v) + "-" + Math.max(u, v), pts.map(([a, b]) => P(a, b)));
    }
    return { pos, via };
  }

  let actual = null;
  function preparar(s) {
    corriendo++;
    pasoManual = null;
    const K = F5[modo];
    const k = K.nodos.length;
    const pesos = K.pesos.map((f, a) => f.map((x, b) => (a === b ? Infinity : x)));
    const pasos = N.kruskalPasos(pesos);
    const svg = M.$("#plSvg", s);
    const movil = false;  // en pantallas estrechas el plano se desplaza en horizontal (ver CSS)
    const W = 900, H = 620;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const { pos, via } = disposicion(k, K.aristas_arbol, W, H, movil);
    actual = { K, k, pasos, pos, via, svg, W, H, movil };
    M.$("#plModoNota", s).textContent = modo === "kruskal_temas"
      ? "Bruta: paradas de media entre las estaciones de las dos líneas."
      : "Corregida: a la distancia bruta se le resta lo cerca que está cada línea de todo lo demás. Negativo: más cerca de lo esperable.";
    dibujarBase(s);
    const bb = svg.getBBox();  // ajusta el lienzo a lo dibujado
    svg.setAttribute("viewBox", `${Math.min(0, bb.x - 20)} ${bb.y - 20} ${Math.max(W, bb.x + bb.width + 20) - Math.min(0, bb.x - 20)} ${bb.height + 40}`);
    M.$("#plLog", s).innerHTML = "";
    M.$("#plRes", s).classList.add("oculto");
    M.$("#plCont", s).innerHTML = `<b>0</b> / ${k - 1} vías`;
  }

  function dibujarBase(s) {
    const { K, k, pos, svg, movil } = actual;
    svg.innerHTML = "";
    actual.capaDesc = M.el("g", {}, svg);
    actual.capaVia = M.el("g", {}, svg);
    actual.capaEst = M.el("g", {}, svg);
    const max = Math.max(...K.nodos.map((n) => n.articulos));
    K.nodos.forEach((n, i) => {
      const l = lineaTema(n.nombre), [x, y] = pos[i];
      const r = 10 + 12 * Math.sqrt(n.articulos / max);
      M.el("circle", { cx: x, cy: y, r, fill: "#fff", stroke: l.color, "stroke-width": 7 }, actual.capaEst);
      const b = M.el("g", { transform: `translate(${x - 11},${y - 10})` }, actual.capaEst);
      M.el("rect", { width: 22, height: 20, rx: 4, fill: l.color }, b);
      const tn = M.el("text", { x: 11, y: 15, "text-anchor": "middle", "font-size": 13, "font-weight": 700, style: `fill:${l.texto}` }, b);
      tn.textContent = l.num;
      // etiquetas en diagonal, como en los planos de metro: no chocan con las vecinas
      const t = movil
        ? M.el("text", { x: x + r + 8, y: y + 5, class: "nombre nombre-fondo", "font-size": 15 }, actual.capaEst)
        : M.el("text", { x: x + r * 0.7 + 4, y: y - r * 0.7 - 4, transform: `rotate(-40 ${x + r * 0.7 + 4} ${y - r * 0.7 - 4})`, class: "nombre nombre-fondo", "font-size": 16 }, actual.capaEst);
      t.textContent = l.nombre;
      M.el("title", {}, t).textContent = `${l.nombre} · ${n.articulos} artículos`;
    });
  }

  async function trazar(s, manual) {
    preparar(s);
    const id = corriendo;
    const { K, k, pasos, pos } = actual;
    const nombres = K.nodos.map((n) => lineaTema(n.nombre));
    let aceptadas = 0, descartadas = 0;
    const log = M.$("#plLog", s);
    const fmtw = (w) => M.fmt(w, modo === "kruskal_temas" ? 2 : 3);
    const esperar = manual ? () => new Promise((r) => { pasoManual = r; M.$("#plPaso", s).textContent = "Siguiente"; }) : () => M.anima(M.estado.rapido ? 60 : pasos.length > 40 ? 160 : 420, () => {});
    for (const p of pasos) {
      if (id !== corriendo) return;
      const [a, b] = [pos[p.u], pos[p.v]];
      const li = document.createElement("li");
      li.className = p.acepta ? "si" : "no";
      li.innerHTML = `${M.insignia(nombres[p.u])} ${M.insignia(nombres[p.v])} <span class="par">${nombres[p.u].nombre} – ${nombres[p.v].nombre}</span> <b>${fmtw(p.w)}</b> <em>${p.acepta ? "vía" : "círculo"}</em>`;
      log.prepend(li);
      while (log.children.length > 9) log.lastChild.remove();
      if (p.acepta) {
        aceptadas++;
        const pts = actual.via.get(Math.min(p.u, p.v) + "-" + Math.max(p.u, p.v)) || [a, b];
        const ln = M.el("polyline", { points: pts.map((q) => q.join(",")).join(" "), fill: "none", stroke: "#1b1b19", "stroke-width": 12,
          "stroke-linecap": "round", "stroke-linejoin": "round", pathLength: 1, "stroke-dasharray": "0 1" }, actual.capaVia);
        await M.anima(manual ? 250 : M.estado.rapido ? 200 : 380, (t) => ln.setAttribute("stroke-dasharray", `${t} 1`));
        ln.removeAttribute("stroke-dasharray");
      } else {
        descartadas++;
        const g = M.el("g", { opacity: 1 }, actual.capaDesc);
        M.el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "#c62828", "stroke-width": 3, "stroke-dasharray": "7 6" }, g);
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        M.el("path", { d: `M${mx - 7},${my - 7}L${mx + 7},${my + 7}M${mx + 7},${my - 7}L${mx - 7},${my + 7}`, stroke: "#c62828", "stroke-width": 3 }, g);
        await M.anima(manual ? 200 : M.estado.rapido ? 120 : 260, () => {});
        g.querySelector("line").setAttribute("stroke", "#c9c3b5");
        g.querySelector("path").setAttribute("stroke", "#c9c3b5");
      }
      M.$("#plCont", s).innerHTML = `<b>${aceptadas}</b> / ${k - 1} vías · ${descartadas} descartadas`;
      await esperar();
    }
    pasoManual = null;
    M.$("#plPaso", s).textContent = "Paso a paso";
    if (id !== corriendo) return;
    final(s, aceptadas, descartadas);
  }

  function final(s, aceptadas, descartadas) {
    const { K } = actual;
    const nombres = K.nodos.map((n) => lineaTema(n.nombre));
    const res = M.$("#plRes", s);
    const grados = K.nodos.map((n) => n.grado_en_arbol);
    const centro = grados.indexOf(Math.max(...grados));
    const coste = K.aristas_arbol.reduce((x, e) => x + e.peso, 0);
    if (modo === "kruskal_temas") {
      res.innerHTML = `<span class="grande">Todo pasa por ${nombres[centro].nombre}.</span>
        <p>Con la distancia bruta, ${grados[centro]} de las ${aceptadas} vías salen de ${nombres[centro].nombre}: está cerca de todo, así que siempre es la conexión más barata.
        Es cierto y no dice nada de qué temas se parecen. Por eso existe la versión corregida.</p>
        <p class="nota">${descartadas} conexiones descartadas por cerrar un círculo. Coste total ${M.fmt(coste, 4)}, igual que el del C++ (${M.fmt(K.coste_kruskal, 4)}).</p>`;
    } else {
      const e = K.aristas_arbol;
      res.innerHTML = `<span class="grande">${nombres[e[0].a].nombre} y ${nombres[e[0].b].nombre}, primero.</span>
        <p>Quitando lo cerca que está cada línea de todo, quedan parejas con sentido: ${e.slice(1, 4).map((x) => `${nombres[x.a].nombre} – ${nombres[x.b].nombre}`).join(", ")}.
        ${nombres[centro].nombre} es el mayor intercambiador del plano, con ${grados[centro]} vías.</p>
        <p class="nota">${descartadas} conexiones descartadas por cerrar un círculo. Coste total ${M.fmt(coste, 4)}, igual que el del C++ (${M.fmt(K.coste_kruskal, 4)}).</p>`;
    }
    res.classList.remove("oculto");
  }
})();
