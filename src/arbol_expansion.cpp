#include "arbol_expansion.hpp"

#include <algorithm>
#include <limits>
#include <numeric>

UnionFind::UnionFind(int n) : padre(n), rango(n, 0) { std::iota(padre.begin(), padre.end(), 0); }

int UnionFind::find(int x) {
    while (padre[x] != x) {
        padre[x] = padre[padre[x]];  // compresión de caminos (por mitades)
        x = padre[x];
    }
    return x;
}

bool UnionFind::unir(int a, int b) {
    a = find(a);
    b = find(b);
    if (a == b) return false;
    if (rango[a] < rango[b]) std::swap(a, b);
    padre[b] = a;
    if (rango[a] == rango[b]) ++rango[a];
    return true;
}

std::vector<AristaPeso> kruskal(int n, std::vector<AristaPeso> L) {
    // Ordenar las aristas en función de w
    std::sort(L.begin(), L.end(), [](const AristaPeso& a, const AristaPeso& b) {
        if (a.w != b.w) return a.w < b.w;
        if (a.u != b.u) return a.u < b.u;
        return a.v < b.v;
    });
    UnionFind R(n);
    std::vector<AristaPeso> T;
    for (const auto& e : L) {
        if (R.find(e.u) == R.find(e.v)) continue;  // formaría un ciclo: la descarto
        T.push_back(e);                             // añadir (u, v) a T
        R.unir(e.u, e.v);
        if ((int)T.size() == n - 1) break;
    }
    return T;
}

std::vector<int> prim(int n, const std::vector<double>& M) {
    const double inf = std::numeric_limits<double>::infinity();
    std::vector<double> key(n, inf);
    std::vector<int> parent(n, -1);
    std::vector<char> inMST(n, 0);
    if (n == 0) return parent;
    key[0] = 0;
    for (int it = 0; it < n; ++it) {
        int u = -1;  // vértice con menor key entre los que no están en el árbol
        for (int x = 0; x < n; ++x)
            if (!inMST[x] && (u < 0 || key[x] < key[u])) u = x;
        if (key[u] == inf) break;  // grafo no conexo
        inMST[u] = 1;
        for (int v = 0; v < n; ++v) {
            double w = M[(size_t)u * n + v];
            if (w < inf && !inMST[v] && w < key[v]) {
                key[v] = w;
                parent[v] = u;
            }
        }
    }
    return parent;
}
