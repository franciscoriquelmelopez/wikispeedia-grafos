#include "grafo.hpp"

#include <algorithm>

bool Grafo::existeArista(int u, int v) const {
    for (int w : ady[u])
        if (w == v) return true;
    return false;
}

long long Grafo::numAristas() const {
    long long m = 0;
    for (const auto& l : ady) m += (long long)l.size();
    return m;
}

Grafo Grafo::traspuesto() const {
    Grafo t(n);
    for (int u = 0; u < n; ++u)
        for (int v : ady[u]) t.addArista(v, u);
    return t;
}

Grafo Grafo::noDirigido() const {
    Grafo g(n);
    for (int u = 0; u < n; ++u)
        for (int v : ady[u])
            if (u != v) {
                g.addArista(u, v);
                g.addArista(v, u);
            }
    for (auto& l : g.ady) {
        std::sort(l.begin(), l.end());
        l.erase(std::unique(l.begin(), l.end()), l.end());
    }
    return g;
}

Grafo Grafo::inducido(const std::vector<int>& nodos) const {
    std::vector<int> nuevo(n, -1);
    for (int i = 0; i < (int)nodos.size(); ++i) nuevo[nodos[i]] = i;
    Grafo g((int)nodos.size());
    for (int i = 0; i < (int)nodos.size(); ++i)
        for (int v : ady[nodos[i]])
            if (nuevo[v] >= 0) g.addArista(i, nuevo[v]);
    return g;
}
