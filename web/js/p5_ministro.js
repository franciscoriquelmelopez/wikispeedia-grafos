// p5_ministro.js — Pantalla 5, añadir enlaces (fase 4): "Ministro de Transportes".
(function () {
  "use strict";
  const M = window.Metro, D = M.D, G = M.G, N = window.Nucleo;
  const f4 = D.fase4, f1 = D.fase1;
  window.Pantallas = window.Pantallas || [];
  const titulo = (v) => M.esc(G.titulos[v]);
  const MAX = 10;
  const PARES = f4.base.pares_alcanzables;
  // paradas ahorradas sumando todos los pares que ya tenían camino = −cambio de la media × pares
  const ahorro = (cambio) => -cambio * PARES;

  let base = null;
  const obras = [];

  const pantalla = {
    id: "ministro", num: 5, corto: "5 Ministro", titulo: "Ministro de Transportes", alg: "Voraz + BFS",
    montar(s) {
      const va = f4.voraz_atajos, origenUS = va.enlaces.every((e) => e.desde_id === va.enlaces[0].desde_id) ? va.enlaces[0].desde_id : -1;
      s.innerHTML = `
        <header class="cartel"><span class="num">5</span><h2 id="t-ministro">Ministro de Transportes</h2><span class="alg">Voraz</span></header>
        <p class="reto">Tienes presupuesto para ${MAX} obras. Cada obra es un enlace nuevo de una estación a otra.
          <small>Gana quien más acorte los viajes de toda la red. Compites con nuestro algoritmo, con ${MAX} enlaces entre las estaciones más conectadas y con ${MAX} al azar.</small></p>
        <div class="mando">
          <div class="campo"><label for="miA">Desde</label><input id="miA" list="estaciones" autocomplete="off" placeholder="Estación de salida"></div>
          <div class="campo"><label for="miB">Hasta</label><input id="miB" list="estaciones" autocomplete="off" placeholder="Estación de llegada"></div>
          <button class="boton" id="miAnadir">Añadir obra</button>
          <button class="boton discreto" id="miAzar">Una al azar</button>
        </div>
        <p class="nota" id="miAviso" aria-live="polite"></p>
        <ol class="obras" id="miObras"></ol>
        <div class="mando"><button class="boton principal" id="miInaugurar" disabled>Inaugurar</button></div>

        <div class="oculto" id="miRes">
          <div class="escenario">
            <div class="leyenda-esc"><span class="contador">Paradas ahorradas, sumando todos los viajes que ya eran posibles</span><span>Escala lineal.</span></div>
            <svg class="svg-metro" id="miBarras" role="img" aria-label="Comparación de las cuatro propuestas"></svg>
          </div>
          <div class="hallazgo" id="miTexto"></div>
        </div>

        <h3 class="subtitulo">Las obras de nuestro algoritmo</h3>
        <div class="escenario"><div class="leyenda-esc"><span class="contador">Voraz: en cada paso, el enlace que más acorta</span><span>Línea discontinua: en obras. Número: paradas que había antes.</span></div>
          <svg class="svg-metro" id="miVoraz" role="img" aria-label="Los diez enlaces del algoritmo voraz"></svg></div>
        <p class="nota">${origenUS >= 0 ? `Las ${MAX} salen de ${titulo(origenUS)}, que ya tenía ${G.ady[origenUS].length} salidas. ` : ""}Van a estaciones remotas: unir un intercambiador con el fondo del mapa acorta miles de viajes a la vez.
          Unir dos intercambiadores apenas sirve: casi siempre ya estaban a 2 paradas.</p>
        <div class="datos-fila">
          <div class="dato"><b>${M.fmt(ahorro(va.cambio_distancia_media))}</b><span>paradas ahorradas por las ${MAX} obras del algoritmo (distancia media ${M.fmt(f4.base.distancia_media, 4)} → ${M.fmt(va.distancia_media, 4)})</span></div>
          <div class="dato"><b>${M.fmt(va.cambio_distancia_media / f4.hubs.cambio_distancia_media, 0)}×</b><span>lo que ahorran ${MAX} enlaces entre las estaciones más conectadas</span></div>
          <div class="dato"><b>${M.fmt(va.cambio_distancia_media / f4.azar.cambio_distancia_media, 0)}×</b><span>lo que ahorran ${MAX} enlaces al azar</span></div>
          <div class="dato"><b>${M.fmt(100 * Math.abs(va.cambio_distancia_media) / f4.base.distancia_media, 1)}%</b><span>de mejora en la distancia media. Sigue siendo poco: la red ya era corta</span></div>
        </div>
        <p class="nota">Otro criterio, la eficiencia (media de 1/distancia), prefiere obras que conectan estaciones a las que no se podía llegar:
          ${M.fmt(f4.voraz_eficiencia.pares_nuevos_alcanzables)} pares nuevos, aunque la distancia media empeore en los que ya existían.</p>
        ${M.comoFunciona({
          pasos: [
            "Se calcula la tabla de distancias entre todos los pares (una BFS desde cada estación).",
            "Candidatos para salir (u): las " + f4.candidatos_u + " estaciones a las que mejor se llega (centralidad armónica de entrada). Para llegar (v): " + f4.candidatos_v / 2 + " de las peor alcanzables y " + f4.candidatos_v / 2 + " de las que mejor alcanzan al resto. Todas dentro de la gran componente.",
            "Para cada par (u, v), la nueva distancia entre i y j es min(d(i,j), d(i,u) + 1 + d(v,j)): no hace falta repetir ninguna BFS. La ganancia se estima con " + f4.muestra_origenes + " orígenes al azar (semilla fija) y aritmética entera.",
            "Se añade el mejor enlace, se recalcula la tabla con BFS y se repite hasta tener " + MAX + ". El efecto final se mide sobre todos los pares, sin muestra.",
            "Tus obras se miden en el navegador con BFS desde " + D.arregla.muestra.length + " orígenes de muestra: es una estimación. Las pruebas comprueban que, con el conjunto del algoritmo, queda a menos de un 5% del valor exacto del C++; con conjuntos que ahorran poco, como el de azar, el error relativo es mayor (menos de un 30%).",
          ],
          orden: "O(k · (|U|·|V|·m·n + n·(n + |E|)))",
          ordenNota: `k = ${MAX} obras, |U|·|V| = ${f4.candidatos_u}·${f4.candidatos_v} candidatos, m = ${f4.muestra_origenes} orígenes de muestra, n = 4604 estaciones. El segundo término es recalcular la tabla tras cada obra. Es voraz: no garantiza el mejor conjunto de ${MAX}. El fragmento mide el efecto exacto de un enlace con la fórmula.`,
          fragmentos: ["obras"],
        })}`;
      dibujarObras(M.$("#miVoraz", s), va.enlaces.map((e) => [e.desde_id, e.hasta_id, e.distancia_previa]));
      enlazar(s);
    },
  };
  window.Pantallas.push(pantalla);

  function pintarLista(s) {
    M.$("#miObras", s).innerHTML = obras.map(([a, b], i) => `<li>${M.insignia(M.lineaDe(a))} ${titulo(a)} <span aria-hidden="true">⟶</span> ${M.insignia(M.lineaDe(b))} ${titulo(b)}
      <button class="boton discreto mini" data-i="${i}" aria-label="Quitar obra ${i + 1}">Quitar</button></li>`).join("");
    M.$("#miInaugurar", s).disabled = obras.length === 0;
    M.$("#miAnadir", s).disabled = obras.length >= MAX;
    M.$("#miInaugurar", s).textContent = obras.length ? `Inaugurar ${obras.length} ${obras.length === 1 ? "obra" : "obras"}` : "Inaugurar";
  }

  function anadir(s, a, b) {
    const av = M.$("#miAviso", s);
    if (a < 0 || b < 0) { av.textContent = "Elige las dos estaciones de la lista."; return false; }
    if (a === b) { av.textContent = "Un enlace de una estación a sí misma no lleva a ninguna parte."; return false; }
    if (G.ady[a].includes(b)) { av.textContent = "Ese enlace ya existe. Obra inaugurada hace años."; return false; }
    if (obras.some(([x, y]) => x === a && y === b)) { av.textContent = "Ya está en tu lista."; return false; }
    if (obras.length >= MAX) { av.textContent = `El presupuesto da para ${MAX}.`; return false; }
    obras.push([a, b]);
    av.textContent = `${obras.length} de ${MAX}.`;
    pintarLista(s);
    return true;
  }

  function enlazar(s) {
    M.$("#miAnadir", s).addEventListener("click", () => {
      if (anadir(s, M.leerEstacion(M.$("#miA", s)), M.leerEstacion(M.$("#miB", s)))) { M.$("#miA", s).value = ""; M.$("#miB", s).value = ""; }
    });
    M.$("#miAzar", s).addEventListener("click", () => {
      let a, b;
      do { a = M.enGigante(); b = M.enGigante(); } while (a === b || G.ady[a].includes(b));
      anadir(s, a, b);
    });
    M.$("#miObras", s).addEventListener("click", (e) => {
      const b = e.target.closest("button[data-i]");
      if (!b) return;
      obras.splice(+b.dataset.i, 1);
      pintarLista(s);
    });
    M.$("#miInaugurar", s).addEventListener("click", () => inaugurar(s));
    pantalla.preparar = (lista) => {  // demo
      obras.length = 0;
      lista.forEach(([a, b]) => anadir(s, a, b));
      return inaugurar(s);
    };
    pintarLista(s);
  }

  async function inaugurar(s) {
    const btn = M.$("#miInaugurar", s);
    btn.disabled = true;
    btn.textContent = "Midiendo…";
    if (!M.reducido.matches) await new Promise((r) => setTimeout(r, 30));  // deja pintar el botón
    const muestra = D.arregla.muestra;
    if (!base) base = N.medirDesde(G.ady, muestra, []);
    const r = N.evaluarObras(G.ady, muestra, base, obras);
    pintarLista(s);
    const filas = [
      { nombre: "Tus obras", valor: ahorro(r.cambioDist), tuyo: true, nota: "estimación" },
      { nombre: "Nuestro algoritmo", valor: ahorro(f4.voraz_atajos.cambio_distancia_media) },
      { nombre: "Los más conectados", valor: ahorro(f4.hubs.cambio_distancia_media) },
      { nombre: "Al azar", valor: ahorro(f4.azar.cambio_distancia_media) },
    ];
    M.$("#miRes", s).classList.remove("oculto");
    await barras(M.$("#miBarras", s), filas);
    const orden = [...filas].sort((a, b) => b.valor - a.valor).findIndex((f) => f.tuyo) + 1;
    const nuevos = Math.round(r.paresNuevos);
    const azarExtra = f4.azar_5_conjuntos_mas.cambio_distancia_media.map(ahorro);
    M.$("#miTexto", s).innerHTML = `<span class="grande">${orden === 1 ? "Primer puesto." : orden === 4 ? "Último puesto." : `Puesto ${orden} de 4.`}</span>
      <p>Tus ${obras.length} ${obras.length === 1 ? "obra ahorra" : "obras ahorran"} unas ${M.fmt(Math.max(0, filas[0].valor))} paradas sumando todos los viajes posibles${filas[0].valor < 0 ? " (en realidad los alargan: no debería pasar al añadir enlaces, así que es el error de la muestra)" : ""}.
      ${nuevos > 0 ? `Además abren unos ${M.fmt(nuevos)} viajes que antes eran imposibles.` : ""}</p>
      <p class="nota">Tus cifras se estiman con ${muestra.length} orígenes; las otras tres son exactas, del C++. Otros cinco conjuntos al azar ahorraron entre ${M.fmt(Math.min(...azarExtra))} y ${M.fmt(Math.max(...azarExtra))}.</p>`;
    M.$("#miRes", s).scrollIntoView({ block: "start", behavior: M.reducido.matches ? "auto" : "smooth" });
  }

  async function barras(svg, filas) {
    svg.innerHTML = "";
    const movil = svg.clientWidth < 560;
    const W = movil ? 420 : 900, x0 = movil ? 10 : 210, w = W - x0 - (movil ? 20 : 150), h = 30;
    const paso = movil ? 72 : 52;
    svg.setAttribute("viewBox", `0 0 ${W} ${20 + filas.length * paso}`);
    const max = Math.max(...filas.map((f) => Math.abs(f.valor)), 1);
    const rects = filas.map((f, i) => {
      const y = 10 + i * paso + (movil ? 22 : 0);
      const t = M.el("text", movil ? { x: x0, y: y - 6, class: "nombre" } : { x: x0 - 12, y: y + 21, "text-anchor": "end", class: "nombre" }, svg);
      t.textContent = f.nombre + (f.nota ? ` (${f.nota})` : "");
      M.el("rect", { x: x0, y, width: w, height: h, rx: 4, fill: "#e9e4d8" }, svg);
      const r = M.el("rect", { x: x0, y, width: 0, height: h, rx: 4, fill: f.tuyo ? "#c62828" : "#10284f" }, svg);
      if (f.tuyo) r.setAttribute("stroke", "#1b1b19");
      const v = M.el("text", movil ? { x: x0 + w, y: y - 6, "text-anchor": "end", class: "nombre" } : { x: x0 + w + 10, y: y + 21, class: "nombre" }, svg);
      return { r, v, f };
    });
    await M.anima(1200, (t) => {
      const tt = M.suave(t);
      rects.forEach(({ r, v, f }) => {
        r.setAttribute("width", Math.max(2, w * Math.max(0, f.valor) / max * tt));
        v.textContent = M.fmt(f.valor * tt);
      });
    });
  }

  // Obras del algoritmo. Si todas salen de la misma estación, abanico octilineal desde ella
  // (tramo recto, 45° y recto); si no, una fila por obra. La línea discontinua es "en obras".
  function dibujarObras(svg, lista) {
    const movil = svg.clientWidth < 560;
    const mismo = lista.every(([a]) => a === lista[0][0]);
    const fila = movil ? 46 : 40, W = movil ? 420 : 900;
    const H = 40 + lista.length * fila;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const corta = (t) => (movil && t.length > 20 ? t.slice(0, 19) + "…" : t);
    const texto = (x, y, t, a = "start", cls = "nombre") => { const e = M.el("text", { x, y, "text-anchor": a, class: cls + " nombre-fondo" }, svg); e.textContent = t; return e; };
    const ymid = H / 2;
    const xh = movil ? 40 : 200, x1 = movil ? 255 : 640;
    lista.forEach(([a, b, d], i) => {
      const y = 30 + i * fila;
      let pts;
      if (mismo) {
        const dy = Math.abs(y - ymid), xa = xh + 30;
        pts = [[xh, ymid], [xa, ymid], [xa + dy, y], [x1, y]];
      } else pts = [[xh, y], [x1, y]];
      M.el("polyline", { points: pts.map((p) => p.join(",")).join(" "), fill: "none", stroke: "#1b1b19", "stroke-width": 5, "stroke-dasharray": "12 7", "stroke-linejoin": "round" }, svg);
      M.el("circle", { cx: x1, cy: y, r: 8, fill: "#fff", stroke: "#1b1b19", "stroke-width": 4 }, svg);
      const t = texto(x1 + 14, y + 6, corta(G.titulos[b]));
      M.el("title", {}, t).textContent = G.titulos[b];
      texto(x1 - 12, y - 8, d < 0 ? "sin camino" : `antes ${d}`, "end", "sub");
      if (!mismo) { M.el("circle", { cx: xh, cy: y, r: 8, fill: "#fff", stroke: "#1b1b19", "stroke-width": 4 }, svg); texto(xh - 14, y + 6, corta(G.titulos[a]), "end"); }
    });
    if (mismo) {
      M.el("circle", { cx: xh, cy: ymid, r: 18, fill: "#fff", stroke: "#1b1b19", "stroke-width": 7 }, svg);
      if (movil) texto(xh - 18, ymid - 30, corta(G.titulos[lista[0][0]]), "start");
      else { texto(xh - 28, ymid + 6, G.titulos[lista[0][0]], "end"); texto(xh - 28, ymid + 26, `${G.ady[lista[0][0]].length} salidas`, "end", "sub"); }
    }
  }
})();
