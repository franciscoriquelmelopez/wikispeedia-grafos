#include "wikispeedia.hpp"

#include <algorithm>
#include <fstream>
#include <sstream>
#include <stdexcept>

#include "recorridos.hpp"
#include "util.hpp"

static std::vector<std::vector<std::string>> leerTsv(const std::string& ruta) {
    std::ifstream f(ruta);
    if (!f) throw std::runtime_error("No se encuentra " + ruta + " (ejecuta 'make datos')");
    std::vector<std::vector<std::string>> filas;
    std::string linea;
    while (std::getline(f, linea)) {
        if (!linea.empty() && linea.back() == '\r') linea.pop_back();
        if (linea.empty() || linea[0] == '#') continue;
        std::vector<std::string> campos;
        std::stringstream ss(linea);
        std::string c;
        while (std::getline(ss, c, '\t')) campos.push_back(c);
        filas.push_back(std::move(campos));
    }
    return filas;
}

static std::vector<std::string> partir(const std::string& s, char sep) {
    std::vector<std::string> r;
    std::stringstream ss(s);
    std::string c;
    while (std::getline(ss, c, sep)) r.push_back(c);
    return r;
}

// Convierte "a;b;<;c" en la lista de artículos mostrados: a, b, a, c.
static bool leerCamino(const Wikispeedia& W, const std::string& texto, Partida& p) {
    std::vector<int> pila;
    for (const auto& t : partir(texto, ';')) {
        if (t == "<") {
            ++p.retrocesos;
            if (pila.size() > 1) pila.pop_back();
            p.visitados.push_back(pila.back());
        } else {
            auto it = W.id.find(t);
            if (it == W.id.end()) return false;
            pila.push_back(it->second);
            p.visitados.push_back(it->second);
        }
    }
    p.clics = (int)p.visitados.size() - 1;
    p.origen = p.visitados.empty() ? -1 : p.visitados.front();
    return !p.visitados.empty();
}

Wikispeedia cargarWikispeedia(const std::string& dir, bool conPartidas, bool conMatrizSnap) {
    Wikispeedia W;
    for (auto& fila : leerTsv(dir + "/articles.tsv")) {
        W.id[fila[0]] = (int)W.nombres.size();
        W.nombres.push_back(fila[0]);
        W.titulos.push_back(decodificarUrl(fila[0]));
    }
    const int n = (int)W.nombres.size();
    W.G = Grafo(n);
    for (auto& fila : leerTsv(dir + "/links.tsv")) {
        auto a = W.id.find(fila[0]), b = W.id.find(fila[1]);
        if (a == W.id.end() || b == W.id.end()) continue;
        W.G.addArista(a->second, b->second);
    }
    for (auto& l : W.G.ady) {  // orden canónico y sin duplicados
        std::sort(l.begin(), l.end());
        l.erase(std::unique(l.begin(), l.end()), l.end());
    }

    // Categorías: "subject.Science.Biology.Birds" -> tema "Science", subtema "Science.Biology"
    W.tema.assign(n, -1);
    W.subtema.assign(n, -1);
    std::unordered_map<std::string, int> idTema, idSub;
    for (auto& fila : leerTsv(dir + "/categories.tsv")) {
        auto it = W.id.find(fila[0]);
        if (it == W.id.end() || fila.size() < 2) continue;
        int v = it->second;
        if (W.tema[v] >= 0) continue;  // solo la primera categoría
        auto partes = partir(fila[1], '.');
        if (partes.size() < 2) continue;
        std::string t = partes[1];
        std::string s = partes.size() >= 3 ? t + "." + partes[2] : t;
        if (!idTema.count(t)) {
            idTema[t] = (int)W.temas.size();
            W.temas.push_back(t);
        }
        if (!idSub.count(s)) {
            idSub[s] = (int)W.subtemas.size();
            W.subtemas.push_back(s);
            W.temaDeSubtema.push_back(idTema[t]);
        }
        W.tema[v] = idTema[t];
        W.subtema[v] = idSub[s];
    }

    if (conPartidas) {
        for (auto& fila : leerTsv(dir + "/paths_finished.tsv")) {
            Partida p;
            if (fila.size() < 5 || !leerCamino(W, fila[3], p)) {
                ++W.partidasDescartadas;
                continue;
            }
            p.destino = p.visitados.back();
            p.duracion = std::stoi(fila[2]);
            p.valoracion = fila[4] == "NULL" ? -1 : std::stoi(fila[4]);
            W.terminadas.push_back(std::move(p));
        }
        for (auto& fila : leerTsv(dir + "/paths_unfinished.tsv")) {
            Partida p;
            auto dst = fila.size() >= 6 ? W.id.find(fila[4]) : W.id.end();
            if (dst == W.id.end() || !leerCamino(W, fila[3], p)) {
                ++W.partidasDescartadas;
                continue;
            }
            p.destino = dst->second;
            p.duracion = std::stoi(fila[2]);
            p.motivo = fila[5];
            W.noTerminadas.push_back(std::move(p));
        }
    }

    if (conMatrizSnap) {
        std::ifstream f(dir + "/shortest-path-distance-matrix.txt");
        std::string linea;
        W.distanciasSnap.reserve((size_t)n * n);
        while (std::getline(f, linea)) {
            if (linea.empty() || linea[0] == '#') continue;
            for (char c : linea) W.distanciasSnap.push_back(c == '_' ? INF8 : (uint8_t)(c - '0'));
        }
    }
    return W;
}
