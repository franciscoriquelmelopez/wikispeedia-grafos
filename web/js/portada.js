// portada.js — Una pregunta y un trayecto sorprendente sacado de los datos.
(function () {
  "use strict";
  const M = window.Metro, D = M.D, G = M.G;
  window.Pantallas = window.Pantallas || [];

  // El trayecto: de los que más gente abandona (fase3, >= 30 intentos), el más jugado.
  const perdidos = D.partidas.mas_perdidos;
  const elegido = perdidos.reduce((a, b) => (b.intentos > a.intentos ? b : a));

  window.Pantallas.push({
    id: "inicio", corto: "Inicio", titulo: "Inicio",
    montar(s) {
      const o = G.titulos[elegido.origen], d = G.titulos[elegido.destino];
      s.innerHTML = `<div class="portada">
        <h1 class="pregunta" id="t-inicio">¿Cuántas paradas hay de <span>${M.esc(o)}</span> a <span>${M.esc(d)}</span>?</h1>
        <div class="apuesta" role="group" aria-label="Tu respuesta">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<button data-k="${k}" aria-pressed="false">${k}</button>`).join("")}</div>
        <p class="nota" style="margin-top:.4rem">Una parada es un clic en un enlace. Elige un número.</p>
        <div id="porRespuesta" class="oculto">
          <div class="escenario"><svg class="svg-metro" id="porRuta" role="img"></svg></div>
          <div class="hallazgo">
            <span class="grande" id="porTitular"></span>
            <p id="porTexto"></p>
          </div>
          <div class="siguiente"><a class="boton principal" href="#expres">Primera línea: Ruta exprés</a></div>
        </div>
      </div>`;
      s.querySelectorAll(".apuesta button").forEach((b) => b.addEventListener("click", () => responder(+b.dataset.k, s)));
    },
  });

  async function responder(k, s) {
    s.querySelectorAll(".apuesta button").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.k === k)));
    const r = window.Nucleo.bfs(G.ady, elegido.origen);
    const ruta = window.Nucleo.camino(r.padre, elegido.origen, elegido.destino);
    const paradas = ruta.length - 1;
    M.$("#porRespuesta", s).classList.remove("oculto");
    const svg = M.$("#porRuta", s);
    svg.innerHTML = "";
    const vertical = svg.clientWidth < 560;
    const dib = M.dibujarRuta(svg, ruta, { ancho: vertical ? 360 : 900, vertical });
    M.encajar(svg, dib, vertical ? 340 : 900);
    M.$("#porTitular", s).textContent = `${["Cero", "Una", "Dos", "Tres", "Cuatro", "Cinco", "Seis", "Siete", "Ocho", "Nueve"][paradas]} paradas.` +
      (k === paradas ? " Acertaste." : ` No ${k}.`);
    const pct = Math.round(100 * elegido.tasa_abandono);
    M.$("#porTexto", s).innerHTML = `${M.fmt(elegido.intentos)} personas jugaron este trayecto en Wikispeedia.
      El <b>${pct}%</b> se bajó antes de llegar. Las que llegaron necesitaron una mediana de
      <b>${M.fmt(elegido.clics_mediana)}</b> clics. El camino corto pasa por <b>${M.esc(G.titulos[ruta[1]])}</b>.`;
    await M.anima(2200, (t) => dib.tren(M.suave(t)));
  }
})();
