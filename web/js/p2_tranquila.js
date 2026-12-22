// p2_tranquila.js — Pantalla 2, Dijkstra: "Ruta tranquila".
// Peso de cada tramo (fase 2): log2(1 + salidas de la estación de la que se parte).
// Elegir entre 300 salidas cuesta más (8,2 bits de duda) que elegir entre 3 (2 bits).
(function () {
  "use strict";
  const M = window.Metro, D = M.D, G = M.G, N = window.Nucleo;
  const f2 = D.fase2;
  window.Pantallas = window.Pantallas || [];
  const ej = f2.ejemplo;
  const salidas = (v) => G.ady[v].length;
  const bitsDe = (v) => Math.log2(1 + salidas(v));

  const pantalla = {
    id: "tranquila", num: 2, corto: "2 Tranquila", titulo: "Ruta tranquila", alg: "Dijkstra",
    montar(s) {
      const pctDistinta = 100 * (1 - f2.fraccion_mismo_camino);
      const extra1 = f2.histograma_saltos_extra_facil[1];
      const ahorro = 100 * (1 - f2.bits_medios_mas_facil / f2.bits_medios_mas_corto);
      s.innerHTML = `
        <header class="cartel"><span class="num">2</span><h2 id="t-tranquila">Ruta tranquila</h2><span class="alg">Dijkstra</span></header>
        <p class="reto">Llegar al mismo sitio sin pasar por los grandes intercambiadores.
          <small>En una estación con 300 salidas cuesta decidir. Cada parada cuesta log<sub>2</sub>(1 + salidas) bits de duda:
          2 bits con 3 salidas, 8,2 con 300. El tren exprés va por el camino con menos paradas; el tranquilo, por el de menos duda.</small></p>
        <div class="mando">
          <div class="campo"><label for="trO">Origen</label><input id="trO" list="estaciones" autocomplete="off" value="${M.esc(ej.origen)}"></div>
          <div class="campo"><label for="trD">Destino</label><input id="trD" list="estaciones" autocomplete="off" value="${M.esc(ej.destino)}"></div>
          <button class="boton discreto" id="trAzar">Otro par</button>
          <button class="boton principal" id="trSalir">Salen los dos</button>
        </div>
        <p class="nota" id="trAviso" aria-live="polite">Los dos trenes avanzan a la vez. Su velocidad es la misma en bits: en cada estación tardan lo que cuesta decidir allí.</p>
        <div class="escenario oculto" id="trEsc">
          <div class="leyenda-esc"><span class="contador" id="trCabA"></span><span>Bajo cada nombre: salidas (enlaces) de la estación.</span></div>
          <svg class="svg-metro" id="trA" role="img" aria-label="Ruta exprés (menos paradas)"></svg>
          <div class="leyenda-esc" style="margin-top:.6rem"><span class="contador" id="trCabB"></span></div>
          <svg class="svg-metro" id="trB" role="img" aria-label="Ruta tranquila (menos bits de duda)"></svg>
        </div>
        <div class="hallazgo oculto" id="trRes" aria-live="polite"></div>
        <div class="datos-fila">
          <div class="dato"><b>${M.fmt(pctDistinta, 0)}%</b><span>de ${M.fmt(f2.pares_muestra)} pares al azar toman caminos distintos</span></div>
          <div class="dato"><b>${extra1}</b><span>de esos ${M.fmt(f2.pares_muestra)} necesitan una parada más${f2.histograma_saltos_extra_facil.slice(2).every((x) => x === 0) ? ". Ninguno, dos" : ""}.</span></div>
          <div class="dato"><b>${M.fmt(ahorro, 0)}%</b><span>menos duda de media: ${M.fmt(f2.bits_medios_mas_corto, 1)} → ${M.fmt(f2.bits_medios_mas_facil, 1)} bits</span></div>
        </div>
        <p class="nota">Casi siempre hay otro camino igual de corto que esquiva los intercambiadores. Lo aburrido: el ahorro es pequeño.</p>
        ${M.comoFunciona({
          pasos: [
            "Distancia 0 al origen e infinito al resto. Todas las estaciones empiezan sin fijar.",
            "Se toma la estación sin fijar de menor distancia (aquí, con un montículo) y se fija: ya no puede mejorar porque los pesos no son negativos.",
            "Para cada vecino u de v: si D[v] + peso(v) &lt; D[u], se actualiza D[u] y su padre pasa a ser v.",
            "Se repite hasta fijar todas. El camino se reconstruye con el array de padres.",
            "Con todos los pesos iguales a 1 da lo mismo que la BFS; el proyecto lo comprueba en las pruebas.",
          ],
          orden: "O((|V| + |E|) log |V|)",
          ordenNota: "Con montículo binario. La versión de los apuntes busca el mínimo recorriendo el vector, O(|V|²), y también está implementada; las dos dan el mismo resultado.",
          fragmentos: ["dijkstra"],
        })}`;
      enlazar(s);
    },
  };
  window.Pantallas.push(pantalla);

  let corriendo = false;
  function enlazar(s) {
    const o = M.$("#trO", s), d = M.$("#trD", s);
    M.$("#trAzar", s).addEventListener("click", () => {
      // un par de la muestra de fase2 donde los caminos difieren
      const dif = D.facil.pares.filter((p) => Math.abs(p[4] - p[5]) > 1e-9);
      const p = dif[Math.floor(M.azar() * dif.length)];
      o.value = G.titulos[p[0]]; d.value = G.titulos[p[1]];
      viajar(s, p[0], p[1]);
    });
    M.$("#trSalir", s).addEventListener("click", () => {
      const a = M.leerEstacion(o), b = M.leerEstacion(d);
      if (a < 0 || b < 0 || a === b) { M.$("#trAviso", s).textContent = "Elige dos estaciones distintas de la lista."; return; }
      viajar(s, a, b);
    });
    pantalla.preparar = (a, b) => { o.value = G.titulos[a]; d.value = G.titulos[b]; return viajar(s, a, b); };
  }

  async function viajar(s, o, d) {
    if (corriendo) return;
    corriendo = true;
    const res = M.$("#trRes", s);
    res.classList.add("oculto");
    const b = N.bfs(G.ady, o), dj = N.dijkstraFacil(G.ady, o);
    const rA = N.camino(b.padre, o, d), rB = dj.P[d] >= 0 ? N.camino(dj.P, o, d) : null;
    const esc = M.$("#trEsc", s);
    if (!rA) {
      esc.classList.add("oculto");
      res.innerHTML = `<span class="grande">Ningún tren.</span><p>No hay camino de ${M.esc(G.titulos[o])} a ${M.esc(G.titulos[d])}. Ni rápido ni tranquilo.</p>`;
      res.classList.remove("oculto");
      corriendo = false;
      return;
    }
    esc.classList.remove("oculto");
    esc.scrollIntoView({ block: "start", behavior: M.reducido.matches ? "auto" : "smooth" });
    const costes = (r) => r.slice(0, -1).map(bitsDe);
    const cA = costes(rA), cB = costes(rB);
    const tA = cA.reduce((x, y) => x + y, 0), tB = cB.reduce((x, y) => x + y, 0);
    const dibujar = (id, ruta) => {
      const svg = M.$(id, s);
      svg.innerHTML = "";
      const vertical = svg.clientWidth < 560;
      const dib = M.dibujarRuta(svg, ruta, { ancho: vertical ? 360 : 900, vertical, desplaza: vertical ? [30, 30] : [70, 95],
        sub: (v, i) => (i === ruta.length - 1 ? "destino" : `${salidas(v)} salidas`) });
      return dib;
    };
    const dA = dibujar("#trA", rA), dB = dibujar("#trB", rB);
    // misma escala en los dos planos, alineados a la izquierda, para compararlos
    const w = Math.max(dA.caja[0], dB.caja[0], M.$("#trA", s).clientWidth < 560 ? 340 : 900);
    M.$("#trA", s).setAttribute("viewBox", `0 0 ${w} ${dA.caja[1]}`);
    M.$("#trB", s).setAttribute("viewBox", `0 0 ${w} ${dB.caja[1]}`);
    const cab = (nombre, r, t, c) => `${nombre} · <b>${r.length - 1}</b> paradas · <b>${M.fmt(c, 1)}</b> bits`;
    const total = Math.max(tA, tB);
    const ms = 1400 + 170 * total;
    await M.anima(ms, (t) => {
      const c = t * total;
      dA.trenCoste(cA, Math.min(c, tA));
      dB.trenCoste(cB, Math.min(c, tB));
      M.$("#trCabA", s).innerHTML = cab("Exprés (BFS)", rA, 0, Math.min(c, tA));
      M.$("#trCabB", s).innerHTML = cab("Tranquila (Dijkstra)", rB, 0, Math.min(c, tB));
    });
    res.innerHTML = explicar(rA, rB, tA, tB, o, d);
    res.classList.remove("oculto");
    corriendo = false;
  }

  function explicar(rA, rB, tA, tB, o, d) {
    const mismo = rA.length === rB.length && rA.every((v, i) => v === rB[i]);
    if (mismo) {
      return `<span class="grande">El mismo camino.</span><p>Aquí la ruta con menos paradas ya es la más tranquila: ${M.fmt(tA, 1)} bits.
        Pasa en el ${M.fmt(100 * f2.fraccion_mismo_camino, 0)}% de los pares. Prueba con otro.</p>`;
    }
    const enB = new Set(rB);
    const evitada = rA.slice(1, -1).filter((v) => !enB.has(v)).sort((x, y) => salidas(y) - salidas(x))[0];
    const enA = new Set(rA);
    const usada = rB.slice(1, -1).filter((v) => !enA.has(v)).sort((x, y) => salidas(x) - salidas(y))[0];
    const extra = rB.length - rA.length;
    let txt = `<span class="grande">${M.fmt(tA - tB, 1)} bits menos${extra ? `, ${extra} parada más` : ", mismas paradas"}.</span>`;
    if (evitada !== undefined) {
      txt += `<p>La exprés pasa por <b>${M.esc(G.titulos[evitada])}</b>, con ${salidas(evitada)} salidas: decidir allí cuesta ${M.fmt(bitsDe(evitada), 1)} bits.`;
      if (usada !== undefined) txt += ` La tranquila la esquiva por <b>${M.esc(G.titulos[usada])}</b> (${salidas(usada)} salidas, ${M.fmt(bitsDe(usada), 1)} bits).`;
      txt += `</p>`;
    }
    if (tB > tA - 1e-9) txt += `<p>Esta vez no hay ahorro: dos caminos empatan.</p>`;
    txt += `<p class="nota">Los bits de duda son un modelo: suponen que eliges al azar entre las salidas. Las personas no lo hacen, como se ve en la pantalla 4.</p>`;
    return txt;
  }
})();
