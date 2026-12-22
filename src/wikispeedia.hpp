// wikispeedia.hpp — Lectura del dataset Wikispeedia (SNAP) a un Grafo.
#pragma once
#include <cstdint>
#include <string>
#include <unordered_map>
#include <vector>

#include "grafo.hpp"

struct Partida {
    int origen = -1, destino = -1;
    int clics = 0;        // nº de clics (incluye los "volver atrás")
    int retrocesos = 0;   // nº de "<"
    int duracion = 0;     // segundos
    int valoracion = -1;  // 1..5, -1 si NULL
    std::vector<int> visitados;  // artículos en el orden en que se mostraron
    std::string motivo;          // solo no terminadas: "timeout" o "restart"
};

struct Wikispeedia {
    std::vector<std::string> nombres;  // tal cual (URL-encoded), orden de articles.tsv
    std::vector<std::string> titulos;  // decodificados, para mostrar
    std::unordered_map<std::string, int> id;
    Grafo G;

    // Temas: primer nivel ("Science") y segundo nivel ("Science.Biology").
    // tema[v] / subtema[v] se toman de la PRIMERA categoría del artículo (-1 si no tiene).
    std::vector<std::string> temas, subtemas;
    std::vector<int> tema, subtema;
    std::vector<int> temaDeSubtema;

    std::vector<Partida> terminadas, noTerminadas;
    int partidasDescartadas = 0;  // con artículos que no existen en el grafo

    // Matriz de distancias oficial de SNAP (para validar nuestra BFS). Vacía si no se pide.
    std::vector<uint8_t> distanciasSnap;
};

// dir = carpeta con articles.tsv, links.tsv, categories.tsv, paths_*.tsv
Wikispeedia cargarWikispeedia(const std::string& dir, bool conPartidas = true, bool conMatrizSnap = false);
