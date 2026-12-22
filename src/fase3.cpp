// FASE 3 — (a) Distancias entre temas (media de la distancia BFS entre sus artículos).
// (b) Jugadores reales frente al camino óptimo (BFS).
// Salida: resultados/fase3.json, resultados/web/partidas.json
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <map>
#include <numeric>

#include "recorridos.hpp"
#include "util.hpp"
#include "wikispeedia.hpp"

// Mediana de una lista de clics (la media de los dos centrales si hay un número par).
static double medianaDe(std::vector<int> v) {
    std::sort(v.begin(), v.end());
    size_t m = v.size() / 2;
    return v.size() % 2 ? v[m] : (v[m - 1] + v[m]) / 2.0;
}

int main(int argc, char** argv) {
    const std::string dir = argumento(argc, argv, "--datos", "data/wikispeedia_paths-and-graph");
    const std::string out = argumento(argc, argv, "--salida", "resultados");
    Wikispeedia W = cargarWikispeedia(dir, true, false);
    const Grafo& G = W.G;
    const int n = G.n;
    const std::vector<uint8_t> D = bfsTodosLosPares(G);
    auto d = [&](int s, int t) { return D[(size_t)s * n + t]; };
    std::vector<int> gSal(n), gEnt(n, 0);
    for (int v = 0; v < n; ++v) {
        gSal[v] = (int)G.ady[v].size();
        for (int u : G.ady[v]) ++gEnt[u];
    }

    // ------------------------------------------------- (a) distancias entre temas
    const int T = (int)W.temas.size();
    std::vector<double> suma((size_t)T * T, 0);
    std::vector<long long> pares((size_t)T * T, 0), inalc((size_t)T * T, 0);
    std::vector<int> tamTema(T, 0);
    for (int v = 0; v < n; ++v)
        if (W.tema[v] >= 0) ++tamTema[W.tema[v]];
    for (int s = 0; s < n; ++s) {
        int a = W.tema[s];
        if (a < 0) continue;
        for (int t = 0; t < n; ++t) {
            int b = W.tema[t];
            if (b < 0 || s == t) continue;
            size_t i = (size_t)a * T + b;
            if (d(s, t) == INF8) ++inalc[i];
            else suma[i] += d(s, t), ++pares[i];
        }
    }
    std::vector<double> distTemas((size_t)T * T);
    for (size_t i = 0; i < distTemas.size(); ++i) distTemas[i] = suma[i] / pares[i];

    // ------------------------------------------------------ (b) jugadores vs óptimo
    const int MAXD = 10, MAXEXTRA = 20;
    std::vector<long long> nPorD(MAXD, 0), clicsPorD(MAXD, 0), noTermPorD(MAXD, 0);
    std::vector<long long> histoExtra(MAXEXTRA + 1, 0);
    long long totClics = 0, totOpt = 0, optimas = 0, conRetroceso = 0, n_ = 0, inalcanzable = 0, bajoOptimo = 0;
    double sumaRatio = 0;
    std::vector<double> ratios;
    std::vector<double> extraPorVal(6, 0);
    std::vector<long long> nPorVal(6, 0);
    std::vector<long long> termPorTema(T, 0), noTermPorTema(T, 0);
    std::vector<double> ratioPorTema(T, 0);
    // "Alejarse para acercarse": grado de entrada y distancia restante según la posición
    const std::vector<int> longitudes = {4, 5, 6, 7, 8};
    std::map<int, std::vector<double>> gradoPos, restantePos;
    std::map<int, long long> nLong;
    for (int L : longitudes) gradoPos[L].assign(L + 1, 0), restantePos[L].assign(L + 1, 0), nLong[L] = 0;
    std::map<std::pair<int, int>, std::vector<int>> porPar;  // (origen, destino) -> clics de cada partida
    std::map<std::pair<int, int>, int> abandonosPar;          // (origen, destino) -> partidas no terminadas
    std::vector<std::vector<int>> clicsPorOptimo(MAXD);       // para la mediana humana por distancia

    for (const auto& p : W.terminadas) {
        uint8_t opt = d(p.origen, p.destino);
        if (opt == INF8 || opt == 0) { ++inalcanzable; continue; }
        if (p.clics < opt) { ++bajoOptimo; continue; }  // usó un enlace que ya no está en links.tsv
        ++n_;
        totClics += p.clics, totOpt += opt;
        optimas += p.clics == opt;
        conRetroceso += p.retrocesos > 0;
        double ratio = (double)p.clics / opt;
        sumaRatio += ratio;
        ratios.push_back(ratio);
        ++histoExtra[std::min(MAXEXTRA, p.clics - opt)];
        ++nPorD[opt], clicsPorD[opt] += p.clics;
        if (p.valoracion >= 1) extraPorVal[p.valoracion] += p.clics - opt, ++nPorVal[p.valoracion];
        if (W.tema[p.destino] >= 0) ++termPorTema[W.tema[p.destino]], ratioPorTema[W.tema[p.destino]] += ratio;
        porPar[{p.origen, p.destino}].push_back(p.clics);
        if (opt < MAXD) clicsPorOptimo[opt].push_back(p.clics);
        if (p.retrocesos == 0 && nLong.count(p.clics)) {
            int L = p.clics;
            ++nLong[L];
            for (int i = 0; i <= L; ++i) {
                gradoPos[L][i] += gEnt[p.visitados[i]];
                restantePos[L][i] += d(p.visitados[i], p.destino);
            }
        }
    }
    std::map<std::string, long long> motivos;
    for (const auto& p : W.noTerminadas) {
        ++motivos[p.motivo];
        ++abandonosPar[{p.origen, p.destino}];
        uint8_t opt = d(p.origen, p.destino);
        if (opt == INF8) { ++inalcanzable; continue; }
        if (opt < MAXD) ++noTermPorD[opt];
        if (W.tema[p.destino] >= 0) ++noTermPorTema[W.tema[p.destino]];
    }
    std::sort(ratios.begin(), ratios.end());
    double mediana = ratios[ratios.size() / 2];
    std::printf("[fase3] %lld partidas: %.2f clics de media frente a %.2f óptimos; %.1f%% óptimas; ratio medio %.2f\n",
                n_, (double)totClics / n_, (double)totOpt / n_, 100.0 * optimas / n_, sumaRatio / n_);

    {
        Json j(out + "/fase3.json");
        j.obj();
        j.k("temas").lista(W.temas);
        j.k("articulos_por_tema").lista(tamTema);
        j.k("sin_tema").v((long long)std::count(W.tema.begin(), W.tema.end(), -1));
        j.k("distancia_entre_temas").arr();  // fila = tema origen, columna = tema destino
        for (int a = 0; a < T; ++a)
            j.lista(std::vector<double>(distTemas.begin() + (size_t)a * T, distTemas.begin() + (size_t)(a + 1) * T));
        j.end();
        j.k("fraccion_inalcanzable_entre_temas").arr();
        for (int a = 0; a < T; ++a) {
            j.arr();
            for (int b = 0; b < T; ++b) {
                size_t i = (size_t)a * T + b;
                j.v((double)inalc[i] / (inalc[i] + pares[i]));
            }
            j.end();
        }
        j.end();
        // facilidad de llegar a / salir de cada tema
        j.k("distancia_media_hacia_tema").arr();
        for (int b = 0; b < T; ++b) {
            double s = 0; long long c = 0;
            for (int a = 0; a < T; ++a) s += suma[(size_t)a * T + b], c += pares[(size_t)a * T + b];
            j.v(s / c);
        }
        j.end();
        j.k("distancia_media_desde_tema").arr();
        for (int a = 0; a < T; ++a) {
            double s = 0; long long c = 0;
            for (int b = 0; b < T; ++b) s += suma[(size_t)a * T + b], c += pares[(size_t)a * T + b];
            j.v(s / c);
        }
        j.end();

        j.k("jugadores").obj();
        j.k("partidas_analizadas").v(n_).k("partidas_con_destino_inalcanzable").v(inalcanzable);
        j.k("partidas_por_debajo_del_optimo").v(bajoOptimo);
        j.k("clics_medios").v((double)totClics / n_).k("optimo_medio").v((double)totOpt / n_);
        j.k("ratio_medio").v(sumaRatio / n_).k("ratio_mediano").v(mediana);
        j.k("fraccion_optimas").v((double)optimas / n_);
        j.k("fraccion_con_retroceso").v((double)conRetroceso / n_);
        j.k("histograma_clics_extra").lista(histoExtra);
        j.k("por_distancia_optima").arr();
        for (int k = 1; k < MAXD; ++k) {
            if (nPorD[k] == 0 && noTermPorD[k] == 0) continue;
            j.obj().k("optimo").v(k).k("terminadas").v(nPorD[k]).k("no_terminadas").v(noTermPorD[k]);
            j.k("clics_medios").v(nPorD[k] ? (double)clicsPorD[k] / nPorD[k] : NAN);
            j.k("tasa_exito").v((double)nPorD[k] / (nPorD[k] + noTermPorD[k])).end();
        }
        j.end();
        j.k("clics_extra_por_valoracion").arr();
        for (int r = 1; r <= 5; ++r)
            j.obj().k("valoracion").v(r).k("partidas").v(nPorVal[r]).k("clics_extra_medios").v(extraPorVal[r] / nPorVal[r]).end();
        j.end();
        j.k("por_tema_destino").arr();
        for (int t = 0; t < T; ++t)
            j.obj().k("tema").v(W.temas[t]).k("terminadas").v(termPorTema[t]).k("no_terminadas").v(noTermPorTema[t])
                .k("tasa_exito").v((double)termPorTema[t] / (termPorTema[t] + noTermPorTema[t]))
                .k("ratio_medio").v(ratioPorTema[t] / termPorTema[t]).end();
        j.end();
        j.k("motivos_no_terminadas").obj();
        for (auto& [m, c] : motivos) j.k(m).v(c);
        j.end();
        j.k("estrategia_por_posicion").arr();  // partidas sin retroceso de L clics
        for (int L : longitudes) {
            std::vector<double> g = gradoPos[L], r = restantePos[L];
            for (auto& x : g) x /= nLong[L];
            for (auto& x : r) x /= nLong[L];
            j.obj().k("clics").v(L).k("partidas").v(nLong[L]).k("grado_entrada_medio").lista(g)
                .k("distancia_restante_media").lista(r).end();
        }
        j.end();
        // pares más jugados
        std::vector<std::pair<int, std::pair<int, int>>> top;
        for (auto& [par, v] : porPar) top.push_back({(int)v.size(), par});
        std::stable_sort(top.begin(), top.end(), [](auto& a, auto& b) { return a.first > b.first; });
        j.k("pares_mas_jugados").arr();
        for (int i = 0; i < 10 && i < (int)top.size(); ++i) {
            auto [s, t] = top[i].second;
            auto& v = porPar[{s, t}];
            j.obj().k("origen").v(W.titulos[s]).k("destino").v(W.titulos[t]).k("partidas").v(v.size())
                .k("optimo").v((int)d(s, t))
                .k("clics_medios").v(std::accumulate(v.begin(), v.end(), 0.0) / v.size())
                .k("clics_minimo").v(*std::min_element(v.begin(), v.end())).end();
        }
        j.end();
        j.end();  // jugadores
        j.end();
    }
    // Para "Juega tú": pares jugados al menos 3 veces y media humana por distancia óptima.
    {
        Json j(out + "/web/partidas.json");
        j.obj();
        j.k("media_humana_por_optimo").obj();
        for (int k = 1; k < MAXD; ++k)
            if (nPorD[k]) j.k(std::to_string(k)).v((double)clicsPorD[k] / nPorD[k]);
        j.end();
        j.k("mediana_humana_por_optimo").obj();
        for (int k = 1; k < MAXD; ++k)
            if (!clicsPorOptimo[k].empty()) j.k(std::to_string(k)).v(medianaDe(clicsPorOptimo[k]));
        j.end();
        // Solo datos agregados por pareja: nunca identificadores de jugadores.
        j.k("pares").arr();  // [origen, destino, partidas, clics medios, clics mínimos, mediana, abandonos]
        for (auto& [par, v] : porPar)
            if (v.size() >= 3)
                j.arr().v(par.first).v(par.second).v(v.size())
                    .v(std::accumulate(v.begin(), v.end(), 0.0) / v.size())
                    .v(*std::min_element(v.begin(), v.end())).v(medianaDe(v))
                    .v(abandonosPar.count(par) ? abandonosPar.at(par) : 0).end();
        j.end();
        // Trayectos donde más se pierde la gente: parejas con >= 30 intentos,
        // ordenadas por % de abandonos (empate: más intentos primero).
        struct Perdido { int s, t, term, aband; double media, med; };
        std::vector<Perdido> perdidos;
        for (auto& [par, v] : porPar) {
            int ab = abandonosPar.count(par) ? abandonosPar.at(par) : 0;
            if ((int)v.size() + ab >= 30)
                perdidos.push_back({par.first, par.second, (int)v.size(), ab,
                                    std::accumulate(v.begin(), v.end(), 0.0) / v.size(), medianaDe(v)});
        }
        std::stable_sort(perdidos.begin(), perdidos.end(), [](const Perdido& a, const Perdido& b) {
            double ra = (double)a.aband / (a.aband + a.term), rb = (double)b.aband / (b.aband + b.term);
            if (ra != rb) return ra > rb;
            return a.aband + a.term > b.aband + b.term;
        });
        j.k("mas_perdidos").arr();
        for (size_t i = 0; i < perdidos.size() && i < 12; ++i) {
            auto& p = perdidos[i];
            j.obj().k("origen").v(p.s).k("destino").v(p.t).k("optimo").v((int)d(p.s, p.t))
                .k("intentos").v(p.term + p.aband).k("abandonos").v(p.aband)
                .k("tasa_abandono").v((double)p.aband / (p.term + p.aband))
                .k("clics_medios").v(p.media).k("clics_mediana").v(p.med).end();
        }
        j.end();
        j.k("parejas_con_30_intentos").v(perdidos.size());
        j.end();
    }
    return 0;
}
