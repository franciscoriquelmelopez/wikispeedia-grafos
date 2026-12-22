// p4_pasajeros.js — Pantalla 4, partidas reales de Wikispeedia: "Pasajeros perdidos".
// Solo datos agregados por par origen-destino; ningún identificador de jugador.
(function () {
  "use strict";
  const M = window.Metro, D = M.D, G = M.G, N = window.Nucleo;
  const J = D.fase3.jugadores, P = D.partidas;
  window.Pantallas = window.Pantallas || [];
  const titulo = (v) => M.esc(G.titulos[v]);
  // filas de pares: [origen, destino, terminadas, clics medios, clics mínimos, mediana, abandonos]
  const fila = new Map(P.pares.map((r) => [r[0] + "-" + r[1], r]));
  let inv = null;

  const pantalla = {
    id: "pasajeros", num: 4, corto: "4 Pasajeros", titulo: "Pasajeros perdidos", alg: "BFS + datos",
    montar(s) {
      inv = N.traspuesto(G.ady);
      const masJugado = D.fase3.jugadores.pares_mas_jugados[0];
      const e4 = J.estrategia_por_posicion.find((e) => e.clics === 4);
      s.innerHTML = `
        <header class="cartel"><span class="num">4</span><h2 id="t-pasajeros">Pasajeros perdidos</h2><span class="alg">Partidas reales</span></header>
        <p class="reto">Haz un viaje que ya hicieron miles de personas. Compites con el tren exprés y con ellas.
          <small>Solo ves los enlaces de la estación en la que estás, como en el juego original. Volver atrás cuenta como un clic.</small></p>
        <div class="mando">
          <div class="campo"><label for="pjPar">Trayecto</label><select id="pjPar" class="selector"></select></div>
          <button class="boton principal" id="pjEmpezar">Subir</button>
        </div>
        <div class="juego oculto" id="pjJuego">
          <div class="leyenda-esc"><span class="contador" id="pjCont"></span>
            <span><button class="boton discreto" id="pjAtras">Volver atrás</button> <button class="boton discreto" id="pjBajar">Bajarme</button></span></div>
          <div class="anden" id="pjAnden"></div>
          <div class="campo" style="margin:.6rem 0"><label for="pjFiltro">Buscar salida</label><input id="pjFiltro" autocomplete="off" placeholder="Filtra los enlaces de esta estación"></div>
          <div class="salidas" id="pjSalidas" role="list"></div>
        </div>
        <div id="pjFin" class="oculto">
          <div class="billete" id="pjBillete"></div>
          <div class="escenario" style="margin-top:1rem">
            <div class="leyenda-esc"><span class="contador">Tu viaje</span><span>Bajo cada estación: paradas que faltaban hasta el destino.</span></div>
            <svg class="svg-metro" id="pjRuta" role="img" aria-label="Tu recorrido"></svg>
          </div>
        </div>

        <h3 class="subtitulo">Dónde se pierde la gente</h3>
        <p class="nota">Trayectos con al menos 30 intentos (hay ${P.parejas_con_30_intentos}), ordenados por la proporción que se bajó antes de llegar.</p>
        <div class="tabla-scroll"><table class="tabla" id="pjPerdidos"><thead><tr><th>Origen</th><th>Destino</th><th class="n">Óptimo</th><th class="n">Intentos</th><th class="n">Se bajaron</th><th class="n">Mediana de quien llegó</th><th></th></tr></thead><tbody></tbody></table></div>

        <h3 class="subtitulo">Cómo viaja la gente</h3>
        <div class="escenario"><div class="leyenda-esc"><span class="contador">Partidas de 4 clics (${M.fmt(e4.partidas)})</span><span>Tamaño y número: enlaces de entrada medios de la estación en esa posición. Debajo: paradas que faltaban, de media.</span></div>
          <svg class="svg-metro" id="pjEstrategia" viewBox="0 0 900 230" role="img" aria-label="Estrategia de los jugadores"></svg></div>
        <p class="nota">Primero se sube a un intercambiador (de ${M.fmt(e4.grado_entrada_medio[0])} a ${M.fmt(e4.grado_entrada_medio[1])} enlaces de entrada) y desde allí se busca el destino. Funciona, pero cuesta clics.</p>
        <div class="escenario"><div class="leyenda-esc"><span class="contador">Llegan al destino, según su distancia óptima</span></div>
          <svg class="svg-metro" id="pjExito" viewBox="0 0 900 250" role="img" aria-label="Tasa de éxito por distancia"></svg></div>
        <div class="datos-fila">
          <div class="dato"><b>${M.fmt(J.clics_medios, 2)}</b><span>clics de media para llegar; el óptimo medio era ${M.fmt(J.optimo_medio, 2)}</span></div>
          <div class="dato"><b>${M.fmt(100 * J.fraccion_optimas, 0)}%</b><span>de las partidas terminadas usaron el camino más corto</span></div>
          <div class="dato"><b>${M.fmt(100 * J.fraccion_con_retroceso, 1)}%</b><span>volvieron atrás alguna vez</span></div>
          <div class="dato"><b>${M.fmt(J.partidas_analizadas)}</b><span>partidas terminadas analizadas. Ninguna bajó del óptimo, como debe ser</span></div>
        </div>
        ${M.comoFunciona({
          pasos: [
            "Para cada partida terminada se toma origen y destino y se mira la distancia mínima en la matriz que calculó la BFS desde todos los orígenes.",
            "Los clics de la persona (contando los de volver atrás) se comparan con esa distancia: clics extra = clics − óptimo.",
            "Se agrupan por distancia óptima, por valoración de dificultad, por tema del destino y por par origen-destino. Solo se guardan agregados.",
            "En esta pantalla, el óptimo y la distancia que faltaba en cada parada salen de una BFS en tu navegador (desde el origen y, en el grafo traspuesto, desde el destino). Las pruebas comprueban que esa BFS da lo mismo que la del C++.",
          ],
          orden: "O(|V| + |E|) por BFS",
          ordenNota: `La tabla de todos los pares se calcula una vez (4604 BFS) y después cada partida cuesta O(1).`,
          fragmentos: ["bfs"],
        })}`;
      rellenarPares(s);
      tablaPerdidos(s);
      estrategia(M.$("#pjEstrategia", s), e4);
      exito(M.$("#pjExito", s));
      enlazar(s);
    },
  };
  window.Pantallas.push(pantalla);

  // Pares para jugar: los más jugados (>= 100 terminadas) y los de más abandonos.
  function rellenarPares(s) {
    const sel = M.$("#pjPar", s);
    const jugados = P.pares.filter((r) => r[2] >= 100).sort((a, b) => b[2] - a[2]);
    const perd = P.mas_perdidos;
    const opt = (o, d) => `${G.titulos[o]} → ${G.titulos[d]}`;
    sel.innerHTML = `<optgroup label="Los más jugados">${jugados.map((r) => `<option value="${r[0]}-${r[1]}">${M.esc(opt(r[0], r[1]))}</option>`).join("")}</optgroup>
      <optgroup label="Donde más gente se baja">${perd.map((r) => `<option value="${r.origen}-${r.destino}">${M.esc(opt(r.origen, r.destino))}</option>`).join("")}</optgroup>`;
  }

  function tablaPerdidos(s) {
    M.$("#pjPerdidos tbody", s).innerHTML = P.mas_perdidos.map((r) => `<tr>
      <td>${titulo(r.origen)}</td><td>${titulo(r.destino)}</td><td class="n">${r.optimo}</td><td class="n">${M.fmt(r.intentos)}</td>
      <td class="n"><b>${M.fmt(100 * r.tasa_abandono, 0)}%</b></td><td class="n">${M.fmt(r.clics_mediana, 0)}</td>
      <td><button class="boton discreto mini" data-par="${r.origen}-${r.destino}">Probar</button></td></tr>`).join("");
  }

  let estado = null;
  function enlazar(s) {
    M.$("#pjEmpezar", s).addEventListener("click", () => empezar(s, M.$("#pjPar", s).value));
    M.$("#pjPerdidos", s).addEventListener("click", (e) => {
      const b = e.target.closest("button[data-par]");
      if (!b) return;
      M.$("#pjPar", s).value = b.dataset.par;
      empezar(s, b.dataset.par);
      M.$("#pjJuego", s).scrollIntoView({ block: "start", behavior: M.reducido.matches ? "auto" : "smooth" });
    });
    M.$("#pjFiltro", s).addEventListener("input", () => pintar(s));
    M.$("#pjSalidas", s).addEventListener("click", (e) => {
      const b = e.target.closest("button.salida");
      if (!b || !estado || estado.fin) return;
      mover(s, +b.dataset.v);
    });
    M.$("#pjAtras", s).addEventListener("click", () => {
      if (!estado || estado.fin || estado.pila.length < 2) return;
      estado.pila.pop();
      estado.clics++;
      estado.rastro.push(estado.pila.at(-1));
      estado.atras++;
      pintar(s);
    });
    M.$("#pjBajar", s).addEventListener("click", () => { if (estado && !estado.fin) terminar(s, false); });
    pantalla.preparar = (par, ruta) => {  // demo: juega un trayecto dado
      M.$("#pjPar", s).value = par;
      empezar(s, par);
      for (const v of ruta.slice(1)) mover(s, v);
    };
  }

  function empezar(s, par) {
    const [o, d] = par.split("-").map(Number);
    estado = { o, d, pila: [o], rastro: [o], clics: 0, atras: 0, fin: false,
      opt: N.bfs(G.ady, o).dist[d], hasta: N.bfs(inv, d).dist };
    M.$("#pjJuego", s).classList.remove("oculto");
    M.$("#pjFin", s).classList.add("oculto");
    M.$("#pjFiltro", s).value = "";
    pintar(s);
  }

  function mover(s, v) {
    if (!G.ady[estado.pila.at(-1)].includes(v)) return;  // solo enlaces de la estación actual
    estado.pila.push(v); estado.rastro.push(v); estado.clics++;
    M.$("#pjFiltro", s).value = "";
    if (v === estado.d) terminar(s, true); else pintar(s);
  }

  function pintar(s) {
    const e = estado, act = e.pila.at(-1);
    const f = fila.get(e.o + "-" + e.d);
    M.$("#pjCont", s).innerHTML = `Destino: <b>${titulo(e.d)}</b> · clics <b>${e.clics}</b> · óptimo ${e.opt}` + (f ? ` · mediana humana ${M.fmt(f[5], 1)}` : "");
    M.$("#pjAnden", s).innerHTML = `<div class="anden-cartel">${M.insignia(M.lineaDe(act))} <b>${titulo(act)}</b><span class="nota">${G.ady[act].length} salidas</span></div>`;
    const q = M.$("#pjFiltro", s).value.trim().toLowerCase();
    const ops = G.ady[act].filter((u) => !q || G.titulos[u].toLowerCase().includes(q)).sort((a, b) => G.titulos[a].localeCompare(G.titulos[b]));
    M.$("#pjSalidas", s).innerHTML = e.fin ? "" : ops.map((u) => `<button class="salida" data-v="${u}" role="listitem">${M.insignia(M.lineaDe(u))} ${titulo(u)}</button>`).join("")
      || (G.ady[act].length ? `<p class="nota">Ninguna salida con ese nombre.</p>` : `<p class="nota">Esta estación no tiene salidas. Vuelve atrás.</p>`);
  }

  function terminar(s, llego) {
    const e = estado;
    e.fin = true;
    pintar(s);
    M.$("#pjJuego", s).classList.add("oculto");
    const f = fila.get(e.o + "-" + e.d);
    const perd = P.mas_perdidos.find((r) => r.origen === e.o && r.destino === e.d);
    const terminadas = f ? f[2] : 0, abandonos = f ? f[6] : 0;
    const mediana = f ? f[5] : P.mediana_humana_por_optimo[e.opt];
    const pct = llego ? Math.round(100 * e.opt / e.clics) : 0;
    let veredicto;
    if (!llego) veredicto = perd ? `Te bajaste, como el ${M.fmt(100 * perd.tasa_abandono, 0)}% de quienes lo intentaron.` : `Te bajaste. Antes que tú, ${M.fmt(abandonos)} personas.`;
    else if (e.clics === e.opt) veredicto = `Camino óptimo. Lo consiguió el ${M.fmt(100 * J.fraccion_optimas, 0)}% de las partidas terminadas.`;
    else if (e.clics <= mediana) veredicto = "Mejor o igual que la mitad de la gente.";
    else veredicto = "Peor que la mitad de la gente. Wikipedia tiene ese efecto.";
    M.$("#pjBillete", s).innerHTML = `
      <div class="billete-cab"><span>METRO DE WIKIPEDIA</span><span>Billete sencillo</span></div>
      <div class="billete-ruta">${titulo(e.o)} <span aria-hidden="true">→</span> ${titulo(e.d)}</div>
      <div class="billete-cifras">
        <div><b>${e.clics}</b><span>${llego ? "tus clics" : "clics antes de bajarte"}</span></div>
        <div><b>${e.opt}</b><span>tren exprés</span></div>
        <div><b>${M.fmt(mediana, 1)}</b><span>mediana humana${f ? "" : " (para óptimo " + e.opt + ")"}</span></div>
        <div><b>${llego ? pct : 0}</b><span>puntos (óptimo / tus clics × 100)</span></div>
      </div>
      <p class="billete-nota">${veredicto} ${terminadas ? `Llegaron ${M.fmt(terminadas)} personas; se bajaron ${M.fmt(abandonos)}.` : ""}
        ${e.atras ? `Volviste atrás ${e.atras} ${e.atras === 1 ? "vez" : "veces"}.` : ""}</p>
      <div class="billete-banda" aria-hidden="true"></div>`;
    M.$("#pjFin", s).classList.remove("oculto");
    const svg = M.$("#pjRuta", s);
    svg.innerHTML = "";
    const vertical = svg.clientWidth < 560;
    const ruta = e.rastro.length > 12 ? e.rastro.slice(0, 6).concat(e.rastro.slice(-6)) : e.rastro;
    const dib = M.dibujarRuta(svg, ruta, { ancho: vertical ? 360 : Math.max(900, ruta.length * 120), vertical, desplaza: vertical ? [30, 30] : [70, 95],
      sub: (v) => (e.hasta[v] < 0 ? "sin camino" : e.hasta[v] === 0 ? "destino" : `a ${e.hasta[v]}`) });
    M.encajar(svg, dib, vertical ? 340 : 900);
    M.anima(600 + 300 * ruta.length, (t) => dib.tren(M.suave(t)));
    M.$("#pjBillete", s).scrollIntoView({ block: "start", behavior: M.reducido.matches ? "auto" : "smooth" });
  }

  // Estrategia: una línea de 5 estaciones; radio ∝ raíz de los enlaces de entrada medios.
  function estrategia(svg, e) {
    const movil = svg.clientWidth < 560;
    if (movil) svg.setAttribute("viewBox", "0 0 420 230");
    const n = e.grado_entrada_medio.length, x0 = movil ? 45 : 90, x1 = movil ? 375 : 810, y = 105, rMax = movil ? 34 : 52;
    M.el("line", { x1: x0, y1: y, x2: x1, y2: y, stroke: "#10284f", "stroke-width": 12, "stroke-linecap": "round" }, svg);
    const max = Math.max(...e.grado_entrada_medio);
    e.grado_entrada_medio.forEach((g, i) => {
      const x = x0 + (x1 - x0) * i / (n - 1), r = 8 + rMax * Math.sqrt(g / max);
      M.el("circle", { cx: x, cy: y, r, fill: "#fff", stroke: "#1b1b19", "stroke-width": 5 }, svg);
      const t = M.el("text", { x, y: y + 7, "text-anchor": "middle", class: "nombre" }, svg);
      t.textContent = M.fmt(g);
      const a = M.el("text", { x, y: 200, "text-anchor": "middle", class: "sub" }, svg);
      a.textContent = i === 0 ? "origen" : i === n - 1 ? "destino" : `clic ${i}`;
      if (movil) { a.setAttribute("y", 170); }
      const b = M.el("text", { x, y: 220, "text-anchor": "middle", class: "sub" }, svg);
      b.textContent = `${movil ? "" : "faltan "}${M.fmt(e.distancia_restante_media[i], 1)}`;
      if (movil) b.setAttribute("y", 192);
    });
  }

  // Éxito por distancia óptima: barras horizontales como andenes.
  function exito(svg) {
    const filas = J.por_distancia_optima.filter((r) => r.terminadas + r.no_terminadas >= 100);
    const movil = svg.clientWidth < 560;
    const x0 = movil ? 90 : 150, w = movil ? 250 : 640, h = 28;
    svg.setAttribute("viewBox", `0 0 ${movil ? 420 : 900} ${30 + filas.length * (h + 10)}`);
    filas.forEach((r, i) => {
      const y = 10 + i * (h + 10);
      M.el("rect", { x: x0, y, width: w, height: h, rx: 4, fill: "#e9e4d8" }, svg);
      M.el("rect", { x: x0, y, width: Math.max(4, w * r.tasa_exito), height: h, rx: 4, fill: "#10284f" }, svg);
      const a = M.el("text", { x: x0 - 12, y: y + 19, "text-anchor": "end", class: "sub" }, svg);
      a.textContent = `${r.optimo} ${r.optimo === 1 ? "parada" : "paradas"}`;
      const b = M.el("text", { x: x0 + w + 10, y: y + 19, class: "nombre" }, svg);
      b.textContent = `${M.fmt(100 * r.tasa_exito, 0)}%`;
    });
  }
})();
