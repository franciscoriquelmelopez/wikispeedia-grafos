// FASE 5 — (a) Puntos de articulación de la versión no dirigida del grafo.
// (b) Kruskal (y Prim para comprobar) sobre el grafo completo de temas y de subtemas,
//     con peso = distancia media simétrica entre temas: el "esqueleto" del conocimiento.
// Salida: resultados/fase5.json
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <numeric>

#include "arbol_expansion.hpp"
#include "articulacion.hpp"
#include "caminos.hpp"
#include "recorridos.hpp"
#include "util.hpp"
#include "wikispeedia.hpp"

// Distancia media entre grupos de artículos (pares alcanzables).
// corregida == false: w(A,B) = (d(A,B) + d(B,A)) / 2
// corregida == true : se resta el efecto de la centralidad de cada grupo (doble centrado):
//   d'(A,B) = d(A,B) - dSalida(A) - dEntrada(B) + dGlobal, y w = (d'(A,B) + d'(B,A)) / 2.
//   Así un tema muy central (p. ej. países) no queda "cerca de todo" solo por ser central.
static std::vector<double> distanciaGrupos(const std::vector<uint8_t>& D, int n, const std::vector<int>& grupo, int k,
                                           bool corregida) {
    std::vector<double> suma((size_t)k * k, 0), sumaSal(k, 0), sumaEnt(k, 0);
    std::vector<long long> c((size_t)k * k, 0), cSal(k, 0), cEnt(k, 0);
    double sumaG = 0;
    long long cG = 0;
    for (int s = 0; s < n; ++s) {
        if (grupo[s] < 0) continue;
        for (int t = 0; t < n; ++t) {
            uint8_t d = D[(size_t)s * n + t];
            if (s == t || grupo[t] < 0 || d == INF8) continue;
            size_t i = (size_t)grupo[s] * k + grupo[t];
            suma[i] += d, ++c[i];
            sumaSal[grupo[s]] += d, ++cSal[grupo[s]];
            sumaEnt[grupo[t]] += d, ++cEnt[grupo[t]];
            sumaG += d, ++cG;
        }
    }
    std::vector<double> m((size_t)k * k, INF);
    for (int a = 0; a < k; ++a)
        for (int b = 0; b < k; ++b) {
            size_t i = (size_t)a * k + b;
            if (!c[i]) continue;
            m[i] = suma[i] / c[i];
            if (corregida) m[i] += -sumaSal[a] / cSal[a] - sumaEnt[b] / cEnt[b] + sumaG / cG;
        }
    std::vector<double> w((size_t)k * k, INF);
    for (int a = 0; a < k; ++a)
        for (int b = 0; b < k; ++b)
            if (a != b) {
                size_t i = (size_t)a * k + b, j = (size_t)b * k + a;
                if (m[i] < INF && m[j] < INF) w[i] = (m[i] + m[j]) / 2;
            }
    return w;
}

int main(int argc, char** argv) {
    const std::string dir = argumento(argc, argv, "--datos", "data/wikispeedia_paths-and-graph");
    const std::string out = argumento(argc, argv, "--salida", "resultados");
    Wikispeedia W = cargarWikispeedia(dir, false, false);
    const Grafo& G = W.G;
    const int n = G.n;

    // ------------------------------------------------- (a) puntos de articulación
    const Grafo U = G.noDirigido();
    Cronometro tArt;
    ResultadoArticulacion art = puntosArticulacion(U);
    double segArt = tArt.segundos();
    std::vector<int> ord = art.puntos;
    std::stable_sort(ord.begin(), ord.end(), [&](int a, int b) { return art.separados[a] > art.separados[b]; });
    long long totalSeparables = 0;
    for (int v : art.puntos) totalSeparables += art.separados[v];
    std::vector<int> histoSep(6, 0);  // 1, 2, 3, 4-9, 10-99, 100+
    for (int v : art.puntos) {
        int s = art.separados[v];
        ++histoSep[s == 1 ? 0 : s == 2 ? 1 : s == 3 ? 2 : s < 10 ? 3 : s < 100 ? 4 : 5];
    }
    // ¿Qué artículos quedan aislados al quitar cada uno de los principales?
    // Y en el grafo DIRIGIDO: ¿cuántos dejan de ser alcanzables desde el artículo más enlazado?
    int hub = 0;
    {
        std::vector<int> gEnt(n, 0);
        for (int u = 0; u < n; ++u)
            for (int v : G.ady[u]) ++gEnt[v];
        hub = (int)(std::max_element(gEnt.begin(), gEnt.end()) - gEnt.begin());
    }
    auto alcanzablesSin = [&](int quitado) {
        Grafo H(n);
        for (int u = 0; u < n; ++u)
            if (u != quitado)
                for (int v : G.ady[u])
                    if (v != quitado) H.addArista(u, v);
        auto r = bfs(H, hub);
        return (int)std::count_if(r.dist.begin(), r.dist.end(), [](int d) { return d >= 0; });
    };
    const int alcBase = alcanzablesSin(-1);

    // Comprobación con el algoritmo trivial de los apuntes en los 10 principales:
    // quitar el nodo y contar componentes conexas con BFS_comp.
    const auto compsBase = componentesConexas(U);
    const int compBase = (int)compsBase.size();
    std::vector<int> compDe(n);
    for (int c = 0; c < compBase; ++c)
        for (int x : compsBase[c]) compDe[x] = c;

    Json j(out + "/fase5.json");
    j.obj();
    j.k("articulacion").obj();
    j.k("numero_puntos").v(art.puntos.size());
    j.k("fraccion_articulos").v((double)art.puntos.size() / n);
    j.k("total_articulos_separables").v(totalSeparables);
    j.k("histograma_separados").obj().k("1").v(histoSep[0]).k("2").v(histoSep[1]).k("3").v(histoSep[2])
        .k("4-9").v(histoSep[3]).k("10-99").v(histoSep[4]).k("100+").v(histoSep[5]).end();
    j.k("referencia_dirigido").v(W.titulos[hub]).k("alcanzables_desde_referencia").v(alcBase);
    j.k("principales").arr();
    bool trivialOk = true;
    for (int i = 0; i < 15 && i < (int)ord.size(); ++i) {
        int v = ord[i];
        Grafo Usin(n);  // U sin v
        for (int a = 0; a < n; ++a)
            if (a != v)
                for (int b : U.ady[a])
                    if (b != v) Usin.addArista(a, b);
        auto comps = componentesConexas(Usin);
        // componentes que no son la mayor ni el propio v (aislado)
        std::sort(comps.begin(), comps.end(), [](auto& x, auto& y) { return x.size() > y.size(); });
        // separados = los de la componente original de v que no quedan en el trozo mayor
        std::vector<std::string> aislados;
        int nAislados = 0;
        for (size_t c = 1; c < comps.size(); ++c)
            for (int x : comps[c])
                if (x != v && compDe[x] == compDe[v]) {
                    ++nAislados;
                    if (aislados.size() < 6) aislados.push_back(W.titulos[x]);
                }
        // algoritmo trivial: al quitar v hay más componentes (sin contar la del propio v)
        trivialOk &= (int)comps.size() > compBase && nAislados == art.separados[v];
        j.obj().k("articulo").v(W.titulos[v]).k("separados").v(art.separados[v]).k("grado").v(U.ady[v].size())
            .k("ejemplos_separados").lista(aislados)
            .k("dirigido_dejan_de_ser_alcanzables").v(alcBase - alcanzablesSin(v) - (v != hub ? 1 : 0)).end();
    }
    j.end();
    j.k("comprobacion_algoritmo_trivial").v(trivialOk);
    j.end();
    std::printf("[fase5] %zu puntos de articulación (%.1f%%); el mayor: %s separa %d artículos\n", art.puntos.size(),
                100.0 * art.puntos.size() / n, W.titulos[ord[0]].c_str(), art.separados[ord[0]]);

    // ------------- complemento: robustez frente a borrar varios artículos a la vez
    // Se borran los k artículos con más enlaces (entrada + salida) o k al azar, y se mide
    // la fracción de pares (entre los que quedan) que siguen conectados por un camino dirigido.
    {
        std::vector<int> grado(n, 0);
        for (int u = 0; u < n; ++u) {
            grado[u] += (int)G.ady[u].size();
            for (int v : G.ady[u]) ++grado[v];
        }
        std::vector<int> porGrado(n), azar(n);
        std::iota(porGrado.begin(), porGrado.end(), 0);
        std::stable_sort(porGrado.begin(), porGrado.end(), [&](int a, int b) { return grado[a] > grado[b]; });
        std::iota(azar.begin(), azar.end(), 0);
        Aleatorio rnd(SEMILLA + 5);
        rnd.barajar(azar);
        auto medirSin = [&](const std::vector<int>& orden, int k, double& fracAlc, double& distMedia) {
            std::vector<int> quedan;
            std::vector<char> fuera(n, 0);
            for (int i = 0; i < k; ++i) fuera[orden[i]] = 1;
            for (int v = 0; v < n; ++v)
                if (!fuera[v]) quedan.push_back(v);
            Grafo H = G.inducido(quedan);
            auto M = bfsTodosLosPares(H);
            long long alc = 0, suma = 0;
            for (int s = 0; s < H.n; ++s)
                for (int t = 0; t < H.n; ++t)
                    if (s != t && M[(size_t)s * H.n + t] != INF8) ++alc, suma += M[(size_t)s * H.n + t];
            fracAlc = (double)alc / ((double)H.n * (H.n - 1));
            distMedia = (double)suma / alc;
        };
        j.k("robustez").arr();
        for (int k : {0, 10, 50, 100, 200, 400}) {
            double fh, dh, fa, da;
            medirSin(porGrado, k, fh, dh);
            medirSin(azar, k, fa, da);
            j.obj().k("borrados").v(k).k("hubs_fraccion_alcanzable").v(fh).k("hubs_distancia_media").v(dh)
                .k("azar_fraccion_alcanzable").v(fa).k("azar_distancia_media").v(da).end();
            std::printf("[fase5] sin %3d: hubs -> %.3f alcanzable, d=%.3f | azar -> %.3f, d=%.3f\n", k, fh, dh, fa, da);
        }
        j.end();
    }

    // ---------------------------------------------------- (b) Kruskal entre temas
    const std::vector<uint8_t> D = bfsTodosLosPares(G);
    auto arbol = [&](const std::string& clave, const std::vector<std::string>& nombres, const std::vector<int>& grupo,
                     const std::vector<int>* temaDe, bool corregida) {
        const int k = (int)nombres.size();
        std::vector<double> w = distanciaGrupos(D, n, grupo, k, corregida);
        std::vector<int> tam(k, 0);
        for (int v = 0; v < n; ++v)
            if (grupo[v] >= 0) ++tam[grupo[v]];
        std::vector<AristaPeso> L;
        for (int a = 0; a < k; ++a)
            for (int b = a + 1; b < k; ++b)
                if (w[(size_t)a * k + b] < INF) L.push_back({w[(size_t)a * k + b], a, b});
        Cronometro tk;
        auto T = kruskal(k, L);
        double segK = tk.segundos();
        double costeK = 0;
        for (auto& e : T) costeK += e.w;
        auto parent = prim(k, w);
        double costeP = 0;
        for (int v = 0; v < k; ++v)
            if (parent[v] >= 0) costeP += w[(size_t)v * k + parent[v]];
        std::vector<int> gradoArbol(k, 0);
        for (auto& e : T) ++gradoArbol[e.u], ++gradoArbol[e.v];
        j.k(clave).obj();
        j.k("nodos").arr();
        for (int a = 0; a < k; ++a) {
            j.obj().k("nombre").v(nombres[a]).k("articulos").v(tam[a]).k("grado_en_arbol").v(gradoArbol[a]);
            if (temaDe) j.k("tema").v((*temaDe)[a]);
            j.end();
        }
        j.end();
        j.k("aristas_arbol").arr();
        for (auto& e : T) j.obj().k("a").v(e.u).k("b").v(e.v).k("peso").v(e.w).end();
        j.end();
        j.k("coste_kruskal").v(costeK).k("coste_prim").v(costeP).k("coinciden").v(std::fabs(costeK - costeP) < 1e-9);
        j.k("aristas_grafo_completo").v(L.size());
        j.k("peso_medio_grafo_completo").v(std::accumulate(L.begin(), L.end(), 0.0, [](double s, auto& e) { return s + e.w; }) / L.size());
        if (k <= 20) {  // matriz de pesos para los temas
            j.k("pesos").arr();
            for (int a = 0; a < k; ++a) {
                j.arr();
                for (int b = 0; b < k; ++b) a == b ? j.v(0.0) : j.v(w[(size_t)a * k + b]);
                j.end();
            }
            j.end();
        }
        j.end();
        std::printf("[fase5] Kruskal %s: %d nodos, coste %.4f (Prim %.4f), %.4f s\n", clave.c_str(), k, costeK, costeP, segK);
    };
    arbol("kruskal_temas", W.temas, W.tema, nullptr, false);
    arbol("kruskal_temas_corregido", W.temas, W.tema, nullptr, true);
    arbol("kruskal_subtemas", W.subtemas, W.subtema, &W.temaDeSubtema, false);
    arbol("kruskal_subtemas_corregido", W.subtemas, W.subtema, &W.temaDeSubtema, true);
    j.end();

    Json t(out + "/tiempos_fase5.json");
    t.obj().k("articulacion_s").v(segArt).end();
    return 0;
}
