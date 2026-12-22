// caminos.hpp — Caminos mínimos: Dijkstra y Floyd (y Warshall), como en los apuntes.
#pragma once
#include <limits>
#include <vector>

#include "grafo.hpp"

constexpr double INF = std::numeric_limits<double>::infinity();

struct ResultadoDijkstra {
    std::vector<double> D;  // distancias
    std::vector<int> P;     // padres (P[s] = s, -1 si no alcanzable)
};

// Dijkstra de los apuntes con listas de adyacencia: en cada una de las n
// iteraciones busca linealmente el nodo no visitado con menor D. O(|V|^2 + |E|).
ResultadoDijkstra dijkstra(const GrafoPonderado& G, int s);

// Optimización mencionada en los apuntes ("se puede optimizar usando
// estructuras adecuadas"): montículo binario. O((|V|+|E|) log |V|).
ResultadoDijkstra dijkstraMonticulo(const GrafoPonderado& G, int s);

// Recuperar el camino s->t con el array de padres.
std::vector<int> caminoDijkstra(const ResultadoDijkstra& r, int s, int t);

// Floyd con reconstrucción de caminos (apuntes, Algorithm 2).
// D y P son matrices n*n en orden fila. P[i][j] = k intermedio, o -1 si no hay
// intermedio (en los apuntes se usa 0 porque los nodos van de 1 a n).
struct ResultadoFloyd {
    int n = 0;
    std::vector<double> D;
    std::vector<int> P;
    double d(int i, int j) const { return D[(size_t)i * n + j]; }
};
ResultadoFloyd floyd(const GrafoPonderado& G);

// Procedimiento camino(i, j) de los apuntes (Algorithm 3); devuelve i..j completo.
std::vector<int> caminoFloyd(const ResultadoFloyd& f, int i, int j);

// Warshall: cierre transitivo (apuntes, Algorithm 4).
std::vector<char> warshall(const Grafo& G);

// Pesos unidad: Dijkstra/Floyd sobre él dan las mismas distancias que BFS.
GrafoPonderado pesosUnidad(const Grafo& G);
// Peso "dificultad de elegir": w(u,v) = log2(1 + grado de salida de u) > 0.
// Elegir el enlace correcto entre muchos cuesta más que entre pocos.
GrafoPonderado pesosDificultad(const Grafo& G);
