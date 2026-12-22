// Pruebas de los algoritmos sobre grafos pequeños (resultados conocidos) y
// sobre grafos aleatorios comparando algoritmos entre sí y con fuerza bruta.
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <set>

#include "../src/arbol_expansion.hpp"
#include "../src/articulacion.hpp"
#include "../src/caminos.hpp"
#include "../src/recorridos.hpp"
#include "../src/util.hpp"

static int fallos = 0, pruebas = 0;
#define CHECK(cond)                                                          \
    do {                                                                     \
        ++pruebas;                                                           \
        if (!(cond)) {                                                       \
            ++fallos;                                                        \
            std::fprintf(stderr, "FALLO %s:%d: %s\n", __FILE__, __LINE__, #cond); \
        }                                                                    \
    } while (0)

static Grafo grafoAleatorio(int n, int m, Aleatorio& r) {
    Grafo g(n);
    for (int i = 0; i < m; ++i) {
        int u = r.entero(n), v = r.entero(n);
        if (u != v && !g.existeArista(u, v)) g.addArista(u, v);
    }
    return g;
}

static void pruebaBfsEjemplo() {
    // Ejemplo del recorrido en anchura de los apuntes: orden 1 -> 2 -> 3 -> 6 -> 7 -> 8
    // (aquí con ids 0..7: 0->1, 0->2, 1->5, 2->6, 5->7)
    Grafo g(8);
    g.addArista(0, 1); g.addArista(0, 2); g.addArista(1, 5); g.addArista(2, 6); g.addArista(5, 7);
    auto r = bfs(g, 0);
    CHECK(r.dist[0] == 0 && r.dist[1] == 1 && r.dist[2] == 1);
    CHECK(r.dist[5] == 2 && r.dist[6] == 2 && r.dist[7] == 3);
    CHECK(r.dist[3] == -1 && r.dist[4] == -1);
    auto c = caminoDesdePadres(r.padre, 0, 7);
    CHECK((c == std::vector<int>{0, 1, 5, 7}));
    CHECK(caminoDesdePadres(r.padre, 0, 3).empty());
}

static void pruebaScc() {
    // Ejemplo de los apuntes: componentes {A,B,C} y {D,E}
    // A=0,B=1,C=2,D=3,E=4: A->B, B->C, C->A, C->D, D->E, E->D
    Grafo g(5);
    g.addArista(0, 1); g.addArista(1, 2); g.addArista(2, 0);
    g.addArista(2, 3); g.addArista(3, 4); g.addArista(4, 3);
    std::vector<int> comp;
    int k = componentesFuertementeConexas(g, comp);
    CHECK(k == 2);
    CHECK(comp[0] == comp[1] && comp[1] == comp[2]);
    CHECK(comp[3] == comp[4] && comp[0] != comp[3]);
    Grafo R = grafoReducido(g, comp, k);
    CHECK(R.numAristas() == 1);
    CHECK(!tieneCicloDirigido(R));  // el grafo reducido siempre es un DAG
    CHECK(tieneCicloDirigido(g));
}

static void pruebaTopologico() {
    Grafo g(6);  // DAG
    g.addArista(5, 2); g.addArista(5, 0); g.addArista(4, 0); g.addArista(4, 1);
    g.addArista(2, 3); g.addArista(3, 1);
    auto o = ordenTopologico(g);
    std::vector<int> pos(6);
    for (int i = 0; i < 6; ++i) pos[o[i]] = i;
    bool ok = true;
    for (int u = 0; u < 6; ++u)
        for (int v : g.ady[u]) ok &= pos[u] < pos[v];
    CHECK(ok);
}

static void pruebaDijkstraFloydEjemplo() {
    GrafoPonderado g(4);
    g.addArista(0, 1, 4); g.addArista(0, 2, 1); g.addArista(2, 1, 2);
    g.addArista(1, 3, 1); g.addArista(2, 3, 5);
    auto r = dijkstra(g, 0);
    CHECK(r.D[1] == 3 && r.D[2] == 1 && r.D[3] == 4);
    CHECK((caminoDijkstra(r, 0, 3) == std::vector<int>{0, 2, 1, 3}));
    auto f = floyd(g);
    CHECK(f.d(0, 3) == 4 && f.d(3, 0) == INF);
    CHECK((caminoFloyd(f, 0, 3) == std::vector<int>{0, 2, 1, 3}));
}

// Comprueba que todos los algoritmos de caminos dan lo mismo en grafos aleatorios.
static void pruebaCaminosAleatorios() {
    Aleatorio rnd(7);
    for (int rep = 0; rep < 30; ++rep) {
        int n = 5 + rnd.entero(60), m = rnd.entero(n * 4);
        Grafo g = grafoAleatorio(n, m, rnd);
        auto D = bfsTodosLosPares(g);
        GrafoPonderado u = pesosUnidad(g), w = pesosDificultad(g);
        auto fu = floyd(u), fw = floyd(w);
        auto A = warshall(g);
        bool okBfs = true, okW = true, okCam = true, okWarshall = true;
        for (int s = 0; s < n; ++s) {
            auto d1 = dijkstra(u, s), d2 = dijkstraMonticulo(u, s);
            auto e1 = dijkstra(w, s), e2 = dijkstraMonticulo(w, s);
            for (int t = 0; t < n; ++t) {
                uint8_t b = D[(size_t)s * n + t];
                double esperado = b == INF8 ? INF : b;
                okBfs &= d1.D[t] == esperado && d2.D[t] == esperado && fu.d(s, t) == esperado;
                okW &= std::fabs(e1.D[t] - fw.d(s, t)) < 1e-9 || (e1.D[t] == INF && fw.d(s, t) == INF);
                okW &= std::fabs(e1.D[t] - e2.D[t]) < 1e-9 || (e1.D[t] == INF && e2.D[t] == INF);
                okWarshall &= (A[(size_t)s * n + t] != 0) == (b != INF8 && (s != t || A[(size_t)s * n + t]));
                // el camino de Floyd es válido y tiene el coste de la distancia
                auto c = caminoFloyd(fw, s, t);
                if (fw.d(s, t) < INF) {
                    double coste = 0;
                    bool valido = c.front() == s && c.back() == t;
                    for (size_t i = 0; i + 1 < c.size(); ++i) {
                        valido &= g.existeArista(c[i], c[i + 1]);
                        coste += std::log2(1.0 + g.ady[c[i]].size());
                    }
                    okCam &= valido && std::fabs(coste - fw.d(s, t)) < 1e-9;
                }
            }
        }
        CHECK(okBfs);
        CHECK(okW);
        CHECK(okCam);
        CHECK(okWarshall);
    }
}

// SCC frente a la definición: u y v en la misma componente <=> u->v y v->u.
static void pruebaSccAleatorio() {
    Aleatorio rnd(11);
    for (int rep = 0; rep < 30; ++rep) {
        int n = 2 + rnd.entero(50);
        Grafo g = grafoAleatorio(n, rnd.entero(n * 3), rnd);
        std::vector<int> comp;
        componentesFuertementeConexas(g, comp);
        auto D = bfsTodosLosPares(g);
        bool ok = true;
        for (int u = 0; u < n; ++u)
            for (int v = 0; v < n; ++v) {
                bool mutuo = D[(size_t)u * n + v] != INF8 && D[(size_t)v * n + u] != INF8;
                ok &= mutuo == (comp[u] == comp[v]);
            }
        CHECK(ok);
    }
}

static int numComponentesSin(const Grafo& g, int quitado) {
    std::vector<char> vis(g.n, 0);
    int c = 0;
    for (int s = 0; s < g.n; ++s) {
        if (s == quitado || vis[s]) continue;
        ++c;
        std::vector<int> pila{s};
        vis[s] = 1;
        while (!pila.empty()) {
            int v = pila.back();
            pila.pop_back();
            for (int u : g.ady[v])
                if (u != quitado && !vis[u]) {
                    vis[u] = 1;
                    pila.push_back(u);
                }
        }
    }
    return c;
}

// Puntos de articulación frente al algoritmo trivial de los apuntes:
// "para cada nodo, eliminarlo y ver si el grafo resultante es conexo".
static void pruebaArticulacion() {
    // Ejemplo: 0-1-2 triángulo, 2-3, 3-4, 4-5, 5-3  => puntos: 2 y 3
    Grafo g(6);
    auto arista = [&](int a, int b) { g.addArista(a, b); g.addArista(b, a); };
    arista(0, 1); arista(1, 2); arista(2, 0); arista(2, 3); arista(3, 4); arista(4, 5); arista(5, 3);
    auto r = puntosArticulacion(g);
    CHECK((r.puntos == std::vector<int>{2, 3}));
    CHECK(r.separados[2] == 3 || r.separados[2] == 2);  // separa {0,1} o {3,4,5}
    Aleatorio rnd(3);
    for (int rep = 0; rep < 40; ++rep) {
        int n = 2 + rnd.entero(40);
        Grafo h = grafoAleatorio(n, rnd.entero(n * 2), rnd).noDirigido();
        auto a = puntosArticulacion(h);
        std::set<int> esperado;
        int base = numComponentesSin(h, -1);
        for (int v = 0; v < n; ++v) {
            int sinV = numComponentesSin(h, v);
            bool aislado = h.ady[v].empty();
            int baseSinV = aislado ? base - 1 : base;
            if (sinV > baseSinV) esperado.insert(v);
        }
        CHECK((std::set<int>(a.puntos.begin(), a.puntos.end()) == esperado));
    }
}

static void pruebaKruskalPrim() {
    // Kruskal y Prim deben dar el mismo coste total en grafos completos aleatorios.
    Aleatorio rnd(5);
    for (int rep = 0; rep < 30; ++rep) {
        int n = 2 + rnd.entero(40);
        std::vector<AristaPeso> L;
        std::vector<double> M((size_t)n * n, INF);
        for (int u = 0; u < n; ++u)
            for (int v = u + 1; v < n; ++v) {
                double w = 1 + rnd.entero(1000) / 10.0;
                L.push_back({w, u, v});
                M[(size_t)u * n + v] = M[(size_t)v * n + u] = w;
            }
        auto T = kruskal(n, L);
        double ck = 0;
        for (auto& e : T) ck += e.w;
        auto parent = prim(n, M);
        double cp = 0;
        for (int v = 1; v < n; ++v) cp += M[(size_t)v * n + parent[v]];
        CHECK((int)T.size() == n - 1);
        CHECK(std::fabs(ck - cp) < 1e-6);
    }
    UnionFind uf(4);
    CHECK(uf.unir(0, 1) && uf.unir(2, 3) && !uf.unir(1, 0) && uf.find(0) != uf.find(2));
}

static void pruebaComponentes() {
    Grafo g(5);
    g.addArista(0, 1); g.addArista(3, 4);
    auto c = componentesConexas(g.noDirigido());
    CHECK(c.size() == 3);
    CHECK(dfsGrafo(g).size() == 5);
}

static void pruebaUtil() {
    CHECK(decodificarUrl("%C3%81ed%C3%A1n_mac") == "\xC3\x81" "ed\xC3\xA1n mac");
    Aleatorio a(1), b(1);
    bool igual = true;
    for (int i = 0; i < 100; ++i) igual &= a.siguiente() == b.siguiente();
    CHECK(igual);
}

int main() {
    pruebaBfsEjemplo();
    pruebaScc();
    pruebaTopologico();
    pruebaDijkstraFloydEjemplo();
    pruebaCaminosAleatorios();
    pruebaSccAleatorio();
    pruebaArticulacion();
    pruebaKruskalPrim();
    pruebaComponentes();
    pruebaUtil();
    std::printf("test_algoritmos: %d/%d comprobaciones correctas\n", pruebas - fallos, pruebas);
    return fallos ? 1 : 0;
}
