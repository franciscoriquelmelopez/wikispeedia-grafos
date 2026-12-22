// nucleo.js — Cálculos que la web repite en el navegador. Son traducciones directas
// de los algoritmos en C++ del proyecto y tests/web/test_web.js comprueba que dan
// exactamente lo mismo que los ficheros generados por el C++.
// Funciona como script clásico (window.Nucleo) y en Node (module.exports).
(function (raiz) {
  "use strict";

  // BFS desde s (src/recorridos.cpp: bfs). Devuelve distancias, padres y niveles.
  function bfs(ady, s) {
    const n = ady.length;
    const dist = new Int16Array(n).fill(-1), padre = new Int32Array(n).fill(-1);
    const cola = new Int32Array(n);
    let cab = 0, fin = 0;
    cola[fin++] = s; dist[s] = 0; padre[s] = s;
    while (cab < fin) {
      const v = cola[cab++];
      const l = ady[v];
      for (let i = 0; i < l.length; i++) {
        const u = l[i];
        if (dist[u] < 0) { dist[u] = dist[v] + 1; padre[u] = v; cola[fin++] = u; }
      }
    }
    return { dist, padre, orden: cola.subarray(0, fin) };
  }

  function camino(padre, s, t) {
    if (padre[t] < 0) return null;
    const c = [t];
    while (c[0] !== s) c.unshift(padre[c[0]]);
    return c;
  }

  // Nodos agrupados por nivel (la "onda" de la BFS).
  function niveles(dist) {
    const nv = [];
    for (let v = 0; v < dist.length; v++) {
      const d = dist[v];
      if (d < 0) continue;
      (nv[d] || (nv[d] = [])).push(v);
    }
    return nv;
  }

  function traspuesto(ady) {
    const t = ady.map(() => []);
    ady.forEach((l, v) => l.forEach((u) => t[u].push(v)));
    return t;
  }

  // Dijkstra con montículo (src/caminos.cpp: dijkstraMonticulo) con el peso de la
  // fase 2: w(u,v) = log2(1 + grado de salida de u).
  function dijkstraFacil(ady, s) {
    const n = ady.length;
    const D = new Float64Array(n).fill(Infinity), P = new Int32Array(n).fill(-1);
    const T = new Uint8Array(n);
    const w = ady.map((l) => Math.log2(1 + l.length));
    D[s] = 0; P[s] = s;
    const hd = [0], hv = [s];  // montículo binario de pares (distancia, nodo)
    const meter = (d, v) => {
      let i = hd.length; hd.push(d); hv.push(v);
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (hd[p] < hd[i] || (hd[p] === hd[i] && hv[p] <= hv[i])) break;
        [hd[p], hd[i]] = [hd[i], hd[p]]; [hv[p], hv[i]] = [hv[i], hv[p]]; i = p;
      }
    };
    const sacar = () => {
      const d = hd[0], v = hv[0], ud = hd.pop(), uv = hv.pop();
      if (hd.length) {
        hd[0] = ud; hv[0] = uv;
        let i = 0;
        for (;;) {
          const a = 2 * i + 1, b = a + 1;
          let m = i;
          const menor = (x, y) => hd[x] < hd[y] || (hd[x] === hd[y] && hv[x] < hv[y]);
          if (a < hd.length && menor(a, m)) m = a;
          if (b < hd.length && menor(b, m)) m = b;
          if (m === i) break;
          [hd[m], hd[i]] = [hd[i], hd[m]]; [hv[m], hv[i]] = [hv[i], hv[m]]; i = m;
        }
      }
      return [d, v];
    };
    while (hd.length) {
      const [dv, v] = sacar();
      if (T[v]) continue;
      T[v] = 1;
      for (const u of ady[v]) {
        if (!T[u] && dv + w[v] < D[u]) { D[u] = dv + w[v]; P[u] = v; meter(D[u], u); }
      }
    }
    return { D, P, peso: w };
  }

  // Clasificación respecto a la componente fuertemente conexa gigante (fase 1):
  // 'G' gigante, 'E' llega a ella pero no se vuelve (entrada), 'S' se llega desde
  // ella pero no se sale (salida: "solo ida"), 'R' resto.
  function soloIda(ady, enGigante) {
    const n = ady.length, inv = traspuesto(ady);
    let rep = -1;
    for (let v = 0; v < n; v++) if (enGigante[v]) { rep = v; break; }
    const desde = bfs(ady, rep).dist, hacia = bfs(inv, rep).dist;
    const tipo = new Array(n);
    for (let v = 0; v < n; v++) {
      if (enGigante[v]) tipo[v] = "G";
      else if (hacia[v] >= 0) tipo[v] = "E";
      else if (desde[v] >= 0) tipo[v] = "S";
      else tipo[v] = "R";
    }
    return tipo;
  }

  // Versión no dirigida sin duplicados (src/grafo.cpp: noDirigido).
  function noDirigido(ady) {
    const s = ady.map(() => new Set());
    ady.forEach((l, u) => l.forEach((v) => { if (u !== v) { s[u].add(v); s[v].add(u); } }));
    return s.map((x) => [...x].sort((a, b) => a - b));
  }

  // "Estación cerrada": al quitar v del grafo no dirigido, qué nodos de la
  // componente de v quedan fuera del trozo mayor (mismo criterio que fase5).
  function cerrar(und, v) {
    const n = und.length, comp = new Int32Array(n).fill(-1);
    // componente original de v
    const orig = new Uint8Array(n), cola = [v];
    orig[v] = 1;
    for (let i = 0; i < cola.length; i++) for (const u of und[cola[i]]) if (!orig[u]) { orig[u] = 1; cola.push(u); }
    const trozos = [];
    for (const s of cola) {
      if (s === v || comp[s] >= 0) continue;
      const t = [s];
      comp[s] = trozos.length;
      for (let i = 0; i < t.length; i++) for (const u of und[t[i]]) if (u !== v && comp[u] < 0) { comp[u] = trozos.length; t.push(u); }
      trozos.push(t);
    }
    trozos.sort((a, b) => b.length - a.length);
    const aislados = [].concat(...trozos.slice(1));
    return { aislados, trozos: trozos.length, restoTam: trozos.length ? trozos[0].length : 0 };
  }

  // Kruskal paso a paso (src/arbol_expansion.cpp: kruskal) sobre una matriz de pesos.
  // Mismo orden que el C++: peso, luego u, luego v. Devuelve cada arista considerada.
  function kruskalPasos(pesos) {
    const k = pesos.length, L = [];
    for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) if (Number.isFinite(pesos[a][b])) L.push({ w: pesos[a][b], u: a, v: b });
    L.sort((x, y) => x.w - y.w || x.u - y.u || x.v - y.v);
    const padre = [...Array(k).keys()], rango = new Array(k).fill(0);
    const find = (x) => { while (padre[x] !== x) { padre[x] = padre[padre[x]]; x = padre[x]; } return x; };
    const pasos = [];
    let usadas = 0;
    for (const e of L) {
      const a = find(e.u), b = find(e.v);
      if (a === b) { pasos.push({ ...e, acepta: false }); continue; }
      if (rango[a] < rango[b]) padre[a] = b; else { padre[b] = a; if (rango[a] === rango[b]) rango[a]++; }
      pasos.push({ ...e, acepta: true });
      if (++usadas === k - 1) break;
    }
    return pasos;
  }

  // Efecto de añadir aristas, medido desde una lista de orígenes (fase 4: d' = min(d, d(i,u)+1+d(v,j))
  // con varias aristas a la vez => BFS sobre el grafo modificado).
  // Devuelve suma de distancias entre pares alcanzables antes, nº de pares alcanzables
  // y suma de 1/d (eficiencia).
  function medirDesde(ady, origenes, extra) {
    let g = ady;
    if (extra && extra.length) {
      g = ady.slice();
      for (const [u, v] of extra) { if (g[u] === ady[u]) g[u] = ady[u].slice(); if (!g[u].includes(v)) g[u].push(v); }
    }
    let suma = 0, pares = 0, inv = 0;
    const dists = [];
    for (const s of origenes) {
      const d = bfs(g, s).dist;
      dists.push(d);
      for (let j = 0; j < d.length; j++) if (j !== s && d[j] > 0) { suma += d[j]; pares++; inv += 1 / d[j]; }
    }
    return { suma, pares, inv, dists };
  }

  // Compara un conjunto de obras con el grafo original sobre los mismos orígenes.
  // cambioDist: cambio de la distancia media entre los pares que YA tenían camino.
  function evaluarObras(ady, origenes, base, extra) {
    const des = medirDesde(ady, origenes, extra);
    let sumaAntes = 0, sumaDespues = 0, nuevos = 0, pares = 0;
    for (let i = 0; i < origenes.length; i++) {
      const a = base.dists[i], b = des.dists[i], s = origenes[i];
      for (let j = 0; j < a.length; j++) {
        if (j === s) continue;
        if (a[j] > 0) { sumaAntes += a[j]; sumaDespues += b[j]; pares++; }
        else if (b[j] > 0) nuevos++;
      }
    }
    const n = ady.length, f = n / origenes.length;
    return {
      cambioDist: (sumaDespues - sumaAntes) / pares,
      paradasAhorradas: (sumaAntes - sumaDespues) * f,
      paresNuevos: nuevos * f,
      ganEficiencia: (des.inv - base.inv) / (origenes.length * (n - 1)),
    };
  }

  const Nucleo = { bfs, camino, niveles, traspuesto, dijkstraFacil, soloIda, noDirigido, cerrar, kruskalPasos, medirDesde, evaluarObras };
  if (typeof module !== "undefined" && module.exports) module.exports = Nucleo;
  else raiz.Nucleo = Nucleo;
})(typeof window !== "undefined" ? window : globalThis);
