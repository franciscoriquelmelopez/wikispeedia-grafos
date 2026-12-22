// demo.js — Ejemplos de cada pantalla y visita guiada.
//  ?demo     visita guiada de unos dos minutos (make demo). Respeta la pausa.
//  ?ejemplo  deja la pantalla del enlace con su ejemplo hecho (para las capturas).
// Los ejemplos usan las mismas funciones que usaría una persona.
(function () {
  "use strict";
  const demo = /[?&]demo\b/.test(location.search), ejemplo = /[?&]ejemplo\b/.test(location.search);
  if (!window.DATOS || (!demo && !ejemplo)) return;
  const M = window.Metro, G = M.G, N = window.Nucleo;
  const id = (t) => M.idDe.get(t);
  const P = (k) => window.Pantallas.find((p) => p.id === k);
  const clic = (sel) => { const e = document.querySelector(sel); if (e) e.click(); };
  M.sembrar(20261222);

  // id -> acción (sin esperas de lectura) y elemento que enseñar al terminar
  const EJ = {
    inicio: { f: async () => clic('#p-inicio .apuesta button[data-k="4"]'), ver: "#porRespuesta" },
    expres: { f: () => P("expres").preparar(id("Batman"), id("Coconut crab"), 5), ver: "#exRes" },
    tranquila: { f: () => P("tranquila").preparar(id(M.D.fase2.ejemplo.origen), id(M.D.fase2.ejemplo.destino)), ver: "#trRes" },
    soloida: { f: async () => P("soloida").preparar(), ver: "#sPajarita" },
    pasajeros: { f: async () => {
      const o = id("Brain"), d = id("Telephone");
      P("pasajeros").preparar(`${o}-${d}`, N.camino(N.bfs(G.ady, o).padre, o, d)); }, ver: "#pjPerdidos" },
    ministro: { f: () => P("ministro").preparar([[id("Europe"), id("Zebra")], [id("United States"), id("Bean")], [id("Pyramid"), id("Telephone")]]), ver: "#miVoraz" },
    cerrada: { f: () => P("cerrada").preparar(id("Tourette syndrome")), ver: "#ceRes" },
    plano: { f: async () => { M.estado.rapido = true; await P("plano").preparar(); M.estado.rapido = false; }, ver: "#plRes" },
    carrera: { f: () => P("carrera").preparar(4, "floyd"), ver: "#caRes" },
    fin: { f: async () => {}, ver: null },
  };
  const ver = (sel) => { const e = sel && document.querySelector(sel); if (e) e.scrollIntoView({ block: "center", behavior: M.reducido.matches ? "auto" : "smooth" }); };

  if (ejemplo) {
    const k = (location.hash || "#inicio").slice(1);
    if (EJ[k]) { const r = EJ[k].f(); window.scrollTo(0, 0); Promise.resolve(r).then(() => window.scrollTo(0, 0)); }
    return;
  }

  // visita guiada: [pantalla, título, segundos]
  const pasos = [
    ["inicio", "Una pregunta y un trayecto real", 9],
    ["expres", "1 · BFS: la onda crece parada a parada", 15],
    ["tranquila", "2 · Dijkstra: dos trenes, dos criterios", 13],
    ["soloida", "3 · SCC: un destino sin billete de vuelta", 11],
    ["pasajeros", "4 · Partidas reales frente al óptimo", 13],
    ["ministro", "5 · Tres obras contra el algoritmo voraz", 12],
    ["cerrada", "6 · Cerrar estaciones casi no rompe nada", 11],
    ["plano", "7 · Kruskal une los temas", 16],
    ["carrera", "8 · La carrera: BFS frente a Floyd", 11],
    ["fin", "5 cosas que no esperábamos", 9],
  ];

  const banda = document.createElement("div");
  banda.className = "demo-banda";
  banda.setAttribute("role", "status");
  document.body.appendChild(banda);

  (async () => {
    await M.espera(400);
    let deuda = 0;  // segundos de más que llevan los pasos anteriores: se recuperan en los siguientes
    for (let i = 0; i < pasos.length; i++) {
      const [k, titulo, seg] = pasos[i];
      banda.innerHTML = `<b>Visita guiada ${i + 1}/${pasos.length}</b> <span>${titulo}</span> <a href="./#inicio">Salir</a>`;
      const t0 = performance.now();
      location.hash = k;
      await M.espera(k === "inicio" ? 1500 : 700);  // un momento para ver la pantalla antes de actuar
      await EJ[k].f();
      ver(EJ[k].ver);
      // (performance.now incluye las pausas; se descuentan para no recortar al que pausa)
      const usado = performance.now() - t0 - M.tiempoPausado(t0);
      let resto = seg * 1000 - usado - deuda;
      deuda = Math.max(0, -resto);
      resto = Math.max(resto, 2500);  // siempre un momento para leer el resultado
      await M.espera(resto);
    }
    banda.innerHTML = `<b>Fin de la visita.</b> <a href="./#inicio">Explorar por tu cuenta</a>`;
  })();
})();
