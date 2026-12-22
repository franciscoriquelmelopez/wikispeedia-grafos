// p3_soloida.js — Pantalla 3, componentes fuertemente conexas: "Billete solo de ida".
(function () {
  "use strict";
  const M = window.Metro, D = M.D, G = M.G, N = window.Nucleo;
  const f1 = D.fase1;
  window.Pantallas = window.Pantallas || [];
  const MAX = 10;
  const titulo = (v) => M.esc(G.titulos[v]);

  let tipo, inv;
  const datos = () => {
    if (!tipo) { tipo = N.soloIda(G.ady, G.scc); inv = N.traspuesto(G.ady); }
  };
  // Destino del reto: una estación de la entrada que tiene enlaces de entrada, pero todos
  // vienen de estaciones a las que nadie enlaza. Se elige la de más salidas (la más "normal").
  function elegirReto() {
    datos();
    let mejor = -1;
    for (let v = 0; v < G.ady.length; v++) {
      if (tipo[v] !== "E" || inv[v].length === 0) continue;
      if (!inv[v].every((u) => inv[u].length === 0)) continue;
      if (mejor < 0 || G.ady[v].length > G.ady[mejor].length) mejor = v;
    }
    return mejor;
  }

  const pantalla = {
    id: "soloida", num: 3, corto: "3 Solo ida", titulo: "Billete solo de ida", alg: "SCC",
    montar(s) {
      datos();
      const meta = elegirReto();
      // origen: la estación de la gran componente cuyo título aparece dentro del de la meta
      // (la más larga); si no hay ninguna, la más enlazada
      let origen = -1;
      G.titulos.forEach((t, v) => {
        if (G.scc[v] && t.length > 3 && G.titulos[meta].includes(t) && (origen < 0 || t.length > G.titulos[origen].length)) origen = v;
      });
      if (origen < 0) origen = M.gradoEnt.indexOf(Math.max(...M.gradoEnt));
      const sinEntrada = f1.sin_enlaces_entrada;
      const cuenta = (c) => tipo.filter((x) => x === c).length;
      const entradaSinEnlaces = tipo.filter((x, v) => x === "E" && inv[v].length === 0).length;
      s.innerHTML = `
        <header class="cartel"><span class="num">3</span><h2 id="t-soloida">Billete solo de ida</h2><span class="alg">SCC</span></header>
        <p class="reto">Llega a <span id="sMeta">${titulo(meta)}</span>. Tienes ${MAX} paradas.
          <small>Sales de ${titulo(origen)}. En cada estación eliges un enlace. ${titulo(meta)} tiene ${G.ady[meta].length} enlaces de salida, así que no parece un sitio raro.</small></p>
        <div class="juego" id="sJuego">
          <div class="leyenda-esc"><span class="contador" id="sCont"></span><span><button class="boton discreto" id="sRendir">Me rindo</button></span></div>
          <div class="anden" id="sAnden"></div>
          <div class="campo" style="margin:.6rem 0"><label for="sFiltro">Buscar salida</label><input id="sFiltro" autocomplete="off" placeholder="Filtra los enlaces de esta estación"></div>
          <div class="salidas" id="sSalidas" role="list"></div>
          <p class="nota" id="sRastro"></p>
        </div>
        <div class="hallazgo oculto" id="sRes" aria-live="polite"></div>

        <div class="escenario" style="margin-top:1.2rem">
          <div class="leyenda-esc"><span class="contador">La red por componentes fuertemente conexas</span><span>Flechas: sentido en el que se puede viajar.</span></div>
          <svg class="svg-metro" id="sPajarita" viewBox="0 0 900 380" role="img" aria-label="Estructura en pajarita de la red"></svg>
        </div>
        <div class="datos-fila">
          <div class="dato"><b>${M.fmt(f1.scc_gigante)}</b><span>estaciones (${M.fmt(100 * f1.scc_gigante / f1.articulos, 0)}%) en la gran componente: desde cualquiera se llega a cualquiera y se vuelve</span></div>
          <div class="dato"><b>${M.fmt(cuenta("E"))}</b><span>solo de salida: se va de ellas a la red, pero la red no las devuelve. ${M.fmt(entradaSinEnlaces)} no tienen ni un enlace de entrada</span></div>
          <div class="dato"><b>${M.fmt(cuenta("S"))}</b><span>fondos de saco: se llega desde la red y no tienen ni un enlace de salida</span></div>
          <div class="dato"><b>${M.fmt(f1.scc_numero)}</b><span>componentes en total; ${M.fmt(f1.scc_de_tamano_1)} son una sola estación. La segunda mayor tiene ${f1.scc_tamanos_mayores[1]}</span></div>
        </div>
        <p class="nota">${M.fmt(sinEntrada)} artículos no reciben ningún enlace de otro artículo del juego. Se pueden usar como salida, nunca como destino.</p>
        ${M.comoFunciona({
          pasos: [
            "Primer recorrido en profundidad sobre el grafo: cada estación se apunta en una lista cuando termina (orden de finalización).",
            "Se invierte el sentido de todos los enlaces (grafo traspuesto).",
            "Segundo recorrido en profundidad sobre el traspuesto, empezando por la última estación en terminar. Todo lo que alcanza es una componente.",
            "Se repite con la siguiente no asignada. Cada árbol de este segundo recorrido es una componente fuertemente conexa.",
            "Juntando cada componente en un nodo sale un grafo sin ciclos (el proyecto lo comprueba: " + f1.grafo_reducido_nodos + " nodos, " + f1.grafo_reducido_aristas + " aristas, acíclico).",
          ],
          orden: "O(|V| + |E|)",
          ordenNota: `Dos recorridos en profundidad y un traspuesto. El C++ lo hace en ${M.fmt(1000 * D.tiempos1.scc_s, 1)} ms. Los apuntes lo llaman Tarjan; el método de los dos recorridos es el de Kosaraju.`,
          fragmentos: ["scc_numerar", "scc_asignar", "scc"],
        })}`;
      pajarita(M.$("#sPajarita", s), cuenta);
      juego(s, origen, meta);
    },
  };
  window.Pantallas.push(pantalla);

  function juego(s, origen, meta) {
    let actual = origen, paradas = 0, fin = false;
    const rastro = [origen];
    const pintar = () => {
      const l = M.lineaDe(actual);
      M.$("#sAnden", s).innerHTML = `<div class="anden-cartel">${M.insignia(l)} <b>${titulo(actual)}</b>
        <span class="nota">${G.ady[actual].length} salidas</span></div>`;
      M.$("#sCont", s).innerHTML = `Paradas <b>${paradas}</b> / ${MAX}`;
      M.$("#sRastro", s).innerHTML = rastro.map(titulo).join(" → ");
      const f = M.$("#sFiltro", s).value.trim().toLowerCase();
      const ops = G.ady[actual].filter((u) => !f || G.titulos[u].toLowerCase().includes(f))
        .sort((a, b) => G.titulos[a].localeCompare(G.titulos[b]));
      M.$("#sSalidas", s).innerHTML = fin ? "" : ops.map((u) =>
        `<button class="salida" data-v="${u}" role="listitem">${M.insignia(M.lineaDe(u))} ${titulo(u)}</button>`).join("") ||
        `<p class="nota">Ninguna salida con ese nombre.</p>`;
    };
    M.$("#sFiltro", s).addEventListener("input", pintar);
    M.$("#sSalidas", s).addEventListener("click", (e) => {
      const b = e.target.closest("button.salida");
      if (!b || fin) return;
      actual = +b.dataset.v; paradas++; rastro.push(actual);
      M.$("#sFiltro", s).value = "";
      if (actual === meta) { fin = true; revelar(s, origen, meta, rastro, true); }
      else if (paradas >= MAX) { fin = true; revelar(s, origen, meta, rastro, false); }
      pintar();
    });
    M.$("#sRendir", s).addEventListener("click", () => { if (!fin) { fin = true; revelar(s, origen, meta, rastro, false); pintar(); } });
    pantalla.preparar = () => { fin = true; revelar(s, origen, meta, rastro, false); pintar(); };  // demo
    pintar();
  }

  function revelar(s, origen, meta, rastro, llego) {
    const res = M.$("#sRes", s);
    const quien = inv[meta];
    const alcanzables = N.bfs(G.ady, origen).orden.length - 1;
    const ultima = rastro[rastro.length - 1];
    const desdeUltima = N.bfs(G.ady, ultima).dist[meta];
    res.innerHTML = llego
      ? `<span class="grande">Llegaste. No debería ser posible.</span><p>Avisa: o los datos han cambiado o hay un error.</p>`
      : `<span class="grande">No había forma.</span>
        <p>Desde ${titulo(origen)} se llega a ${M.fmt(alcanzables)} estaciones, y ${titulo(meta)} no es una de ellas
        ${desdeUltima < 0 ? "(tampoco desde donde te quedaste)" : ""}.
        Solo ${quien.length === 1 ? "la enlaza" : "la enlazan"} ${quien.map(titulo).join(", ")},
        y a ${quien.length === 1 ? "esa estación" : "esas estaciones"} no ${quien.length === 1 ? "la" : "las"} enlaza nadie.</p>
        <p>${titulo(meta)} es de solo ida: desde ella se sale a toda la red, pero la red no tiene billete de vuelta.
        Está fuera de la gran componente fuertemente conexa.</p>`;
    res.classList.remove("oculto");
    res.scrollIntoView({ block: "nearest", behavior: M.reducido.matches ? "auto" : "smooth" });
  }

  // Diagrama de pajarita como plano de metro: línea circular en el centro (ida y vuelta),
  // ramales de un solo sentido con flechas a los lados. En móvil se traspone (vertical).
  function pajarita(svg, cuenta) {
    const el = M.el;
    const movil = svg.clientWidth < 560;
    const T = movil ? (x, y) => [y + 25, x - 20] : (x, y) => [x, y];  // coordenadas
    svg.setAttribute("viewBox", movil ? "0 0 400 900" : "0 0 900 380");
    const defs = el("defs", {}, svg);
    const mk = el("marker", { id: "flecha", viewBox: "0 0 10 10", refX: 5, refY: 5, markerWidth: 3.2, markerHeight: 3.2, orient: "auto" }, defs);
    el("path", { d: "M0,0 L10,5 L0,10 z", fill: "#1b1b19" }, mk);
    const circ = (x, y, a) => { const [X, Y] = T(x, y); return el("circle", { cx: X, cy: Y, ...a }, svg); };
    const cx = 450, cy = 175, r = 95;
    circ(cx, cy, { r, fill: "none", stroke: "#10284f", "stroke-width": 14 });
    [0, 90, 180, 270].forEach((a) => circ(cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180), { r: 9, fill: "#fff", stroke: "#1b1b19", "stroke-width": 4 }));
    const t = (x, y, txt, cls = "nombre", anchor = "middle") => { const e = el("text", { x, y, "text-anchor": anchor, class: cls + " nombre-fondo" }, svg); e.textContent = txt; return e; };
    const [gx, gy] = T(cx, cy);
    t(gx, gy - 6, M.fmt(f1.scc_gigante)).setAttribute("font-size", 30);
    t(gx, gy + 18, "ida y vuelta", "sub");
    const ramal = (pts, flechas) => {
      el("polyline", { points: pts.map((p) => T(...p).join(",")).join(" "), fill: "none", stroke: "#8f8c84", "stroke-width": 12, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
      flechas.forEach(([x1, y1, x2, y2]) => {
        const [a, b] = T(x1, y1), [c, d] = T(x2, y2);
        el("line", { x1: a, y1: b, x2: c, y2: d, stroke: "#1b1b19", "stroke-width": 3, "marker-end": "url(#flecha)" }, svg);
      });
    };
    // ramal de entrada: diagonal a 45° y tramo recto hacia el círculo
    ramal([[90, 85], [150, 85], [240, 175], [cx - r, 175]], [[178, 113, 208, 143], [290, 175, 330, 175]]);
    circ(90, 85, { r: 13, fill: "#fff", stroke: "#1b1b19", "stroke-width": 6 });
    // ramal de salida: termina en topera
    ramal([[cx + r, 175], [660, 175], [750, 265], [810, 265]], [[570, 175, 610, 175], [690, 205, 720, 235]]);
    const [p1x, p1y] = T(812, 245), [p2x, p2y] = T(812, 285);
    el("line", { x1: p1x, y1: p1y, x2: p2x, y2: p2y, stroke: "#1b1b19", "stroke-width": 8 }, svg);
    const E = `${M.fmt(cuenta("E"))} de solo salida`, S = `${M.fmt(cuenta("S"))} fondos de saco`;
    if (movil) {
      t(140, 75, E, "nombre", "start"); t(140, 95, "se va a la red; no se vuelve", "sub", "start");
      t(255, 790, S, "nombre", "end"); t(255, 808, "se llega; no hay salida", "sub", "end");
    } else {
      t(60, 45, E, "nombre", "start"); t(60, 130, "se va a la red; no se vuelve", "sub", "start");
      t(840, 220, S, "nombre", "end"); t(840, 312, "se llega; no hay salida", "sub", "end");
    }
    // sueltas
    const ax = movil ? 200 : 450, ay = movil ? 850 : 335;
    for (let i = 0; i < Math.min(cuenta("R"), 15); i++) el("circle", { cx: ax - 7 * 14 + i * 14, cy: ay, r: 4.5, fill: "#fff", stroke: "#8f8c84", "stroke-width": 2 }, svg);
    t(ax, ay + 30, movil ? `${M.fmt(cuenta("R"))} sueltas: sin conexión con la red` : `${M.fmt(cuenta("R"))} sueltas: ni llegan a la red ni se llega a ellas`, "sub");
  }
})();
