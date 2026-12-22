// recorridos.hpp — Recorridos (BFS, DFS) y componentes, tal como en los apuntes.
#pragma once
#include <cstdint>
#include <vector>

#include "grafo.hpp"

constexpr uint8_t INF8 = 255;  // "no alcanzable" en matrices de distancias de 1 byte

// BFS desde s (apuntes: "Recorrido en anchura", con cola FIFO).
// dist[v] = número de aristas del camino mínimo (-1 si no alcanzable).
// padre[v] = nodo desde el que se descubrió v (árbol de expansión en anchura).
struct ResultadoBFS {
    std::vector<int> dist;
    std::vector<int> padre;
};
ResultadoBFS bfs(const Grafo& G, int s);

// Igual que bfs() pero escribe directamente en una fila de bytes (INF8 = no alcanzable).
// Reutiliza la cola para no reservar memoria en cada llamada.
void bfsFila(const Grafo& G, int s, uint8_t* fila, std::vector<int>& cola);

// Distancias entre todos los pares con |V| BFS: matriz n*n de bytes, fila = origen.
std::vector<uint8_t> bfsTodosLosPares(const Grafo& G);

// Camino s -> t a partir del array de padres (vacío si no hay camino).
std::vector<int> caminoDesdePadres(const std::vector<int>& padre, int s, int t);

// DFS recursiva (apuntes: DFS / DFS_graph). Devuelve el orden de visita.
std::vector<int> dfsGrafo(const Grafo& G);

// Componentes conexas con BFS (apuntes: BFS_comp). Para un grafo dirigido,
// pasando G.noDirigido() se obtienen las componentes débilmente conexas.
std::vector<std::vector<int>> componentesConexas(const Grafo& G);

// Componentes fuertemente conexas con el algoritmo de los apuntes
// ("Algoritmo de Tarjan: idea principal"): 1) DFS sobre G numerando por orden
// de finalización; 2) construir G invertido; 3) DFS sobre el invertido en orden
// decreciente de numeración: cada árbol es una componente fuertemente conexa.
// (Este procedimiento de dos DFS se conoce también como algoritmo de Kosaraju.)
// comp[v] = índice de la componente de v. Devuelve el número de componentes.
int componentesFuertementeConexas(const Grafo& G, std::vector<int>& comp);

// Detección de ciclos en grafo dirigido (apuntes: estados 0/1/2).
bool tieneCicloDirigido(const Grafo& G);

// Grafo reducido: un nodo por componente, arista Ci->Cj si había alguna arista.
Grafo grafoReducido(const Grafo& G, const std::vector<int>& comp, int numComp);

// Orden topológico por DFS (apuntes: "DFS-based Topological Sort").
std::vector<int> ordenTopologico(const Grafo& G);
