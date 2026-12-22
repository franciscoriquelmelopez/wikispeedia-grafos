// arbol_expansion.hpp — Árbol de expansión mínimo: Kruskal (con Union-Find) y Prim.
#pragma once
#include <vector>

struct AristaPeso {
    double w;
    int u, v;
};

// Union-Find (apuntes: "se utiliza la estructura Union-Find").
// Con compresión de caminos y unión por rango.
struct UnionFind {
    std::vector<int> padre, rango;
    explicit UnionFind(int n);
    int find(int x);
    bool unir(int a, int b);  // false si ya estaban en el mismo conjunto
};

// Kruskal: ordenar aristas por w y añadir la más barata que no forme ciclo.
// Empates en w se rompen por (u, v) para que el resultado sea determinista.
std::vector<AristaPeso> kruskal(int n, std::vector<AristaPeso> L);

// Prim con matriz de adyacencia M (n*n, INF = sin arista), O(|V|^2), con
// arrays key[], parent[], inMST[] como en los apuntes. Devuelve parent[].
std::vector<int> prim(int n, const std::vector<double>& M);
