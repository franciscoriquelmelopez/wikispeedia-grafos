// Pruebas de la web: lo que el JavaScript recalcula debe coincidir con lo que generó el C++.
// Uso: node tests/web/test_web.js resultados
"use strict";
const fs = require("fs");
const path = require("path");
const N = require("../../web/js/nucleo.js");

const res = process.argv[2] || "resultados";
const leer = (f) => JSON.parse(fs.readFileSync(path.join(res, f), "utf8"));
const G = leer("web/grafo.json"), f1 = leer("fase1.json"), f4 = leer("fase4.json"), f5 = leer("fase5.json");
const facil = leer("web/facil.json"), arregla = leer("web/arregla.json");
const ady = G.ady, n = ady.length;

let ok = 0, fallos = 0;
function comprobar(nombre, cond, detalle = "") {
  if (cond) { ok++; console.log(`  ok   ${nombre}`); }
  else { fallos++; console.log(`  FALLO ${nombre} ${detalle}`); }
}
const cerca = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

// 1. BFS: histograma de distancias entre todos los pares = fase1
const t0 = Date.now();
const histo = new Array(10).fill(0);
let inalc = 0, diam = 0;
const todas = [];
for (let s = 0; s < n; s++) {
  const d = N.bfs(ady, s).dist;
  todas.push(d);
  for (let t = 0; t < n; t++) {
    if (t === s) continue;
    if (d[t] < 0) inalc++; else { histo[d[t]]++; diam = Math.max(diam, d[t]); }
  }
}
comprobar("BFS: histograma de distancias igual al de fase1", JSON.stringify(histo) === JSON.stringify(f1.histograma_distancias),
  JSON.stringify(histo));
comprobar("BFS: pares sin camino igual que fase1", inalc === f1.pares_inalcanzables, `${inalc}`);
comprobar("BFS: diámetro igual que fase1", diam === f1.diametro);
const ini = G.titulos.indexOf(f1.camino_diametro[0]), finD = G.titulos.indexOf(f1.camino_diametro.at(-1));
const cd = N.camino(N.bfs(ady, ini).padre, ini, finD).map((v) => G.titulos[v]);
comprobar("BFS: camino del diámetro igual que fase1", JSON.stringify(cd) === JSON.stringify(f1.camino_diametro));
console.log(`  (4604 BFS en ${(Date.now() - t0) / 1000} s)`);

// 2. Dijkstra "fácil": coste y saltos de los 2000 pares de muestra de fase2
let malCoste = 0, malSaltos = 0, malCorto = 0, malBits = 0;
const cache = new Map();
for (const [s, t, hc, hf, bc, bf] of facil.pares) {
  if (!cache.has(s)) cache.set(s, N.dijkstraFacil(ady, s));
  const r = cache.get(s);
  if (!cerca(r.D[t], bf, 1e-4)) malCoste++;
  if (N.camino(r.P, s, t).length - 1 !== hf) malSaltos++;
  if (todas[s][t] !== hc) malCorto++;
  const cc = N.camino(N.bfs(ady, s).padre, s, t);
  let bits = 0;
  for (let i = 0; i + 1 < cc.length; i++) bits += r.peso[cc[i]];
  if (!cerca(bits, bc, 1e-4)) malBits++;
}
comprobar("Dijkstra: coste del camino fácil igual que fase2 (2000 pares)", malCoste === 0, `${malCoste} distintos`);
comprobar("Dijkstra: saltos del camino fácil iguales que fase2", malSaltos === 0, `${malSaltos} distintos`);
comprobar("BFS: saltos del camino corto iguales que fase2", malCorto === 0, `${malCorto} distintos`);
comprobar("BFS + pesos: bits del camino corto iguales que fase2", malBits === 0, `${malBits} distintos`);

// 3. Solo ida: tamaños de la "pajarita" = fase1
const tipo = N.soloIda(ady, G.scc);
const cuenta = (c) => tipo.filter((x) => x === c).length;
comprobar("SCC: gigante", cuenta("G") === f1.scc_gigante);
comprobar("SCC: llegan a la gigante", cuenta("E") === f1.pajarita_llegan_a_gigante, `${cuenta("E")}`);
comprobar("SCC: solo ida (alcanzados desde la gigante)", cuenta("S") === f1.pajarita_alcanzados_desde_gigante, `${cuenta("S")}`);
comprobar("SCC: resto", cuenta("R") === f1.pajarita_resto, `${cuenta("R")}`);

// 4. Estación cerrada = artículos separados de fase5
const und = N.noDirigido(ady);
let malSep = 0;
for (const p of f5.articulacion.principales) {
  const v = G.titulos.indexOf(p.articulo);
  const r = N.cerrar(und, v);
  const nombres = r.aislados.map((x) => G.titulos[x]);
  if (r.aislados.length !== p.separados || !p.ejemplos_separados.every((e) => nombres.includes(e))) malSep++;
}
comprobar("Articulación: aislados al cerrar cada estación igual que fase5", malSep === 0, `${malSep} distintos`);
let puntos = 0;
for (let v = 0; v < n; v++) if (N.cerrar(und, v).aislados.length > 0) puntos++;
comprobar("Articulación: número de puntos de articulación igual que fase5", puntos === f5.articulacion.numero_puntos, `${puntos}`);

// 5. Kruskal paso a paso = árbol de fase5
for (const clave of ["kruskal_temas", "kruskal_temas_corregido"]) {
  const k = f5[clave];
  const pasos = N.kruskalPasos(k.pesos.map((f, a) => f.map((x, b) => (a === b ? Infinity : x))));
  const arbol = pasos.filter((p) => p.acepta).map((p) => `${p.u}-${p.v}`);
  const cpp = k.aristas_arbol.map((e) => `${e.a}-${e.b}`);
  const coste = pasos.filter((p) => p.acepta).reduce((s, p) => s + p.w, 0);
  comprobar(`Kruskal (${clave}): mismas aristas y orden que fase5`, JSON.stringify(arbol) === JSON.stringify(cpp));
  comprobar(`Kruskal (${clave}): mismo coste`, cerca(coste, k.coste_kruskal, 1e-4), `${coste}`);
}

// 6. Obras: efecto exacto de cada enlace solo = fase4 (todos los orígenes)
const todos = [...Array(n).keys()];
const base = { dists: todas, inv: todas.reduce((s, d, i) => s + d.reduce((a, x, j) => a + (j !== i && x > 0 ? 1 / x : 0), 0), 0) };
let malObra = 0;
const muestraEnlaces = [...f4.voraz_atajos.enlaces.slice(0, 3), ...f4.voraz_eficiencia.enlaces.slice(0, 2), ...f4.azar.enlaces.slice(0, 2)];
for (const e of muestraEnlaces) {
  const r = N.evaluarObras(ady, todos, base, [[e.desde_id, e.hasta_id]]);
  const ahorroEsperado = e.pares_nuevos_sola > 0 ? null : e.reduccion_suma_distancias_sola;
  if (ahorroEsperado !== null && Math.round(r.paradasAhorradas) !== ahorroEsperado) malObra++;
  if (Math.round(r.paresNuevos) !== e.pares_nuevos_sola) malObra++;
  if (!cerca(r.ganEficiencia, e.ganancia_eficiencia_sola, 1e-3)) malObra++;
}
comprobar("Obras: efecto exacto de 7 enlaces igual que fase4", malObra === 0, `${malObra} distintos`);

// 7. Obras con la muestra de 150 orígenes que usa la web: error frente al valor exacto del C++
const muestra = arregla.muestra;
const baseM = N.medirDesde(ady, muestra, []);
for (const k of ["voraz_atajos", "hubs", "azar"]) {
  const r = N.evaluarObras(ady, muestra, baseM, f4[k].enlaces.map((e) => [e.desde_id, e.hasta_id]));
  const err = Math.abs(r.cambioDist - f4[k].cambio_distancia_media) / Math.abs(f4[k].cambio_distancia_media);
  console.log(`  (${k}: muestra ${r.cambioDist.toFixed(5)} frente a exacto ${f4[k].cambio_distancia_media.toFixed(5)}, error ${(100 * err).toFixed(0)}%)`);
  if (k === "voraz_atajos") comprobar("Obras: la estimación con muestra del conjunto voraz se desvía < 5%", err < 0.05);
  if (k === "azar") comprobar("Obras: la estimación con muestra del conjunto al azar se desvía < 30%", err < 0.30);
}
const rv = N.evaluarObras(ady, muestra, baseM, f4.voraz_atajos.enlaces.map((e) => [e.desde_id, e.hasta_id]));
const rh = N.evaluarObras(ady, muestra, baseM, f4.hubs.enlaces.map((e) => [e.desde_id, e.hasta_id]));
const ra = N.evaluarObras(ady, muestra, baseM, f4.azar.enlaces.map((e) => [e.desde_id, e.hasta_id]));
comprobar("Obras: con la muestra se mantiene el orden voraz > hubs > azar", rv.cambioDist < rh.cambioDist && rh.cambioDist < ra.cambioDist);

console.log(`test_web: ${ok}/${ok + fallos} comprobaciones correctas`);
process.exit(fallos ? 1 : 0);
