#include "caminos.hpp"

#include <algorithm>
#include <cmath>
#include <functional>
#include <queue>

// --------------------------------------------------------------- Dijkstra
ResultadoDijkstra dijkstra(const GrafoPonderado& G, int s) {
    const int n = G.n;
    ResultadoDijkstra r;
    r.D.assign(n, INF);  // D todo a infinito menos D[s] = 0
    r.P.assign(n, -1);   // P todo a -1 menos P[s] = s
    std::vector<char> T(n, 0);  // T[v]: ya escogido
    r.D[s] = 0;
    r.P[s] = s;
    for (int i = 0; i < n; ++i) {
        // v <- nodo con T[v] falso y mínimo D[v]
        int v = -1;
        double mejor = INF;
        for (int x = 0; x < n; ++x)
            if (!T[x] && r.D[x] < mejor) {
                mejor = r.D[x];
                v = x;
            }
        if (v < 0) break;  // el resto no es alcanzable
        T[v] = 1;
        for (auto [w, c] : G.ady[v])  // para cada w adyacente a v
            if (!T[w] && r.D[v] + c < r.D[w]) {
                r.D[w] = r.D[v] + c;
                r.P[w] = v;
            }
    }
    return r;
}

ResultadoDijkstra dijkstraMonticulo(const GrafoPonderado& G, int s) {
    const int n = G.n;
    ResultadoDijkstra r;
    r.D.assign(n, INF);
    r.P.assign(n, -1);
    std::vector<char> T(n, 0);
    r.D[s] = 0;
    r.P[s] = s;
    using Par = std::pair<double, int>;
    std::priority_queue<Par, std::vector<Par>, std::greater<Par>> pq;
    pq.push({0.0, s});
    while (!pq.empty()) {
        auto [dv, v] = pq.top();
        pq.pop();
        if (T[v]) continue;  // entrada obsoleta
        T[v] = 1;
        for (auto [w, c] : G.ady[v])
            if (!T[w] && dv + c < r.D[w]) {
                r.D[w] = dv + c;
                r.P[w] = v;
                pq.push({r.D[w], w});
            }
    }
    return r;
}

std::vector<int> caminoDijkstra(const ResultadoDijkstra& r, int s, int t) {
    std::vector<int> camino;
    if (r.P[t] < 0) return camino;
    int v = t;
    camino.push_back(t);
    while (v != r.P[v]) {  // mientras v != P[v]
        v = r.P[v];
        camino.push_back(v);
    }
    std::reverse(camino.begin(), camino.end());
    (void)s;
    return camino;
}

// ------------------------------------------------------------------ Floyd
ResultadoFloyd floyd(const GrafoPonderado& G) {
    const int n = G.n;
    ResultadoFloyd f;
    f.n = n;
    // Caso base D0: 0 si i == j, w(i,j) si hay arista, infinito si no.
    f.D.assign((size_t)n * n, INF);
    f.P.assign((size_t)n * n, -1);
    for (int i = 0; i < n; ++i) f.D[(size_t)i * n + i] = 0;
    for (int i = 0; i < n; ++i)
        for (auto [j, w] : G.ady[i])
            if (i != j) f.D[(size_t)i * n + j] = std::min(f.D[(size_t)i * n + j], w);
    double* D = f.D.data();
    int* P = f.P.data();
    for (int k = 0; k < n; ++k) {
        const double* Dk = D + (size_t)k * n;
        for (int i = 0; i < n; ++i) {
            double* Di = D + (size_t)i * n;
            const double dik = Di[k];
            if (dik == INF) continue;  // no cambia nada en esta fila
            int* Pi = P + (size_t)i * n;
            for (int j = 0; j < n; ++j)
                if (dik + Dk[j] < Di[j]) {  // si D[i,k] + D[k,j] < D[i,j]
                    Di[j] = dik + Dk[j];
                    Pi[j] = k;  // el camino mínimo i->j pasa por k
                }
        }
    }
    return f;
}

static void caminoRec(const ResultadoFloyd& f, int i, int j, std::vector<int>& salida) {
    int k = f.P[(size_t)i * f.n + j];
    if (k != -1) {
        caminoRec(f, i, k, salida);
        salida.push_back(k);  // escribe k
        caminoRec(f, k, j, salida);
    }
}

std::vector<int> caminoFloyd(const ResultadoFloyd& f, int i, int j) {
    std::vector<int> c;
    if (f.d(i, j) == INF) return c;
    c.push_back(i);
    if (i != j) {
        caminoRec(f, i, j, c);
        c.push_back(j);
    }
    return c;
}

std::vector<char> warshall(const Grafo& G) {
    const int n = G.n;
    std::vector<char> A((size_t)n * n, 0);  // A <- M
    for (int i = 0; i < n; ++i)
        for (int j : G.ady[i]) A[(size_t)i * n + j] = 1;
    for (int k = 0; k < n; ++k)
        for (int i = 0; i < n; ++i)
            if (A[(size_t)i * n + k])
                for (int j = 0; j < n; ++j)
                    A[(size_t)i * n + j] = A[(size_t)i * n + j] | A[(size_t)k * n + j];
    return A;
}

GrafoPonderado pesosUnidad(const Grafo& G) {
    GrafoPonderado P(G.n);
    for (int u = 0; u < G.n; ++u)
        for (int v : G.ady[u]) P.addArista(u, v, 1.0);
    return P;
}

GrafoPonderado pesosDificultad(const Grafo& G) {
    GrafoPonderado P(G.n);
    for (int u = 0; u < G.n; ++u) {
        double w = std::log2(1.0 + (double)G.ady[u].size());
        for (int v : G.ady[u]) P.addArista(u, v, w);
    }
    return P;
}
