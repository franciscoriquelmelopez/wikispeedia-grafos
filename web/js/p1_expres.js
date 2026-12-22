// p1_expres.js — Pantalla 1, BFS: "Ruta exprés".
(function () {
  "use strict";
  const M = window.Metro, D = M.D, G = M.G, N = window.Nucleo;
  const f1 = D.fase1;
  window.Pantallas = window.Pantallas || [];

  const pantalla = {
    id: "expres", num: 1, corto: "1 Exprés", titulo: "Ruta exprés", alg: "BFS",
    montar(s) {
      const pct3 = 100 * f1.histograma_distancias[3] / (f1.pares_alcanzables + f1.pares_inalcanzables);
      s.innerHTML = `
        <header class="cartel"><span class="num">1</span><h2 id="t-expres">Ruta exprés</h2><span class="alg">BFS</span></header>
        <p class="reto">Elige dos estaciones y apuesta cuántas paradas hay entre ellas.
          <small>Una parada es un clic. El tren elige siempre el camino con menos paradas.</small></p>
        <div class="mando">
          <div class="campo"><label for="exO">Origen</label><input id="exO" list="estaciones" autocomplete="off" placeholder="Escribe un artículo"></div>
          <div class="campo"><label for="exD">Destino</label><input id="exD" list="estaciones" autocomplete="off" placeholder="Escribe un artículo"></div>
          <button class="boton discreto" id="exAzar">Sorpréndeme</button>
        </div>
        <div class="mando">
          <div class="campo"><span class="etq" id="exEtqAp">Tu apuesta: paradas</span>
            <div class="apuesta" role="group" aria-labelledby="exEtqAp">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<button data-k="${k}" aria-pressed="false">${k}</button>`).join("")}</div></div>
          <button class="boton principal" id="exSalir" disabled>Salir</button>
        </div>
        <p class="nota" id="exAviso" aria-live="polite">Elige origen, destino y apuesta.</p>

        <div class="escenario oculto" id="exOndaEsc">
          <div class="leyenda-esc"><span class="contador" id="exCont"></span><span>Cada anillo es una parada más. Puntos: algunas estaciones de ese nivel.</span></div>
          <svg class="svg-metro alto-max" id="exOnda" viewBox="0 0 900 560" role="img" aria-label="Onda de la búsqueda en anchura"></svg>
        </div>
        <div class="escenario oculto" id="exRutaEsc">
          <div class="leyenda-esc"><span class="contador" id="exParadas"></span><span>Color y número: línea (tema) de cada estación.</span></div>
          <svg class="svg-metro" id="exRuta" role="img" aria-label="Ruta más corta"></svg>
        </div>
        <div class="hallazgo oculto" id="exRes" aria-live="polite"></div>

        <div class="datos-fila">
          <div class="dato"><b>${M.fmt(f1.distancia_media, 2)}</b><span>paradas de media entre dos estaciones con camino</span></div>
          <div class="dato"><b>${M.fmt(pct3, 0)}%</b><span>de todos los pares de estaciones están a 3 paradas justas</span></div>
          <div class="dato"><b>${f1.diametro}</b><span>paradas tiene el trayecto más largo de toda la red</span></div>
          <div class="dato"><b>${M.fmt(100 * (1 - f1.fraccion_alcanzable), 1)}%</b><span>de los pares no tienen ningún tren</span></div>
        </div>
        ${M.comoFunciona({
          pasos: [
            "Mete el origen en una cola y márcalo como visitado (distancia 0).",
            "Saca el primero de la cola. Cada vecino no visitado recibe su distancia + 1, recuerda de quién viene y entra en la cola.",
            "Como la cola es FIFO, las estaciones salen por orden de distancia: primero todas las de 1 parada, luego las de 2… Esa es la onda.",
            "La primera vez que se llega a una estación es por el camino con menos paradas. Para reconstruirlo se sigue el array de padres hacia atrás.",
            "Repetido desde las 4604 estaciones da las distancias entre todos los pares. El proyecto las compara con la matriz de distancias que publica SNAP: 0 diferencias en sus 4604 × 4604 casillas.",
          ],
          orden: "O(|V| + |E|)",
          ordenNota: `Cada estación entra una vez en la cola y cada enlace se mira una vez. Para todos los pares, O(|V|·(|V| + |E|)): el C++ lo hace en ${M.fmt(D.tiempos1.bfs_todos_los_pares_s, 2)} s.`,
          fragmentos: ["bfs"],
        })}`;
      enlazar(s);
    },
  };
  window.Pantallas.push(pantalla);

  let apuesta = 0, corriendo = false;
  function enlazar(s) {
    const o = M.$("#exO", s), d = M.$("#exD", s), salir = M.$("#exSalir", s);
    const listo = () => {
      const vo = M.leerEstacion(o), vd = M.leerEstacion(d);
      const ok = vo >= 0 && vd >= 0 && vo !== vd && apuesta > 0;
      salir.disabled = !ok || corriendo;
      M.$("#exAviso", s).textContent = vo < 0 || vd < 0 ? "Elige origen y destino de la lista." : vo === vd ? "Origen y destino son la misma estación." : apuesta ? "Listo. Pulsa Salir." : "Falta tu apuesta.";
      if (vo >= 0 && vd >= 0) M.estado.par = [vo, vd];
    };
    o.addEventListener("input", listo);
    d.addEventListener("input", listo);
    s.querySelectorAll(".apuesta button").forEach((b) => b.addEventListener("click", () => {
      apuesta = +b.dataset.k;
      s.querySelectorAll(".apuesta button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      listo();
    }));
    M.$("#exAzar", s).addEventListener("click", () => {
      let a, b;
      do { a = M.enGigante(); b = M.enGigante(); } while (a === b);
      o.value = G.titulos[a]; d.value = G.titulos[b];
      listo();
    });
    salir.addEventListener("click", () => viajar(s, M.leerEstacion(o), M.leerEstacion(d)));
    pantalla.preparar = (a, b, k) => {  // usado por la demo
      o.value = G.titulos[a]; d.value = G.titulos[b];
      apuesta = k;
      s.querySelectorAll(".apuesta button").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.k === k)));
      listo();
      return viajar(s, a, b);
    };
  }

  async function viajar(s, o, d) {
    corriendo = true;
    M.$("#exSalir", s).disabled = true;
    const r = N.bfs(G.ady, o);
    const nv = N.niveles(r.dist);
    const ruta = N.camino(r.padre, o, d);
    const res = M.$("#exRes", s);
    res.classList.add("oculto");
    M.$("#exOndaEsc", s).classList.remove("oculto");
    M.$("#exOndaEsc", s).scrollIntoView({ block: "start", behavior: M.reducido.matches ? "auto" : "smooth" });
    await onda(s, o, d, r, nv, ruta);

    const rutaEsc = M.$("#exRutaEsc", s);
    if (!ruta) {
      rutaEsc.classList.add("oculto");
      mostrar(res, `<span class="grande">Ningún tren.</span>
        <p>Desde ${M.esc(G.titulos[o])} se alcanzan ${M.fmt(r.orden.length - 1)} estaciones y ${M.esc(G.titulos[d])} no es una de ellas.
        Le pasa al ${M.fmt(100 * (1 - f1.fraccion_alcanzable), 1)}% de los pares. Tu apuesta de ${apuesta} queda anulada; la casa no devuelve el billete.</p>`);
    } else {
      rutaEsc.classList.remove("oculto");
      rutaEsc.scrollIntoView({ block: "nearest", behavior: M.reducido.matches ? "auto" : "smooth" });
      const svg = M.$("#exRuta", s);
      svg.innerHTML = "";
      const vertical = svg.clientWidth < 560;
      const dib = M.dibujarRuta(svg, ruta, { ancho: vertical ? 360 : 900, vertical });
      M.encajar(svg, dib, vertical ? 340 : 900);
      const paradas = ruta.length - 1;
      M.$("#exParadas", s).innerHTML = `<b>${paradas}</b> ${paradas === 1 ? "parada" : "paradas"}`;
      await M.anima(900 + 650 * paradas, (t) => dib.tren(M.suave(t)));
      const visitadas = r.orden.indexOf(d) + 1;
      const hastaAqui = nv.slice(0, paradas + 1).reduce((a, x) => a + x.length, 0) - 1;
      const veredicto = apuesta === paradas ? "Acertaste. La BFS no sabía que estabas apostando."
        : Math.abs(apuesta - paradas) === 1 ? `Apostaste ${apuesta}. Casi: una parada de diferencia.`
        : apuesta > paradas ? `Apostaste ${apuesta}. Wikipedia está más cerca de lo que parece.`
        : `Apostaste ${apuesta}. Hay estaciones que quedan a trasmano.`;
      mostrar(res, `<span class="grande">${paradas} ${paradas === 1 ? "parada" : "paradas"}.</span>
        <p>${veredicto}</p>
        <p>La onda tuvo que tocar <b>${M.fmt(visitadas)}</b> estaciones antes de dar con ${M.esc(G.titulos[d])}.
        A ${paradas} paradas o menos de ${M.esc(G.titulos[o])} hay ${M.fmt(hastaAqui)} de las ${M.fmt(G.ady.length)}.
        La más lejana está a ${nv.length - 1}.</p>`);
    }
    corriendo = false;
    M.$("#exSalir", s).disabled = false;
  }

  function mostrar(caja, html) { caja.innerHTML = html; caja.classList.remove("oculto"); }

  // Onda de la BFS: anillos concéntricos, uno por nivel. Nunca se dibujan todas las
  // estaciones: por nivel, las más enlazadas y la de la ruta.
  async function onda(s, o, d, r, nv, ruta) {
    const svg = M.$("#exOnda", s);
    svg.innerHTML = "";
    // escritorio: círculo a la izquierda y barras a la derecha; móvil: barras debajo
    const movil = svg.clientWidth < 560;
    const L = nv.length - 1;
    const W = movil ? 400 : 900, cx = movil ? 200 : 330, cy = movil ? 195 : 280, R = movil ? 185 : 256;
    const barraX = movil ? 70 : 680, barraY0 = movil ? 430 : 40, barraPaso = movil ? 24 : Math.min(48, 480 / Math.max(L, 1));
    const barraAncho = movil ? 240 : 190;
    const H = movil ? barraY0 + barraPaso * (L + 1) : 560;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const radio = (k) => (k === 0 ? 0 : 26 + (R - 26) * (k / Math.max(L, 1)));
    const fondo = M.el("circle", { cx, cy, r: 0, class: "onda" }, svg);
    const capaAnillos = M.el("g", {}, svg), capaRuta = M.el("g", {}, svg), capaPtos = M.el("g", {}, svg), capaTxt = M.el("g", {}, svg);
    const enRuta = new Set(ruta || []);
    const pos = new Map();
    let total = 0;
    const cont = M.$("#exCont", s);
    const barraMax = Math.max(...nv.map((x) => x.length));
    for (let k = 0; k <= L; k++) {
      const lista = nv[k];
      const y = barraY0 + k * barraPaso;
      const anillo = M.el("circle", { cx, cy, r: radio(k), class: "anillo vivo", opacity: 0 }, capaAnillos);
      // muestra del nivel: la de la ruta y las más enlazadas
      const muestra = lista.filter((v) => enRuta.has(v));
      const resto = lista.filter((v) => !enRuta.has(v)).sort((a, b) => M.gradoEnt[b] - M.gradoEnt[a] || a - b);
      muestra.push(...resto.slice(0, Math.min(k === 0 ? 0 : 10, resto.length)));
      const t0 = total;
      total += lista.length;
      await M.anima(k === 0 ? 0 : 520, (t) => {
        const tt = M.suave(t);
        fondo.setAttribute("r", radio(k - 1) + (radio(k) - radio(k - 1)) * tt);
        anillo.setAttribute("opacity", tt);
        cont.innerHTML = `Nivel ${k} · <b>${M.fmt(Math.round(t0 + lista.length * tt))}</b> estaciones alcanzadas`;
      });
      if (k > 0) capaAnillos.querySelectorAll(".vivo").forEach((a) => a !== anillo && a.setAttribute("class", "anillo"));
      muestra.forEach((v, i) => {
        const ang = enRuta.has(v) ? -0.35 + 0.0 * k : (i + 0.5) / muestra.length * 2 * Math.PI + k * 0.7;
        const p = k === 0 ? [cx, cy] : [cx + radio(k) * Math.cos(ang), cy + radio(k) * Math.sin(ang)];
        pos.set(v, p);
        const l = M.lineaDe(v);
        const c = M.el("circle", { cx: p[0], cy: p[1], r: enRuta.has(v) ? 8 : 5, fill: enRuta.has(v) ? "#fff" : l.color,
          stroke: "#1b1b19", "stroke-width": enRuta.has(v) ? 3 : 1.5, class: v === d ? "pto dest" : "" }, capaPtos);
        M.el("title", {}, c).textContent = `${G.titulos[v]} · ${k} paradas · línea ${l.num} (${l.nombre})`;
      });
      // barra de la derecha
      const yb = y, ancho = barraAncho * Math.sqrt(lista.length / barraMax);
      M.el("rect", { x: barraX, y: yb - 11, width: Math.max(2, ancho), height: 16, rx: 3, fill: k === (ruta ? ruta.length - 1 : -1) ? "#c62828" : "#10284f" }, capaTxt);
      const tx = M.el("text", { x: barraX - 10, y: yb + 2, "text-anchor": "end", class: "sub" }, capaTxt);
      tx.textContent = `${k}`;
      const tn = M.el("text", { x: barraX + Math.max(2, ancho) + 6, y: yb + 2, class: "sub" }, capaTxt);
      tn.textContent = M.fmt(lista.length);
      if (ruta && k === ruta.length - 1) {
        // la ruta atraviesa los anillos
        const pts = ruta.map((v) => pos.get(v)).filter(Boolean);
        M.el("polyline", { points: pts.map((p) => p.join(",")).join(" "), fill: "none", stroke: "#1b1b19", "stroke-width": 4, "stroke-linejoin": "round" }, capaRuta);
        const pd = pos.get(d);
        const izq = pd[0] > W - 140;  // si no cabe a la derecha, a la izquierda
        const et = M.el("text", { x: pd[0] + (izq ? -14 : 14), y: pd[1] - 12, "text-anchor": izq ? "end" : "start", class: "nombre nombre-fondo" }, capaTxt);
        et.textContent = G.titulos[d];
        await M.anima(450, () => {});
      }
    }
    const eo = M.el("text", { x: cx, y: cy + 30, "text-anchor": "middle", class: "nombre nombre-fondo" }, capaTxt);
    eo.textContent = G.titulos[o];
    const tit = M.el("text", { x: barraX - 22, y: barraY0 - 22, class: "sub" }, capaTxt);
    tit.textContent = "paradas · estaciones";
    cont.innerHTML = `<b>${M.fmt(total)}</b> estaciones alcanzables desde ${M.esc(G.titulos[o])}`;
  }
})();
