// grafo.hpp — Grafo dirigido con LISTAS DE ADYACENCIA (apuntes, "Listas de adyacencia").
// A[i] contiene la lista de nodos a los que sale una arista desde i.
#pragma once
#include <cstdint>
#include <string>
#include <vector>

struct Grafo {
    int n = 0;
    std::vector<std::vector<int>> ady;  // ady[u] = nodos salientes de u (N+(u))

    Grafo() = default;
    explicit Grafo(int n_) : n(n_), ady(n_) {}

    void addArista(int u, int v) { ady[u].push_back(v); }
    bool existeArista(int u, int v) const;
    long long numAristas() const;

    // Grafo con las aristas invertidas (para nodos entrantes N-(u) y para SCC).
    Grafo traspuesto() const;
    // Versión no dirigida: (u,v) y (v,u), sin duplicados ni lazos.
    Grafo noDirigido() const;
    // Subgrafo inducido por 'nodos'; devuelve el nuevo grafo con ids 0..k-1.
    Grafo inducido(const std::vector<int>& nodos) const;
};

// Grafo etiquetado (pares (nodo, peso)), para Dijkstra.
struct GrafoPonderado {
    int n = 0;
    std::vector<std::vector<std::pair<int, double>>> ady;
    explicit GrafoPonderado(int n_ = 0) : n(n_), ady(n_) {}
    void addArista(int u, int v, double w) { ady[u].push_back({v, w}); }
};
