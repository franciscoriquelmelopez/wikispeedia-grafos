// FASE 4 — Los 10 enlaces nuevos que más acortan los caminos de Wikipedia.
//
// Al añadir u->v, la nueva distancia es d'(i,j) = min(d(i,j), d(i,u) + 1 + d(v,j)).
// Dos variantes de "acortar":
//  A) EFICIENCIA GLOBAL E = 1/(n(n-1)) * suma 1/d(i,j) (1/inf = 0). Premia acortar
//     caminos y también hacer alcanzables artículos que no lo eran.
//  B) ATAJOS: u y v dentro de la componente fuertemente conexa gigante (no cambia qué
//     es alcanzable) y se minimiza la suma de distancias = distancia media.
// Selección voraz: en cada paso se estima la ganancia de cada candidato (u,v) con una
// muestra fija de orígenes, se añade el mejor y se recalculan TODAS las distancias con
// |V| BFS. Las ganancias publicadas son EXACTAS (sobre todos los pares).
// La búsqueda usa solo aritmética entera: el resultado es idéntico en cualquier máquina.
//
// Comparación: 10 enlaces al azar y 10 entre los artículos más conectados.
// Salida: resultados/fase4.json, resultados/tiempos_fase4.json, resultados/web/arregla.json
#include <algorithm>
#include <cstdio>
#include <numeric>

#include "recorridos.hpp"
#include "util.hpp"
#include "wikispeedia.hpp"

static constexpr long long L = 232792560LL;  // mcm(1..20): L/d es entero exacto
static constexpr int L2 = 27720;              // mcm(1..12): versión de 16 bits para la búsqueda
static long long inv(uint8_t d) { return (d == INF8 || d == 0) ? 0 : L / d; }
// Tablas precalculadas (evitan divisiones en los bucles internos).
struct Tablas {
    long long invL[256];
    int invL2[512];
    Tablas() {
        for (int d = 0; d < 256; ++d) invL[d] = inv((uint8_t)d);
        for (int d = 0; d < 512; ++d) invL2[d] = (d == 0 || d >= INF8) ? 0 : L2 / d;
    }
};
static const Tablas TAB;

struct Arista {
    int u, v;
};

struct Metricas {
    long long sumaInv = 0, alcanzables = 0, sumaDist = 0;
    double eficiencia(int n) const { return (double)sumaInv / L / ((double)n * (n - 1)); }
    double distMedia() const { return (double)sumaDist / alcanzables; }
};

static Metricas medir(const std::vector<uint8_t>& D, int n) {
    Metricas m;
    for (int s = 0; s < n; ++s)
        for (int t = 0; t < n; ++t) {
            uint8_t d = D[(size_t)s * n + t];
            if (s == t || d == INF8) continue;
            m.sumaInv += TAB.invL[d], ++m.alcanzables, m.sumaDist += d;
        }
    return m;
}

// Métricas exactas tras añadir SOLO la arista u->v, usando la fórmula d' = min(d, d(i,u)+1+d(v,j)).
static Metricas medirConUna(const std::vector<uint8_t>& D, int n, Arista e) {
    Metricas m;
    for (int i = 0; i < n; ++i) {
        uint8_t a = D[(size_t)i * n + e.u];
        const uint8_t* Di = &D[(size_t)i * n];
        const uint8_t* Dv = &D[(size_t)e.v * n];
        for (int j = 0; j < n; ++j) {
            if (i == j) continue;
            int d = Di[j];
            if (a != INF8 && Dv[j] != INF8) d = std::min(d, a + 1 + Dv[j]);
            if (d >= INF8) continue;
            m.sumaInv += inv((uint8_t)d), ++m.alcanzables, m.sumaDist += d;
        }
    }
    return m;
}

static std::vector<uint8_t> conAristas(Grafo G, const std::vector<Arista>& extra) {
    for (auto e : extra) G.addArista(e.u, e.v);
    return bfsTodosLosPares(G);
}

struct ResultadoVoraz {
    std::vector<Arista> aristas;
    std::vector<uint8_t> D;  // distancias finales
};

// variante 'A' (eficiencia) o 'B' (atajos en la SCC gigante)
static ResultadoVoraz busquedaVoraz(const Grafo& G0, char variante, const std::vector<int>& muestra,
                                    const std::vector<char>& enGigante, int CU, int CV) {
    const int n = G0.n, S = (int)muestra.size();
    Grafo G = G0;
    ResultadoVoraz r;
    r.D = bfsTodosLosPares(G);
    std::vector<int> C(n);
    std::vector<int> I((size_t)S * n);
    for (int paso = 0; paso < 10; ++paso) {
        const std::vector<uint8_t>& D = r.D;
        // Candidatos según centralidad armónica (de entrada para u; para v, los más
        // difíciles de alcanzar y los que mejor alcanzan al resto).
        std::vector<long long> hEnt(n, 0), hSal(n, 0);
        for (int s = 0; s < n; ++s)
            for (int t = 0; t < n; ++t)
                if (s != t) {
                    long long x = TAB.invL[D[(size_t)s * n + t]];
                    hSal[s] += x, hEnt[t] += x;
                }
        std::vector<int> ord;
        for (int v = 0; v < n; ++v)
            if (variante == 'A' || enGigante[v]) ord.push_back(v);
        std::stable_sort(ord.begin(), ord.end(), [&](int a, int b) { return hEnt[a] > hEnt[b]; });
        std::vector<int> candU(ord.begin(), ord.begin() + CU);
        std::vector<int> candV(ord.end() - CV / 2, ord.end());
        std::stable_sort(ord.begin(), ord.end(), [&](int a, int b) { return hSal[a] > hSal[b]; });
        candV.insert(candV.end(), ord.begin(), ord.begin() + CV / 2);
        std::sort(candV.begin(), candV.end());
        candV.erase(std::unique(candV.begin(), candV.end()), candV.end());

        // Valor actual de cada par (i de la muestra, j): A -> L2/d ; B -> d (pares alcanzables)
        for (int i = 0; i < S; ++i)
            for (int j = 0; j < n; ++j) {
                uint8_t d = D[(size_t)muestra[i] * n + j];
                if (variante == 'A') I[(size_t)i * n + j] = (j == muestra[i]) ? L2 : TAB.invL2[d];
                else I[(size_t)i * n + j] = d == INF8 ? 0 : d;  // 0: no se puede mejorar
            }

        long long mejor = -1;
        Arista mejorA{-1, -1};
        for (int v : candV) {
            const uint8_t* Dv = &D[(size_t)v * n];
            for (int u : candU) {
                if (u == v || G.existeArista(u, v)) continue;
                long long g = 0;
                int kPrevio = -1;
                for (int i = 0; i < S; ++i) {
                    uint8_t a = D[(size_t)muestra[i] * n + u];
                    if (a == INF8) continue;
                    const int k = a + 1;  // i -> ... -> u -> v -> ... -> j
                    if (k != kPrevio) {
                        for (int j = 0; j < n; ++j)
                            C[j] = Dv[j] == INF8 ? (variante == 'A' ? 0 : 255) : (variante == 'A' ? TAB.invL2[k + Dv[j]] : k + Dv[j]);
                        kPrevio = k;
                    }
                    const int* Ii = &I[(size_t)i * n];
                    int gi = 0;  // cabe en 32 bits: n * L2 < 2^31
                    if (variante == 'A')
                        for (int j = 0; j < n; ++j) gi += std::max(0, C[j] - Ii[j]);
                    else
                        for (int j = 0; j < n; ++j) gi += std::max(0, Ii[j] - C[j]);
                    g += gi;
                }
                if (g > mejor) mejor = g, mejorA = {u, v};  // empate: se queda el primero (orden fijo)
            }
        }
        G.addArista(mejorA.u, mejorA.v);
        r.aristas.push_back(mejorA);
        r.D = bfsTodosLosPares(G);
    }
    return r;
}

int main(int argc, char** argv) {
    const std::string dir = argumento(argc, argv, "--datos", "data/wikispeedia_paths-and-graph");
    const std::string out = argumento(argc, argv, "--salida", "resultados");
    Wikispeedia W = cargarWikispeedia(dir, true, false);
    const Grafo& G = W.G;
    const int n = G.n;
    Aleatorio rnd(SEMILLA + 4);
    Cronometro reloj;

    const std::vector<uint8_t> D0 = bfsTodosLosPares(G);
    const Metricas base = medir(D0, n);
    std::vector<int> comp;
    componentesFuertementeConexas(G, comp);
    std::vector<int> tam(n, 0);
    for (int v = 0; v < n; ++v) ++tam[comp[v]];
    int gig = (int)(std::max_element(tam.begin(), tam.end()) - tam.begin());
    std::vector<char> enGigante(n);
    for (int v = 0; v < n; ++v) enGigante[v] = comp[v] == gig;

    const int S = 300, CU = 30, CV = 150;
    std::vector<int> todos(n);
    std::iota(todos.begin(), todos.end(), 0);
    rnd.barajar(todos);
    std::vector<int> muestra(todos.begin(), todos.begin() + S);
    std::sort(muestra.begin(), muestra.end());

    Cronometro tA;
    ResultadoVoraz A = busquedaVoraz(G, 'A', muestra, enGigante, CU, CV);
    double segA = tA.segundos();
    Cronometro tB;
    ResultadoVoraz B = busquedaVoraz(G, 'B', muestra, enGigante, CU, CV);
    double segB = tB.segundos();

    // ---------------------------------------------- conjuntos de comparación
    std::vector<Arista> azar;  // 10 al azar (dentro de la SCC gigante, como en B)
    std::vector<int> gigantes;
    for (int v = 0; v < n; ++v)
        if (enGigante[v]) gigantes.push_back(v);
    auto nuevaAleatoria = [&](std::vector<Arista>& v) {
        while (true) {
            int a = gigantes[rnd.entero((int)gigantes.size())], b = gigantes[rnd.entero((int)gigantes.size())];
            bool rep = false;
            for (auto e : v) rep |= e.u == a && e.v == b;
            if (a != b && !G.existeArista(a, b) && !rep) { v.push_back({a, b}); return; }
        }
    };
    while (azar.size() < 10) nuevaAleatoria(azar);
    std::vector<int> grado(n, 0);  // 10 entre los más conectados (grado de entrada + salida)
    for (int u = 0; u < n; ++u) {
        grado[u] += (int)G.ady[u].size();
        for (int v : G.ady[u]) ++grado[v];
    }
    std::vector<int> ord(n);
    std::iota(ord.begin(), ord.end(), 0);
    std::stable_sort(ord.begin(), ord.end(), [&](int a, int b) { return grado[a] > grado[b]; });
    std::vector<std::pair<int, Arista>> posibles;
    for (int a = 0; a < 30; ++a)
        for (int b = 0; b < 30; ++b)
            if (a != b && !G.existeArista(ord[a], ord[b])) posibles.push_back({grado[ord[a]] + grado[ord[b]], {ord[a], ord[b]}});
    std::stable_sort(posibles.begin(), posibles.end(), [](auto& x, auto& y) { return x.first > y.first; });
    std::vector<Arista> hubs;
    for (int i = 0; i < 10; ++i) hubs.push_back(posibles[i].second);

    std::vector<double> otrosAzarEf, otrosAzarDist;  // variabilidad del azar: 5 conjuntos más
    for (int r = 0; r < 5; ++r) {
        std::vector<Arista> otro;
        while (otro.size() < 10) nuevaAleatoria(otro);
        Metricas m = medir(conAristas(G, otro), n);
        otrosAzarEf.push_back(m.eficiencia(n) - base.eficiencia(n));
        otrosAzarDist.push_back(m.distMedia() - base.distMedia());
    }

    auto optimoPartidas = [&](const std::vector<uint8_t>& M) {
        long long s = 0, c = 0;
        for (auto& p : W.terminadas) {
            uint8_t d = M[(size_t)p.origen * n + p.destino];
            if (d != INF8) s += d, ++c;
        }
        return (double)s / c;
    };

    Json j(out + "/fase4.json");
    j.obj();
    j.k("metodo").v("voraz: ganancia estimada con una muestra de orígenes, publicada exacta");
    j.k("muestra_origenes").v(S).k("candidatos_u").v(CU).k("candidatos_v").v(CV);
    j.k("base").obj().k("eficiencia").v(base.eficiencia(n)).k("distancia_media").v(base.distMedia())
        .k("pares_alcanzables").v(base.alcanzables).k("optimo_medio_partidas").v(optimoPartidas(D0)).end();
    auto conjunto = [&](const std::string& nombre, const std::vector<Arista>& Aa, const std::vector<uint8_t>& Dfin) {
        Metricas m = medir(Dfin, n);
        j.k(nombre).obj();
        j.k("enlaces").arr();
        for (auto e : Aa) {
            Metricas u = medirConUna(D0, n, e);  // efecto del enlace solo
            j.obj().k("desde").v(W.titulos[e.u]).k("hasta").v(W.titulos[e.v]).k("desde_id").v(e.u).k("hasta_id").v(e.v)
                .k("distancia_previa").v(D0[(size_t)e.u * n + e.v] == INF8 ? -1 : (int)D0[(size_t)e.u * n + e.v])
                .k("ganancia_eficiencia_sola").v(u.eficiencia(n) - base.eficiencia(n))
                .k("reduccion_suma_distancias_sola").v(base.sumaDist - u.sumaDist)
                .k("pares_nuevos_sola").v(u.alcanzables - base.alcanzables).end();
        }
        j.end();
        j.k("eficiencia").v(m.eficiencia(n)).k("ganancia_eficiencia").v(m.eficiencia(n) - base.eficiencia(n));
        j.k("ganancia_eficiencia_relativa").v(m.eficiencia(n) / base.eficiencia(n) - 1);
        j.k("distancia_media").v(m.distMedia()).k("cambio_distancia_media").v(m.distMedia() - base.distMedia());
        j.k("pares_nuevos_alcanzables").v(m.alcanzables - base.alcanzables);
        j.k("optimo_medio_partidas").v(optimoPartidas(Dfin));
        j.end();
        std::printf("[fase4] %-8s eficiencia %+.5f  distancia media %+.5f  pares nuevos %lld\n", nombre.c_str(),
                    m.eficiencia(n) - base.eficiencia(n), m.distMedia() - base.distMedia(), m.alcanzables - base.alcanzables);
    };
    conjunto("voraz_eficiencia", A.aristas, A.D);
    conjunto("voraz_atajos", B.aristas, B.D);
    conjunto("azar", azar, conAristas(G, azar));
    conjunto("hubs", hubs, conAristas(G, hubs));
    j.k("azar_5_conjuntos_mas").obj().k("ganancia_eficiencia").lista(otrosAzarEf).k("cambio_distancia_media").lista(otrosAzarDist).end();
    j.end();

    Json t(out + "/tiempos_fase4.json");
    t.obj().k("voraz_eficiencia_s").v(segA).k("voraz_atajos_s").v(segB).k("total_s").v(reloj.segundos()).end();
    Json w(out + "/web/arregla.json");  // orígenes de muestra para que la web estime enlaces propuestos
    w.obj().k("muestra").lista(std::vector<int>(muestra.begin(), muestra.begin() + 150)).end();
    return 0;
}
