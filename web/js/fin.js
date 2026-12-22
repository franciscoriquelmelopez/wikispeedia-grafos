// fin.js — Cierre: "5 cosas que no esperábamos". Cada cifra sale de los resultados del C++.
(function () {
  "use strict";
  const M = window.Metro, D = M.D, G = M.G, N = window.Nucleo;
  window.Pantallas = window.Pantallas || [];

  window.Pantallas.push({
    id: "fin", corto: "Fin", titulo: "5 cosas que no esperábamos",
    montar(s) {
      const f4 = D.fase4, f5 = D.fase5, J = D.fase3.jugadores, f1 = D.fase1;
      const va = f4.voraz_atajos.enlaces;
      const hub = va[0].desde_id, todasHub = va.every((e) => e.desde_id === hub);
      const und = N.noDirigido(G.ady);
      const masVecinas = und.reduce((m, l, v) => (l.length > und[m].length ? v : m), 0);
      const sepHub = N.cerrar(und, masVecinas).aislados.length;
      const record = f5.articulacion.principales.reduce((a, b) => (b.separados > a.separados ? b : a));
      // estación de solo ida con más salidas cuya única entrada viene de alguien sin entradas
      const tipo = N.soloIda(G.ady, G.scc), inv = N.traspuesto(G.ady);
      let ida = -1;
      for (let v = 0; v < G.ady.length; v++) if (tipo[v] === "E" && inv[v].length && inv[v].every((u) => !inv[u].length) && (ida < 0 || G.ady[v].length > G.ady[ida].length)) ida = v;
      const e4 = J.estrategia_por_posicion.find((e) => e.clics === 4);
      const kb = f5.kruskal_temas;
      const centro = kb.nodos.reduce((m, n, i) => (n.grado_en_arbol > kb.nodos[m].grado_en_arbol ? i : m), 0);
      const lin = M.LINEAS[G.temas.indexOf(kb.nodos[centro].nombre)];
      const cosas = [
        { cifra: `${va.length} de ${va.length}`, ir: "ministro", linea: "5 · Ministro de Transportes",
          txt: `obras del algoritmo salen de ${M.esc(G.titulos[hub])}${todasHub ? "" : " (casi todas)"}, la estación que ya tenía más salidas (${G.ady[hub].length}). Ahorran ${M.fmt(f4.voraz_atajos.cambio_distancia_media / f4.azar.cambio_distancia_media, 0)} veces más que ${va.length} enlaces al azar. Al que más tiene, más se le da.` },
        { cifra: `${sepHub}`, ir: "cerrada", linea: "6 · Estación cerrada",
          txt: `estaciones se quedan sin servicio si se cierra ${M.esc(G.titulos[masVecinas])}, con ${M.fmt(und[masVecinas].length)} vecinas. El récord es ${record.separados}, de ${f5.articulacion.principales.filter((p) => p.separados === record.separados).map((p) => M.esc(p.articulo)).join(" y ")}. La red no tiene un punto débil; tiene ${f5.articulacion.numero_puntos} muy pequeños.` },
        { cifra: `${G.ady[ida].length} → 1`, ir: "soloida", linea: "3 · Billete solo de ida",
          txt: `${M.esc(G.titulos[ida])} tiene ${G.ady[ida].length} enlaces de salida y uno de entrada, desde ${M.esc(G.titulos[inv[ida][0]])}, al que no enlaza nadie. Desde Wikipedia no se puede llegar. ${M.fmt(f1.sin_enlaces_entrada)} artículos no reciben ningún enlace.` },
        { cifra: `${M.fmt(e4.grado_entrada_medio[0])} → ${M.fmt(e4.grado_entrada_medio[1])}`, ir: "pasajeros", linea: "4 · Pasajeros perdidos",
          txt: `enlaces de entrada medios del origen y de la primera parada en las partidas de 4 clics. La gente no busca el destino: primero sube a un intercambiador. Así tarda ${M.fmt(J.clics_medios, 2)} clics donde bastaban ${M.fmt(J.optimo_medio, 2)}.` },
        { cifra: `${kb.nodos[centro].grado_en_arbol} de ${kb.nodos.length - 1}`, ir: "plano", linea: "7 · Plano de la red",
          txt: `vías del plano más barato entre temas salen de ${lin.nombre} si se mide la distancia sin corregir. Está cerca de todo y no dice nada. Hubo que restar esa cercanía para ver parejas con sentido, como ${M.LINEAS[G.temas.indexOf(f5.kruskal_temas_corregido.nodos[f5.kruskal_temas_corregido.aristas_arbol[0].a].nombre)].nombre} y ${M.LINEAS[G.temas.indexOf(f5.kruskal_temas_corregido.nodos[f5.kruskal_temas_corregido.aristas_arbol[0].b].nombre)].nombre}.` },
      ];
      s.innerHTML = `
        <header class="cartel"><span class="num">Fin</span><h2 id="t-fin">5 cosas que no esperábamos</h2></header>
        <ol class="cosas">${cosas.map((c, i) => `<li>
          <span class="cosa-num" aria-hidden="true">${i + 1}</span>
          <div><b class="cosa-cifra">${c.cifra}</b><p>${c.txt}</p><a href="#${c.ir}">Línea ${c.linea}</a></div></li>`).join("")}</ol>
        <p class="nota">Datos: West y Leskovec, Wikispeedia (SNAP, Stanford). ${M.fmt(f1.articulos)} artículos, ${M.fmt(f1.enlaces)} enlaces y ${M.fmt(f1.partidas_terminadas + f1.partidas_no_terminadas)} partidas.
          Algoritmos en C++17 sin librerías de grafos; esta web solo dibuja sus resultados y repite en JavaScript lo que se comprueba en <code>make pruebas-web</code>.</p>
        <p><a class="boton" href="?demo#inicio">Ver la visita guiada</a> <a class="boton discreto" href="#inicio">Volver al inicio</a></p>`;
    },
  });
})();
