// Prueba sobre el dataset real: nuestras |V| BFS deben coincidir EXACTAMENTE con
// la matriz de distancias que publica SNAP (calculada por ellos con Floyd-Warshall).
#include <cstdio>

#include "../src/recorridos.hpp"
#include "../src/util.hpp"
#include "../src/wikispeedia.hpp"

int main(int argc, char** argv) {
    std::string dir = argumento(argc, argv, "--datos", "data/wikispeedia_paths-and-graph");
    Wikispeedia W = cargarWikispeedia(dir, true, true);
    int fallos = 0;
    const size_t n = W.G.n;
    if (n != 4604) { std::fprintf(stderr, "FALLO: %zu artículos (esperados 4604)\n", n); ++fallos; }
    if (W.G.numAristas() != 119882) {
        std::fprintf(stderr, "FALLO: %lld enlaces (esperados 119882)\n", W.G.numAristas());
        ++fallos;
    }
    if (W.distanciasSnap.size() != n * n) {
        std::fprintf(stderr, "FALLO: matriz SNAP de tamaño %zu\n", W.distanciasSnap.size());
        return 1;
    }
    auto D = bfsTodosLosPares(W.G);
    size_t distintos = 0;
    for (size_t i = 0; i < n * n; ++i) distintos += D[i] != W.distanciasSnap[i];
    if (distintos) { std::fprintf(stderr, "FALLO: %zu distancias distintas de SNAP\n", distintos); ++fallos; }
    // Las partidas terminadas deben ir de origen a destino por enlaces existentes (o volver atrás).
    // (Informativo: el juego usaba una versión de Wikipedia con algún enlace que no está en links.tsv.)
    size_t pasos = 0, sinEnlace = 0;
    for (auto& p : W.terminadas)
        for (size_t i = 0; i + 1 < p.visitados.size(); ++i) {
            int a = p.visitados[i], b = p.visitados[i + 1];
            if (a == b) continue;
            ++pasos;
            if (!W.G.existeArista(a, b) && !W.G.existeArista(b, a)) ++sinEnlace;
        }
    if (W.terminadas.empty()) { std::fprintf(stderr, "FALLO: sin partidas\n"); ++fallos; }
    std::printf("test_dataset: %zu artículos, %lld enlaces, %zu pares comparados con SNAP, %zu distintos, "
                "%zu partidas terminadas, %zu no terminadas, %d descartadas, %zu/%zu pasos sin enlace\n",
                n, W.G.numAristas(), n * n, distintos, W.terminadas.size(), W.noTerminadas.size(),
                W.partidasDescartadas, sinEnlace, pasos);
    return fallos ? 1 : 0;
}
