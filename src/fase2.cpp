// FASE 2 — Dijkstra y Floyd. (a) Comparación de tiempos de los algoritmos de caminos
// mínimos entre todos los pares en subgrafos de varios tamaños, comprobando que dan las
// mismas distancias. (b) "Camino más fácil": Dijkstra con pesos de dificultad.
// Salida: resultados/fase2.json (sin tiempos) y resultados/tiempos_fase2.json
#include <algorithm>
#include <cmath>
#include <cstdio>

#include "caminos.hpp"
#include "recorridos.hpp"
#include "util.hpp"
#include "wikispeedia.hpp"

// Primeros 'k' nodos descubiertos por una BFS (sobre la versión no dirigida) desde 'origen':
// da subgrafos conexos y "realistas" de cualquier tamaño.
static std::vector<int> bolaBfs(const Grafo& noDir, int origen, int k) {
    auto r = bfs(noDir, origen);
    std::vector<int> orden;
    for (int v = 0; v < noDir.n; ++v)
        if (r.dist[v] >= 0) orden.push_back(v);
    std::stable_sort(orden.begin(), orden.end(), [&](int a, int b) { return r.dist[a] < r.dist[b]; });
    if ((int)orden.size() > k) orden.resize(k);
    std::sort(orden.begin(), orden.end());
    return orden;
}

int main(int argc, char** argv) {
    const std::string dir = argumento(argc, argv, "--datos", "data/wikispeedia_paths-and-graph");
    const std::string out = argumento(argc, argv, "--salida", "resultados");
    Wikispeedia W = cargarWikispeedia(dir, false, false);
    const Grafo& G = W.G;
    const int n = G.n;
    Aleatorio rnd(SEMILLA);

    std::vector<int> comp;
    componentesFuertementeConexas(G, comp);
    std::vector<int> tam(n, 0);
    for (int v = 0; v < n; ++v) ++tam[comp[v]];
    int gigante = (int)(std::max_element(tam.begin(), tam.end()) - tam.begin());
    std::vector<int> enGigante;
    for (int v = 0; v < n; ++v)
        if (comp[v] == gigante) enGigante.push_back(v);

    // ------------------------------------------------ (a) tiempos por tamaño
    const Grafo noDir = G.noDirigido();
    const int origen = enGigante[rnd.entero((int)enGigante.size())];
    const std::vector<int> tamanos = {125, 250, 500, 1000, 2000, n};
    const int maxCubico = 2000;  // Floyd y Dijkstra O(V^2) por origen: O(V^3) en total
    struct Fila {
        int nodos;
        long long aristas;
        double tBfs, tDijHeap, tDijV2, tFloyd;
        bool coincide;
        double distMedia;
    };
    std::vector<Fila> filas;
    for (int k : tamanos) {
        Grafo S = k >= n ? G : G.inducido(bolaBfs(noDir, origen, k));
        GrafoPonderado P = pesosUnidad(S);
        Fila f{S.n, S.numAristas(), 0, 0, -1, -1, true, 0};

        Cronometro c1;
        std::vector<uint8_t> D = bfsTodosLosPares(S);
        f.tBfs = c1.segundos();

        Cronometro c2;
        bool ok = true;
        for (int s = 0; s < S.n; ++s) {
            auto r = dijkstraMonticulo(P, s);
            for (int t = 0; t < S.n; ++t) {
                uint8_t b = D[(size_t)s * S.n + t];
                ok &= (b == INF8) ? r.D[t] == INF : r.D[t] == b;
            }
        }
        f.tDijHeap = c2.segundos();

        if (S.n <= maxCubico) {
            Cronometro c3;
            for (int s = 0; s < S.n; ++s) {
                auto r = dijkstra(P, s);
                for (int t = 0; t < S.n; ++t) {
                    uint8_t b = D[(size_t)s * S.n + t];
                    ok &= (b == INF8) ? r.D[t] == INF : r.D[t] == b;
                }
            }
            f.tDijV2 = c3.segundos();
            Cronometro c4;
            ResultadoFloyd fl = floyd(P);
            f.tFloyd = c4.segundos();
            for (int s = 0; s < S.n; ++s)
                for (int t = 0; t < S.n; ++t) {
                    uint8_t b = D[(size_t)s * S.n + t];
                    ok &= (b == INF8) ? fl.d(s, t) == INF : fl.d(s, t) == b;
                }
        }
        long long suma = 0, pares = 0;
        for (size_t i = 0; i < D.size(); ++i)
            if (D[i] != INF8 && D[i] > 0) suma += D[i], ++pares;
        f.distMedia = pares ? (double)suma / pares : 0;
        f.coincide = ok;
        filas.push_back(f);
        std::printf("[fase2] n=%5d m=%6lld  BFS %.3fs  Dijkstra-heap %.3fs  Dijkstra-V2 %.3fs  Floyd %.3fs  %s\n",
                    f.nodos, f.aristas, f.tBfs, f.tDijHeap, f.tDijV2, f.tFloyd, ok ? "coinciden" : "DIFIEREN");
        if (!ok) return 1;
    }

    // ------------------------------------------- (b) camino corto vs camino fácil
    // Peso w(u,v) = log2(1 + grado_salida(u)): "bits" necesarios para escoger el enlace.
    GrafoPonderado dif = pesosDificultad(G);
    const int M = 2000;
    long long saltosCorto = 0, saltosFacil = 0, iguales = 0;
    double bitsCorto = 0, bitsFacil = 0;
    std::vector<int> histoExtra(10, 0);
    int ejS = -1, ejT = -1, ejExtra = -1;
    std::vector<int> ejCorto, ejFacil;
    struct Muestra { int s, t, hc, hf; double bc, bf; };
    std::vector<Muestra> muestras;  // se exportan para comprobar el Dijkstra de la web
    for (int i = 0; i < M; ++i) {
        int s = enGigante[rnd.entero((int)enGigante.size())];
        int t = enGigante[rnd.entero((int)enGigante.size())];
        if (s == t) { --i; continue; }
        auto rb = bfs(G, s);
        auto cCorto = caminoDesdePadres(rb.padre, s, t);
        auto rd = dijkstraMonticulo(dif, s);
        auto cFacil = caminoDijkstra(rd, s, t);
        int hc = (int)cCorto.size() - 1, hf = (int)cFacil.size() - 1;
        double bc = 0;
        for (size_t x = 0; x + 1 < cCorto.size(); ++x) bc += std::log2(1.0 + G.ady[cCorto[x]].size());
        saltosCorto += hc, saltosFacil += hf, bitsCorto += bc, bitsFacil += rd.D[t];
        iguales += cCorto == cFacil;
        muestras.push_back({s, t, hc, hf, bc, rd.D[t]});
        ++histoExtra[std::min(9, hf - hc)];
        if (hf - hc > ejExtra) ejExtra = hf - hc, ejS = s, ejT = t, ejCorto = cCorto, ejFacil = cFacil;
    }
    std::printf("[fase2] camino fácil: %.3f saltos vs %.3f del más corto; %.2f bits vs %.2f\n",
                (double)saltosFacil / M, (double)saltosCorto / M, bitsFacil / M, bitsCorto / M);

    {
        Json j(out + "/fase2.json");
        j.obj();
        j.k("subgrafo_origen").v(W.titulos[origen]);
        j.k("tamanos").arr();
        for (auto& f : filas)
            j.obj().k("nodos").v(f.nodos).k("aristas").v(f.aristas).k("distancias_coinciden").v(f.coincide)
                .k("distancia_media").v(f.distMedia).k("con_floyd").v(f.tFloyd >= 0).end();
        j.end();
        j.k("pares_muestra").v(M);
        j.k("saltos_medios_mas_corto").v((double)saltosCorto / M);
        j.k("saltos_medios_mas_facil").v((double)saltosFacil / M);
        j.k("bits_medios_mas_corto").v(bitsCorto / M);
        j.k("bits_medios_mas_facil").v(bitsFacil / M);
        j.k("fraccion_mismo_camino").v((double)iguales / M);
        j.k("histograma_saltos_extra_facil").lista(histoExtra);
        j.k("ejemplo").obj().k("origen").v(W.titulos[ejS]).k("destino").v(W.titulos[ejT]);
        j.k("mas_corto").arr();
        for (int v : ejCorto) j.v(W.titulos[v]);
        j.end().k("mas_facil").arr();
        for (int v : ejFacil) j.v(W.titulos[v]);
        j.end().end();
        j.end();
    }
    {
        // Camino corto y fácil de los pares de muestra, para las pruebas de la web.
        Json j(out + "/web/facil.json");
        j.obj().k("peso").v("log2(1 + grado de salida del origen de la arista)");
        j.k("pares").arr();  // [origen, destino, saltos corto, saltos fácil, bits corto, bits fácil]
        for (auto& m : muestras) j.arr().v(m.s).v(m.t).v(m.hc).v(m.hf).v(m.bc).v(m.bf).end();
        j.end().end();
    }
    {
        Json j(out + "/tiempos_fase2.json");
        j.obj().k("nota").v("Segundos para calcular las distancias entre TODOS los pares; -1 = no ejecutado (O(V^3) demasiado lento)");
        j.k("filas").arr();
        for (auto& f : filas)
            j.obj().k("nodos").v(f.nodos).k("aristas").v(f.aristas).k("bfs").v(f.tBfs).k("dijkstra_monticulo").v(f.tDijHeap)
                .k("dijkstra_v2").v(f.tDijV2).k("floyd").v(f.tFloyd).end();
        j.end().end();
    }
    return 0;
}
