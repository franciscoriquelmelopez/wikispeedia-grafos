// FASE 1 — Lectura del grafo, BFS entre todos los pares y componentes fuertemente conexas.
// Salida: resultados/fase1.json, resultados/tiempos_fase1.json, resultados/web/grafo.json
#include <algorithm>
#include <cstdio>
#include <numeric>
#include <sys/stat.h>

#include "recorridos.hpp"
#include "util.hpp"
#include "wikispeedia.hpp"

int main(int argc, char** argv) {
    const std::string dir = argumento(argc, argv, "--datos", "data/wikispeedia_paths-and-graph");
    const std::string out = argumento(argc, argv, "--salida", "resultados");
    mkdir((out + "/web").c_str(), 0755);

    Cronometro tCarga;
    Wikispeedia W = cargarWikispeedia(dir, true, false);
    double segCarga = tCarga.segundos();
    const Grafo& G = W.G;
    const int n = G.n;
    const long long m = G.numAristas();
    std::printf("[fase1] %d artículos, %lld enlaces, %zu partidas terminadas, %zu no terminadas\n", n, m,
                W.terminadas.size(), W.noTerminadas.size());

    // ---------------- grados
    Grafo Gt = G.traspuesto();
    std::vector<int> gSal(n), gEnt(n);
    for (int v = 0; v < n; ++v) gSal[v] = (int)G.ady[v].size(), gEnt[v] = (int)Gt.ady[v].size();
    int sinSalida = (int)std::count(gSal.begin(), gSal.end(), 0);
    int sinEntrada = (int)std::count(gEnt.begin(), gEnt.end(), 0);
    auto topPor = [&](const std::vector<int>& clave, int k) {
        std::vector<int> ids(n);
        std::iota(ids.begin(), ids.end(), 0);
        std::stable_sort(ids.begin(), ids.end(), [&](int a, int b) { return clave[a] > clave[b]; });
        ids.resize(k);
        return ids;
    };

    // ---------------- BFS desde todos los nodos
    Cronometro tBfs;
    std::vector<uint8_t> D = bfsTodosLosPares(G);
    double segBfs = tBfs.segundos();
    std::vector<long long> histo(10, 0);
    long long alcanzables = 0, sumaDist = 0, inalcanzables = 0;
    int diametro = 0, diamS = -1, diamT = -1;
    std::vector<double> harmSal(n, 0), harmEnt(n, 0);
    std::vector<long long> sumaSal(n, 0), alcSal(n, 0), sumaEnt(n, 0), alcEnt(n, 0);
    for (int s = 0; s < n; ++s)
        for (int t = 0; t < n; ++t) {
            if (s == t) continue;
            uint8_t d = D[(size_t)s * n + t];
            if (d == INF8) {
                ++inalcanzables;
                continue;
            }
            ++histo[d];
            ++alcanzables;
            sumaDist += d;
            harmSal[s] += 1.0 / d;
            harmEnt[t] += 1.0 / d;
            sumaSal[s] += d, ++alcSal[s];
            sumaEnt[t] += d, ++alcEnt[t];
            if (d > diametro) diametro = d, diamS = s, diamT = t;
        }
    for (int v = 0; v < n; ++v) harmSal[v] /= (n - 1), harmEnt[v] /= (n - 1);
    std::vector<int> caminoDiam = caminoDesdePadres(bfs(G, diamS).padre, diamS, diamT);

    // ---------------- componentes fuertemente conexas (2 DFS, apuntes) y débiles (BFS_comp)
    Cronometro tScc;
    std::vector<int> comp;
    int numScc = componentesFuertementeConexas(G, comp);
    double segScc = tScc.segundos();
    std::vector<int> tamScc(numScc, 0);
    for (int v = 0; v < n; ++v) ++tamScc[comp[v]];
    int mayor = (int)(std::max_element(tamScc.begin(), tamScc.end()) - tamScc.begin());
    std::vector<int> tamOrden = tamScc;
    std::sort(tamOrden.rbegin(), tamOrden.rend());
    Grafo R = grafoReducido(G, comp, numScc);
    bool reducidoEsDag = !tieneCicloDirigido(R);
    auto debiles = componentesConexas(G.noDirigido());
    // nodos fuera de la SCC gigante: ¿desde ella se llega a ellos? ¿llegan ellos a ella?
    int rep = -1;
    for (int v = 0; v < n && rep < 0; ++v)
        if (comp[v] == mayor) rep = v;
    int soloSalen = 0, soloEntran = 0, otros = 0;  // IN, OUT y resto (estructura "pajarita")
    for (int v = 0; v < n; ++v) {
        if (comp[v] == mayor) continue;
        bool llegaA = D[(size_t)v * n + rep] != INF8, alcanzado = D[(size_t)rep * n + v] != INF8;
        if (llegaA) ++soloSalen;
        else if (alcanzado) ++soloEntran;
        else ++otros;
    }
    // distancias dentro de la SCC gigante
    long long sumaG = 0, paresG = 0;
    for (int s = 0; s < n; ++s)
        if (comp[s] == mayor)
            for (int t = 0; t < n; ++t)
                if (t != s && comp[t] == mayor) sumaG += D[(size_t)s * n + t], ++paresG;

    std::printf("[fase1] BFS x %d en %.2f s; diámetro %d; distancia media %.3f; %d SCC (mayor: %d)\n", n,
                segBfs, diametro, (double)sumaDist / alcanzables, numScc, tamScc[mayor]);

    // ---------------- salida
    {
        Json j(out + "/fase1.json");
        j.obj();
        j.k("articulos").v(n).k("enlaces").v(m);
        j.k("partidas_terminadas").v(W.terminadas.size()).k("partidas_no_terminadas").v(W.noTerminadas.size());
        j.k("partidas_descartadas").v(W.partidasDescartadas);
        j.k("grado_medio").v((double)m / n);
        j.k("grado_salida_max").v(*std::max_element(gSal.begin(), gSal.end()));
        j.k("grado_entrada_max").v(*std::max_element(gEnt.begin(), gEnt.end()));
        j.k("sin_enlaces_salida").v(sinSalida).k("sin_enlaces_entrada").v(sinEntrada);
        j.k("top_grado_entrada").arr();
        for (int v : topPor(gEnt, 15)) j.obj().k("articulo").v(W.titulos[v]).k("grado").v(gEnt[v]).end();
        j.end();
        j.k("top_grado_salida").arr();
        for (int v : topPor(gSal, 15)) j.obj().k("articulo").v(W.titulos[v]).k("grado").v(gSal[v]).end();
        j.end();
        // histogramas de grados (cuántos artículos tienen grado g)
        int gmax = std::max(*std::max_element(gSal.begin(), gSal.end()), *std::max_element(gEnt.begin(), gEnt.end()));
        std::vector<int> hs(gmax + 1, 0), he(gmax + 1, 0);
        for (int v = 0; v < n; ++v) ++hs[gSal[v]], ++he[gEnt[v]];
        j.k("histograma_grado_salida").lista(hs);
        j.k("histograma_grado_entrada").lista(he);
        j.k("pares_alcanzables").v(alcanzables).k("pares_inalcanzables").v(inalcanzables);
        j.k("fraccion_alcanzable").v((double)alcanzables / ((double)n * (n - 1)));
        j.k("distancia_media").v((double)sumaDist / alcanzables);
        j.k("distancia_media_scc_gigante").v((double)sumaG / paresG);
        j.k("diametro").v(diametro);
        j.k("camino_diametro").arr();
        for (int v : caminoDiam) j.v(W.titulos[v]);
        j.end();
        j.k("histograma_distancias").lista(histo);
        j.k("scc_numero").v(numScc).k("scc_gigante").v(tamScc[mayor]);
        j.k("scc_tamanos_mayores").lista(std::vector<int>(tamOrden.begin(), tamOrden.begin() + std::min(10, numScc)));
        j.k("scc_de_tamano_1").v((int)std::count(tamScc.begin(), tamScc.end(), 1));
        j.k("pajarita_llegan_a_gigante").v(soloSalen).k("pajarita_alcanzados_desde_gigante").v(soloEntran);
        j.k("pajarita_resto").v(otros);
        j.k("grafo_reducido_nodos").v(R.n).k("grafo_reducido_aristas").v(R.numAristas());
        j.k("grafo_reducido_es_dag").v(reducidoEsDag);
        j.k("componentes_debiles").v(debiles.size());
        std::vector<int> tamDeb;
        for (auto& c : debiles) tamDeb.push_back((int)c.size());
        std::sort(tamDeb.rbegin(), tamDeb.rend());
        j.k("componentes_debiles_mayores").lista(std::vector<int>(tamDeb.begin(), tamDeb.begin() + std::min<size_t>(5, tamDeb.size())));
        j.k("top_centralidad_armonica_entrada").arr();
        std::vector<int> ids(n);
        std::iota(ids.begin(), ids.end(), 0);
        std::stable_sort(ids.begin(), ids.end(), [&](int a, int b) { return harmEnt[a] > harmEnt[b]; });
        for (int i = 0; i < 15; ++i) j.obj().k("articulo").v(W.titulos[ids[i]]).k("valor").v(harmEnt[ids[i]]).end();
        j.end();
        j.end();
    }
    {
        Json j(out + "/tiempos_fase1.json");
        j.obj().k("carga_s").v(segCarga).k("bfs_todos_los_pares_s").v(segBfs).k("scc_s").v(segScc).end();
    }
    // Grafo para la web (la web hace BFS interactivas sobre él).
    {
        Json j(out + "/web/grafo.json");
        j.obj();
        j.k("temas").lista(W.temas);
        j.k("titulos").lista(W.titulos);
        j.k("tema").lista(W.tema);
        j.k("scc").arr();
        for (int v = 0; v < n; ++v) j.v(comp[v] == mayor ? 1 : 0);
        j.end();
        j.k("harm_entrada").lista(harmEnt);
        j.k("harm_salida").lista(harmSal);
        j.k("ady").arr();
        for (int v = 0; v < n; ++v) j.lista(G.ady[v]);
        j.end();
        j.end();
    }
    return 0;
}
