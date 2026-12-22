// p6_cerrada.js — Pantalla 6, puntos de articulación: "Estación cerrada".
(function () {
  "use strict";
  const M = window.Metro, D = M.D, G = M.G, N = window.Nucleo;
  const A = D.fase5.articulacion, R = D.fase5.robustez;
  window.Pantallas = window.Pantallas || [];
  const titulo = (v) => M.esc(G.titulos[v]);
  let und = null;
  let record = 0;

  const pantalla = {
    id: "cerrada", num: 6, corto: "6 Cerrada", titulo: "Estación cerrada", alg: "Articulación",
    montar(s) {
      und = N.noDirigido(G.ady);
      const masGrado = und.reduce((m, l, v) => (l.length > und[m].length ? v : m), 0);
      const mejor = Math.max(...A.principales.map((p) => p.separados));
      s.innerHTML = `
        <header class="cartel"><span class="num">6</span><h2 id="t-cerrada">Estación cerrada</h2><span class="alg">Articulación</span></header>
        <p class="reto">Cierra una estación por obras. Gana quien deje más estaciones sin servicio.
          <small>Una estación se queda sin servicio si, sin la cerrada, no hay forma de llegar a ella desde el resto de la red (en cualquier sentido).</small></p>
        <div class="mando">
          <div class="campo"><label for="ceE">Estación a cerrar</label><input id="ceE" list="estaciones" autocomplete="off" value="${titulo(masGrado)}"></div>
          <button class="boton principal" id="ceCerrar">Cerrar</button>
          <button class="boton discreto" id="ceAzar">Una al azar</button>
        </div>
        <p class="nota" id="ceAviso" aria-live="polite">Sugerencia: empieza por ${titulo(masGrado)}, la más conectada (${und[masGrado].length} vecinas).</p>
        <div class="escenario oculto" id="ceEsc">
          <div class="leyenda-esc"><span class="contador" id="ceCont"></span><span>Gris y discontinua: sin servicio. Se dibujan como mucho 16 vecinas.</span></div>
          <svg class="svg-metro alto-max" id="ceSvg" viewBox="0 0 900 520" role="img" aria-label="Estación cerrada y sus vecinas"></svg>
        </div>
        <div class="hallazgo oculto" id="ceRes" aria-live="polite"></div>

        <h3 class="subtitulo">Las ${A.numero_puntos} estaciones que dejan a alguien sin servicio</h3>
        <p class="nota">Son todos los puntos de articulación de la red. Entre todos aíslan ${A.total_articulos_separables} estaciones. El récord es ${mejor}.</p>
        <div class="salidas" id="ceLista"></div>

        <h3 class="subtitulo">Cierre masivo</h3>
        <p class="reto" style="font-size:1.05rem">¿Y si se cierran muchas a la vez? Las más conectadas frente a las elegidas al azar.</p>
        <div class="mando"><div class="campo"><label for="ceK">Estaciones cerradas</label>
          <input id="ceK" type="range" min="0" max="${R.length - 1}" step="1" value="${R.length - 1}" aria-valuetext=""></div>
          <span class="contador"><b id="ceKv"></b> cerradas</span></div>
        <div class="escenario"><svg class="svg-metro" id="ceRob" viewBox="0 0 900 250" role="img" aria-label="Robustez: hubs frente a azar"></svg></div>
        <p class="nota">Cerrar al azar casi no se nota. Cerrar los intercambiadores alarga los viajes y deja trayectos sin camino. Ninguna estación sola es imprescindible; cientos de las grandes a la vez, sí se notan.</p>
        ${M.comoFunciona({
          pasos: [
            "Se ignora el sentido de los enlaces y se hace un recorrido en profundidad numerando cada estación por orden de visita: ndfs[v].",
            "bajo[v] es el número más pequeño al que se puede subir desde el subárbol de v usando como mucho un enlace hacia atrás.",
            "Un vértice v que no es la raíz es de articulación si tiene un hijo w con bajo[w] ≥ ndfs[v]: el subárbol de w no tiene otra salida.",
            "La raíz lo es si tiene más de un hijo en el árbol del recorrido.",
            "Para contar cuántas estaciones quedan aisladas se suman los subárboles que se desprenden. Las pruebas lo comparan con quitar cada vértice y recorrer de nuevo (fuerza bruta).",
          ],
          orden: "O(|V| + |E|)",
          ordenNota: `Un solo recorrido en profundidad. La comprobación de fuerza bruta, O(|V|·(|V| + |E|)), da lo mismo: ${A.comprobacion_algoritmo_trivial ? "sí" : "no"}.`,
          fragmentos: ["articulacion"],
        })}`;
      enlazar(s);
      robustez(s);
    },
  };
  window.Pantallas.push(pantalla);

  function enlazar(s) {
    const inp = M.$("#ceE", s);
    M.$("#ceCerrar", s).addEventListener("click", () => {
      const v = M.leerEstacion(inp);
      if (v < 0) { M.$("#ceAviso", s).textContent = "Elige una estación de la lista."; return; }
      cerrar(s, v);
    });
    M.$("#ceAzar", s).addEventListener("click", () => { const v = Math.floor(M.azar() * G.ady.length); inp.value = G.titulos[v]; cerrar(s, v); });
    M.$("#ceLista", s).innerHTML = A.principales.map((p) => `<button class="salida" data-t="${M.esc(p.articulo)}">${M.insignia(M.lineaDe(M.idDe.get(p.articulo)))} ${M.esc(p.articulo)} <b>· ${p.separados}</b></button>`).join("");
    M.$("#ceLista", s).addEventListener("click", (e) => {
      const b = e.target.closest("button[data-t]");
      if (!b) return;
      inp.value = b.dataset.t;
      cerrar(s, M.idDe.get(b.dataset.t));
      M.$("#ceEsc", s).scrollIntoView({ block: "start", behavior: M.reducido.matches ? "auto" : "smooth" });
    });
    pantalla.preparar = (v) => { inp.value = G.titulos[v]; return cerrar(s, v); };
  }

  async function cerrar(s, v) {
    const r = N.cerrar(und, v);
    const aisl = new Set(r.aislados);
    M.$("#ceEsc", s).classList.remove("oculto");
    M.$("#ceCont", s).innerHTML = `<b>${r.aislados.length}</b> sin servicio`;
    const svg = M.$("#ceSvg", s);
    svg.innerHTML = "";
    const movil = svg.clientWidth < 560;
    const W = movil ? 420 : 900, H = movil ? 560 : 520, cx = W / 2, cy = H / 2, rad = movil ? 150 : 200;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    // vecinas: las aisladas primero, luego las más conectadas
    const vec = und[v].slice().sort((a, b) => (aisl.has(b) - aisl.has(a)) || und[b].length - und[a].length);
    const extra = r.aislados.filter((x) => !und[v].includes(x));
    const dib = vec.slice(0, 16 - Math.min(extra.length, 4)).concat(extra.slice(0, 4));
    const capaL = M.el("g", {}, svg), capaN = M.el("g", {}, svg), capaT = M.el("g", {}, svg);
    const pos = dib.map((u, i) => {
      // direcciones múltiplos de 45° y dos radios, para que el plano siga siendo octilineal
      const ang = (i % 8) * Math.PI / 4 + (i >= 8 ? Math.PI / 8 : 0);
      const rr = i >= 8 ? rad * 0.62 : rad;
      return [cx + rr * Math.cos(ang) * (movil ? 0.58 : 1), cy + rr * Math.sin(ang) * (movil ? 1.3 : 0.95)];
    });
    const lineas = dib.map((u, i) => {
      const l = M.lineaDe(u), off = aisl.has(u);
      return M.el("line", { x1: cx, y1: cy, x2: pos[i][0], y2: pos[i][1], stroke: l.color, "stroke-width": 9, "stroke-linecap": "round" }, capaL);
    });
    const nodos = dib.map((u, i) => {
      const c = M.el("circle", { cx: pos[i][0], cy: pos[i][1], r: 9, fill: "#fff", stroke: "#1b1b19", "stroke-width": 4 }, capaN);
      const der = pos[i][0] >= cx;
      const t = M.el("text", { x: pos[i][0] + (der ? 14 : -14), y: pos[i][1] + 5, "text-anchor": der ? "start" : "end", class: "nombre nombre-fondo", "font-size": movil ? 14 : 15 }, capaT);
      const nom = G.titulos[u];
      const corto = nom.length > (movil ? 12 : 26) ? nom.slice(0, movil ? 11 : 25) + "…" : nom;
      const tn = M.el("tspan", {}, t);
      tn.textContent = corto;
      M.el("title", {}, t).textContent = `${nom} · ${und[u].length} ${und[u].length === 1 ? "vecina" : "vecinas"}`;
      return { c, t, tn, corto };
    });
    // estación cerrada: círculo con aspa
    M.el("circle", { cx, cy, r: 24, fill: "#fff", stroke: "#1b1b19", "stroke-width": 7 }, svg);
    const aspa = M.el("g", { stroke: "#c62828", "stroke-width": 7, "stroke-linecap": "round", opacity: 0 }, svg);
    M.el("line", { x1: cx - 20, y1: cy - 20, x2: cx + 20, y2: cy + 20 }, aspa);
    M.el("line", { x1: cx + 20, y1: cy - 20, x2: cx - 20, y2: cy + 20 }, aspa);
    const tc = M.el("text", { x: cx, y: movil ? 26 : cy - 36, "text-anchor": "middle", class: "nombre nombre-fondo", "font-size": movil ? 20 : 17 }, svg);
    tc.textContent = G.titulos[v];
    await M.anima(500, (t) => aspa.setAttribute("opacity", t));
    // se apagan las aisladas
    await M.anima(900, (t) => {
      dib.forEach((u, i) => {
        if (!aisl.has(u)) return;
        lineas[i].setAttribute("stroke", t > 0.5 ? "#8f8c84" : M.lineaDe(u).color);
        lineas[i].setAttribute("stroke-dasharray", t > 0.5 ? "6 8" : "");
        nodos[i].c.setAttribute("fill", t > 0.5 ? "#5b5a55" : "#fff");
        nodos[i].tn.textContent = t > 0.5 && !movil ? `${nodos[i].corto} · sin servicio` : nodos[i].corto;
      });
    });
    record = Math.max(record, r.aislados.length);
    const res = M.$("#ceRes", s);
    const n = r.aislados.length, mejor = Math.max(...A.principales.map((p) => p.separados));
    res.innerHTML = n === 0
      ? `<span class="grande">Nadie se queda sin servicio.</span><p>Las ${und[v].length} vecinas de ${titulo(v)} tienen otros caminos.
         Pasa con ${M.fmt(G.ady.length - A.numero_puntos)} de las ${M.fmt(G.ady.length)} estaciones. Solo ${A.numero_puntos} dejan a alguien aislado, y como mucho a ${mejor}.</p>`
      : `<span class="grande">${n} sin servicio.</span><p>${r.aislados.map(titulo).join(", ")} solo ${n === 1 ? "tenía" : "tenían"} enlaces con ${titulo(v)}.
         ${n >= mejor ? "Es el récord de la red: no se puede hacer más daño con una sola estación." : `El récord es ${mejor}.`}</p>`;
    res.classList.remove("oculto");
  }

  // Robustez: dos indicadores (fracción alcanzable y distancia media) para hubs y azar.
  function robustez(s) {
    const svg = M.$("#ceRob", s), k = M.$("#ceK", s);
    const pintar = () => {
      const f = R[+k.value];
      M.$("#ceKv", s).textContent = M.fmt(f.borrados);
      k.setAttribute("aria-valuetext", `${f.borrados} estaciones cerradas`);
      svg.innerHTML = "";
      const movil = svg.clientWidth < 560;
      const W = movil ? 420 : 900;
      svg.setAttribute("viewBox", `0 0 ${W} 250`);
      const x0 = movil ? 10 : 230, w = W - x0 - (movil ? 20 : 130);
      const filas = [
        ["Pares con camino", "más conectadas", f.hubs_fraccion_alcanzable, R[0].hubs_fraccion_alcanzable, (x) => M.fmt(100 * x, 1) + "%", 1],
        ["", "al azar", f.azar_fraccion_alcanzable, R[0].azar_fraccion_alcanzable, (x) => M.fmt(100 * x, 1) + "%", 1],
        ["Paradas de media", "más conectadas", f.hubs_distancia_media, R[0].hubs_distancia_media, (x) => M.fmt(x, 2), 5],
        ["", "al azar", f.azar_distancia_media, R[0].azar_distancia_media, (x) => M.fmt(x, 2), 5],
      ];
      filas.forEach(([grupo, quien, val, ini, fmt, escala], i) => {
        const y = 22 + i * 52 + (i >= 2 ? 14 : 0) + (movil ? 10 : 0);
        if (grupo) { const g = M.el("text", movil ? { x: x0, y: y - 12, class: "nombre" } : { x: 16, y: y + 20, class: "nombre" }, svg); g.textContent = grupo; }
        const q = M.el("text", movil ? { x: x0 + w, y: y - 12 + (grupo ? 0 : 0), "text-anchor": "end", class: "sub" } : { x: x0 - 12, y: y + 20, "text-anchor": "end", class: "sub" }, svg);
        q.textContent = quien;
        M.el("rect", { x: x0, y, width: w, height: 26, rx: 4, fill: "#e9e4d8" }, svg);
        M.el("rect", { x: x0, y, width: w * val / escala, height: 26, rx: 4, fill: quien === "al azar" ? "#8f8c84" : "#10284f" }, svg);
        M.el("line", { x1: x0 + w * ini / escala, y1: y - 4, x2: x0 + w * ini / escala, y2: y + 30, stroke: "#c62828", "stroke-width": 3 }, svg);
        const t = M.el("text", { x: x0 + w * Math.max(val, ini) / escala + 10, y: y + 19, class: "nombre nombre-fondo" }, svg);
        t.textContent = fmt(val);
      });
      const nota = M.el("text", { x: W - 10, y: 244, "text-anchor": "end", class: "sub" }, svg);
      nota.textContent = "Raya roja: red completa";
    };
    k.addEventListener("input", pintar);
    pintar();
  }
})();
