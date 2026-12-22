#include "recorridos.hpp"

#include <algorithm>
#include <cstring>

// ---------------------------------------------------------------- BFS
ResultadoBFS bfs(const Grafo& G, int s) {
    ResultadoBFS r;
    r.dist.assign(G.n, -1);
    r.padre.assign(G.n, -1);
    std::vector<int> cola;  // cola FIFO: 'cabeza' es el primero en salir
    cola.reserve(G.n);
    cola.push_back(s);
    r.dist[s] = 0;  // visitado[s] = True
    r.padre[s] = s;
    for (size_t cabeza = 0; cabeza < cola.size(); ++cabeza) {  // mientras la cola no es vacía
        int v = cola[cabeza];                                    // saco el primero
        for (int u : G.ady[v]) {                                 // para cada nodo saliente de v
            if (r.dist[u] < 0) {                                 // si no visitado
                r.dist[u] = r.dist[v] + 1;
                r.padre[u] = v;
                cola.push_back(u);  // lo pongo en la cola
            }
        }
    }
    return r;
}

void bfsFila(const Grafo& G, int s, uint8_t* fila, std::vector<int>& cola) {
    std::memset(fila, INF8, G.n);
    cola.clear();
    cola.push_back(s);
    fila[s] = 0;
    for (size_t cabeza = 0; cabeza < cola.size(); ++cabeza) {
        int v = cola[cabeza];
        uint8_t dv = fila[v];
        for (int u : G.ady[v]) {
            if (fila[u] == INF8) {
                fila[u] = (uint8_t)(dv + 1);
                cola.push_back(u);
            }
        }
    }
}

std::vector<uint8_t> bfsTodosLosPares(const Grafo& G) {
    std::vector<uint8_t> D((size_t)G.n * G.n);
    std::vector<int> cola;
    cola.reserve(G.n);
    for (int s = 0; s < G.n; ++s) bfsFila(G, s, &D[(size_t)s * G.n], cola);
    return D;
}

std::vector<int> caminoDesdePadres(const std::vector<int>& padre, int s, int t) {
    std::vector<int> camino;
    if (padre[t] < 0) return camino;
    // apuntes (Dijkstra: recuperar el camino): v <- t; mientras v != P[v]: v <- P[v]
    int v = t;
    camino.push_back(v);
    while (v != s && padre[v] != v) {
        v = padre[v];
        camino.push_back(v);
    }
    std::reverse(camino.begin(), camino.end());
    return camino;
}

// ---------------------------------------------------------------- DFS
static void dfs(const Grafo& G, int v, std::vector<char>& visitado, std::vector<int>& orden) {
    visitado[v] = 1;
    orden.push_back(v);
    for (int u : G.ady[v])  // para cada vecino de v
        if (!visitado[u]) dfs(G, u, visitado, orden);
}

std::vector<int> dfsGrafo(const Grafo& G) {
    std::vector<char> visitado(G.n, 0);
    std::vector<int> orden;
    for (int i = 0; i < G.n; ++i)
        if (!visitado[i]) dfs(G, i, visitado, orden);
    return orden;
}

// --------------------------------------------- componentes conexas (BFS_comp)
static void bfsCompAux(const Grafo& G, int s, std::vector<char>& visitado, std::vector<int>& componente) {
    std::vector<int> cola{s};
    visitado[s] = 1;
    for (size_t cabeza = 0; cabeza < cola.size(); ++cabeza) {
        int v = cola[cabeza];
        componente.push_back(v);  // lo meto a la componente conexa
        for (int u : G.ady[v])
            if (!visitado[u]) {
                visitado[u] = 1;
                cola.push_back(u);
            }
    }
}

std::vector<std::vector<int>> componentesConexas(const Grafo& G) {
    std::vector<char> visitado(G.n, 0);
    std::vector<std::vector<int>> componentes;
    for (int i = 0; i < G.n; ++i)
        if (!visitado[i]) {
            std::vector<int> componente;
            bfsCompAux(G, i, visitado, componente);
            componentes.push_back(std::move(componente));
        }
    return componentes;
}

// --------------------------------------- componentes fuertemente conexas
// Paso 1: DFS numerando cada nodo al terminar su llamada recursiva.
static void dfsNumerar(const Grafo& G, int v, std::vector<char>& visitado, std::vector<int>& porFin) {
    visitado[v] = 1;
    for (int u : G.ady[v])
        if (!visitado[u]) dfsNumerar(G, u, visitado, porFin);
    porFin.push_back(v);  // número de v = posición en porFin
}

// Paso 3: DFS sobre el grafo invertido; todo lo alcanzado es la misma componente.
static void dfsAsignar(const Grafo& Gt, int v, int c, std::vector<int>& comp) {
    comp[v] = c;
    for (int u : Gt.ady[v])
        if (comp[u] < 0) dfsAsignar(Gt, u, c, comp);
}

int componentesFuertementeConexas(const Grafo& G, std::vector<int>& comp) {
    std::vector<char> visitado(G.n, 0);
    std::vector<int> porFin;
    porFin.reserve(G.n);
    for (int v = 0; v < G.n; ++v)
        if (!visitado[v]) dfsNumerar(G, v, visitado, porFin);
    Grafo Gt = G.traspuesto();  // paso 2
    comp.assign(G.n, -1);
    int c = 0;
    for (int i = G.n - 1; i >= 0; --i) {  // de mayor a menor numeración
        int v = porFin[i];
        if (comp[v] < 0) dfsAsignar(Gt, v, c++, comp);
    }
    return c;
}

// ------------------------------------------------------- ciclos dirigidos
static bool ciclosDirigidoAux(const Grafo& G, int v, std::vector<char>& estado) {
    estado[v] = 1;  // en proceso
    for (int u : G.ady[v]) {
        if (estado[u] == 0) {
            if (ciclosDirigidoAux(G, u, estado)) return true;
        } else if (estado[u] == 1) {
            return true;  // arco de retroceso -> ciclo
        }
    }
    estado[v] = 2;  // completamente procesado
    return false;
}

bool tieneCicloDirigido(const Grafo& G) {
    std::vector<char> estado(G.n, 0);
    for (int v = 0; v < G.n; ++v)
        if (estado[v] == 0 && ciclosDirigidoAux(G, v, estado)) return true;
    return false;
}

Grafo grafoReducido(const Grafo& G, const std::vector<int>& comp, int numComp) {
    Grafo R(numComp);
    for (int u = 0; u < G.n; ++u)
        for (int v : G.ady[u])
            if (comp[u] != comp[v]) R.addArista(comp[u], comp[v]);
    for (auto& l : R.ady) {
        std::sort(l.begin(), l.end());
        l.erase(std::unique(l.begin(), l.end()), l.end());
    }
    return R;
}

// ------------------------------------------------------ orden topológico
static void dfsTopo(const Grafo& G, int v, std::vector<char>& visitado, std::vector<int>& salida) {
    visitado[v] = 1;
    for (int u : G.ady[v])
        if (!visitado[u]) dfsTopo(G, u, visitado, salida);
    salida.push_back(v);  // al acabar la recursión (se invierte al final)
}

std::vector<int> ordenTopologico(const Grafo& G) {
    std::vector<char> visitado(G.n, 0);
    std::vector<int> salida;
    for (int i = 0; i < G.n; ++i)
        if (!visitado[i]) dfsTopo(G, i, visitado, salida);
    std::reverse(salida.begin(), salida.end());
    return salida;
}
