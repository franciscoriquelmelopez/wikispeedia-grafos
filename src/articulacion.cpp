#include "articulacion.hpp"

#include <algorithm>

namespace {
struct Estado {
    const Grafo& G;
    std::vector<int> ndfs, bajo, tam;  // tam = tamaño del subárbol DFS
    std::vector<char> esPunto;
    std::vector<int> separados;
    int contador = 0;
};

void dfsArt(Estado& e, int v, int padre) {
    e.ndfs[v] = e.bajo[v] = ++e.contador;  // ndfs se calcula al empezar la llamada
    e.tam[v] = 1;
    int hijos = 0, mayorHijo = 0;
    for (int w : e.G.ady[v]) {
        if (e.ndfs[w] == 0) {  // arco del árbol: w es hijo de v
            ++hijos;
            dfsArt(e, w, v);
            e.tam[v] += e.tam[w];
            mayorHijo = std::max(mayorHijo, e.tam[w]);
            e.bajo[v] = std::min(e.bajo[v], e.bajo[w]);  // bajo[y_i] de los hijos
            // v (no raíz) es punto de articulación si algún hijo w cumple bajo[w] >= ndfs[v];
            // ese subárbol queda separado del resto al quitar v.
            if (padre != -1 && e.bajo[w] >= e.ndfs[v]) {
                e.esPunto[v] = 1;
                e.separados[v] += e.tam[w];
            }
        } else if (w != padre) {
            e.bajo[v] = std::min(e.bajo[v], e.ndfs[w]);  // arco de retroceso (v, z_i)
        }
    }
    // La raíz es punto de articulación si y sólo si tiene dos o más hijos.
    // Al quitarla, el hijo con el subárbol mayor se considera "el resto".
    if (padre == -1 && hijos >= 2) {
        e.esPunto[v] = 1;
        e.separados[v] = e.tam[v] - 1 - mayorHijo;
    }
}
}  // namespace

ResultadoArticulacion puntosArticulacion(const Grafo& G) {
    Estado e{G, std::vector<int>(G.n, 0), std::vector<int>(G.n, 0), std::vector<int>(G.n, 0),
             std::vector<char>(G.n, 0), std::vector<int>(G.n, 0)};
    for (int v = 0; v < G.n; ++v)
        if (e.ndfs[v] == 0) dfsArt(e, v, -1);
    ResultadoArticulacion r;
    for (int v = 0; v < G.n; ++v)
        if (e.esPunto[v]) r.puntos.push_back(v);
    r.separados = std::move(e.separados);
    r.ndfs = std::move(e.ndfs);
    r.bajo = std::move(e.bajo);
    return r;
}
