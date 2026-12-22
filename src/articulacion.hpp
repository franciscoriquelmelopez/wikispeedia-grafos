// articulacion.hpp — Puntos de articulación (apuntes: algoritmo con ndfs[] y bajo[]).
#pragma once
#include <vector>

#include "grafo.hpp"

struct ResultadoArticulacion {
    std::vector<int> puntos;      // nodos que son punto de articulación (orden creciente)
    std::vector<int> separados;   // separados[v] = nº de nodos que quedan aislados
                                  // del resto de su componente si se quita v
                                  // (suma de los subárboles de los hijos w con bajo[w] >= ndfs[v])
    std::vector<int> ndfs, bajo;  // etiquetas de la DFS
};

// G debe ser NO dirigido (usar Grafo::noDirigido()).
ResultadoArticulacion puntosArticulacion(const Grafo& G);
