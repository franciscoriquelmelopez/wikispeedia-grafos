#!/usr/bin/env python3
"""Empaqueta para la web lo que generan los programas en C++.

Uso: python3 scripts/preparar_web.py resultados web/datos

- web/datos/datos.js: todos los JSON de resultados en `window.DATOS`, más los fragmentos
  de C++ que muestra "Cómo funciona" (extraídos de src/, así nunca se desincronizan).
  Es un script clásico: la web funciona sin servidor y sin conexión.
- web/datos/figuras/: las gráficas.
No calcula ningún resultado.
"""
import json
import re
import shutil
import sys
from pathlib import Path

res = Path(sys.argv[1] if len(sys.argv) > 1 else "resultados")
dst = Path(sys.argv[2] if len(sys.argv) > 2 else "web/datos")
dst.mkdir(parents=True, exist_ok=True)

FICHEROS = {
    "fase1": "fase1.json", "fase2": "fase2.json", "fase3": "fase3.json", "fase4": "fase4.json",
    "fase5": "fase5.json", "tiempos1": "tiempos_fase1.json", "tiempos2": "tiempos_fase2.json", "grafo": "web/grafo.json",
    "partidas": "web/partidas.json", "arregla": "web/arregla.json", "facil": "web/facil.json",
}

# (clave, fichero, comienzo de la firma) de cada fragmento de C++
FRAGMENTOS = [
    ("bfs", "src/recorridos.cpp", "ResultadoBFS bfs("),
    ("dijkstra", "src/caminos.cpp", "ResultadoDijkstra dijkstraMonticulo("),
    ("dijkstra_v2", "src/caminos.cpp", "ResultadoDijkstra dijkstra("),
    ("floyd", "src/caminos.cpp", "ResultadoFloyd floyd("),
    ("scc_numerar", "src/recorridos.cpp", "static void dfsNumerar("),
    ("scc_asignar", "src/recorridos.cpp", "static void dfsAsignar("),
    ("scc", "src/recorridos.cpp", "int componentesFuertementeConexas("),
    ("articulacion", "src/articulacion.cpp", "void dfsArt("),
    ("kruskal", "src/arbol_expansion.cpp", "std::vector<AristaPeso> kruskal("),
    ("union_find", "src/arbol_expansion.cpp", "int UnionFind::find("),
    ("obras", "src/fase4.cpp", "static Metricas medirConUna("),
]


def extraer(fichero, firma):
    """Devuelve la función que empieza en `firma`, contando llaves."""
    texto = Path(fichero).read_text(encoding="utf-8")
    i = texto.find(firma)
    if i < 0:
        raise SystemExit(f"No encuentro '{firma}' en {fichero}")
    # incluye los comentarios // inmediatamente anteriores
    lineas_antes = texto[:i].split("\n")
    comentarios = []
    for linea in reversed(lineas_antes[:-1]):
        if linea.strip().startswith("//"):
            comentarios.insert(0, linea)
        else:
            break
    j = texto.index("{", i)
    nivel = 0
    for k in range(j, len(texto)):
        if texto[k] == "{":
            nivel += 1
        elif texto[k] == "}":
            nivel -= 1
            if nivel == 0:
                break
    linea = texto[:i].count("\n") + 1
    codigo = "\n".join(comentarios + [texto[i:k + 1]]) if comentarios else texto[i:k + 1]
    return {"fichero": fichero, "linea": linea, "codigo": codigo}


datos = {clave: json.loads((res / f).read_text(encoding="utf-8")) for clave, f in FICHEROS.items()}
datos["codigo"] = {clave: extraer(f, firma) for clave, f, firma in FRAGMENTOS}
js = "// Generado por scripts/preparar_web.py a partir de resultados/ (C++). No editar.\n"
js += "window.DATOS = " + json.dumps(datos, ensure_ascii=False, separators=(",", ":")) + ";\n"
(dst / "datos.js").write_text(js, encoding="utf-8")

copiadas = 0
figs = Path("figuras")
if figs.is_dir():
    (dst / "figuras").mkdir(exist_ok=True)
    for f in sorted(figs.glob("*.png")) + sorted(figs.glob("*.svg")):
        shutil.copy2(f, dst / "figuras" / f.name)
        copiadas += 1
tam = (dst / "datos.js").stat().st_size / 1e6
print(f"web/datos/datos.js: {len(FICHEROS)} resultados y {len(FRAGMENTOS)} fragmentos de C++ ({tam:.1f} MB); {copiadas} gráficas")
