#!/usr/bin/env python3
"""Genera las gráficas con el estilo del Metro de Wikipedia, en SVG y PNG con fondo blanco.

Uso: python3 scripts/graficas.py resultados figuras
Solo lee resultados/*.json: no recalcula nada.

Estilo: líneas gruesas, estaciones circulares (relleno blanco y borde negro), etiquetas
directas y, además del color, un trazo distinto para cada serie (continuo, discontinuo,
punteado...) para que se distingan en blanco y negro.
"""
import json
import logging
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import matplotlib.ticker  # noqa: E402
import numpy as np  # noqa: E402

logging.getLogger("matplotlib.font_manager").setLevel(logging.ERROR)

TINTA, TINTA2, RAYA, PAPEL = "#1b1b19", "#5b5a55", "#d5cfc0", "#e9e4d8"
SENAL, AVISO = "#10284f", "#c62828"
# series: color + trazo (los mismos que la web)
VERDE, AZUL, NARANJA, MORADO, GRIS = "#2e7d32", "#0d47a1", "#ef6c00", "#6a1b9a", "#8f8c84"
CONTINUO, DISCONT, PUNTOS, RAYAPUNTO = "-", (0, (6, 2)), (0, (1.4, 1.8)), (0, (5, 2, 1.2, 2))
# líneas del metro (temas), en el orden de los temas del dataset
COLORES_TEMA = ["#c62828", "#0d47a1", "#ef6c00", "#6d4c41", "#2e7d32", "#f9a825", "#00838f", "#546e7a",
                "#ad1457", "#6a1b9a", "#c0ca33", "#4fc3f7", "#f48fb1", "#00bfa5", "#212121"]
NOMBRES_TEMA = {
    "History": "Historia", "Countries": "Países", "People": "Personas", "Business_Studies": "Economía",
    "Science": "Ciencia", "Everyday_life": "Vida cotidiana", "Geography": "Geografía",
    "Design_and_Technology": "Tecnología", "Music": "Música", "IT": "Informática",
    "Language_and_literature": "Lengua y literatura", "Religion": "Religión", "Art": "Arte",
    "Citizenship": "Ciudadanía", "Mathematics": "Matemáticas",
}

plt.rcParams.update({
    "font.family": ["DejaVu Sans Condensed", "DejaVu Sans"],
    "figure.dpi": 110, "savefig.dpi": 150, "savefig.bbox": "tight",
    "figure.facecolor": "white", "savefig.facecolor": "white", "axes.facecolor": "white",
    "svg.fonttype": "path", "svg.hashsalt": "metro-wikipedia",  # SVG iguales en cada ejecución
    "font.size": 11, "axes.titlesize": 14, "axes.titleweight": "bold", "axes.titlelocation": "left",
    "axes.edgecolor": TINTA, "axes.linewidth": 1.6, "axes.labelcolor": TINTA, "text.color": TINTA,
    "xtick.color": TINTA2, "ytick.color": TINTA2,
    "axes.grid": True, "grid.color": PAPEL, "grid.linewidth": 1,
    "axes.spines.top": False, "axes.spines.right": False, "axes.axisbelow": True,
    "legend.frameon": False, "lines.linewidth": 5, "lines.solid_capstyle": "round",
})
ESTACION = dict(marker="o", ms=9, mfc="white", mec=TINTA, mew=2.4)


def cargar(res, nombre):
    with open(res / nombre, encoding="utf-8") as f:
        return json.load(f)


def guardar(fig, out, nombre):
    fig.savefig(out / f"{nombre}.svg", metadata={"Date": None})
    fig.savefig(out / f"{nombre}.png")
    plt.close(fig)
    print(f"  figuras/{nombre}.svg y .png")


def titulo(ax, t):
    ax.set_title(t.upper(), pad=14)


def linea(ax, x, y, color, trazo, nombre=None, estaciones=True, **kw):
    ax.plot(x, y, color=color, linestyle=trazo, label=nombre, zorder=2, **kw)
    if estaciones:
        ax.plot(x, y, linestyle="none", zorder=3, **ESTACION)


def etiqueta_final(ax, x, y, texto, color=TINTA, dy=0):
    ax.annotate(texto, (x, y), textcoords="offset points", xytext=(10, dy), va="center", fontsize=11,
                fontweight="bold", color=color)


def tema(nombre, temas):
    i = temas.index(nombre)
    return i + 1, NOMBRES_TEMA.get(nombre, nombre), COLORES_TEMA[i % len(COLORES_TEMA)]


# ------------------------------------------------------------------------ gráficas
def grados(f1, out):
    fig, ax = plt.subplots(figsize=(7.5, 4.6))
    for clave, color, nombre, marca in [("histograma_grado_entrada", AZUL, "enlaces de entrada", "o"),
                                        ("histograma_grado_salida", NARANJA, "enlaces de salida", "s")]:
        h = np.array(f1[clave])
        g = np.nonzero(h)[0]
        g = g[g > 0]
        ax.loglog(g, h[g], marca, ms=5, color=color, alpha=0.8, label=nombre, markeredgewidth=0)
    ax.set_xlabel("enlaces de la estación")
    ax.set_ylabel("número de estaciones")
    titulo(ax, "Pocas estaciones concentran muchos enlaces")
    ax.legend(loc="upper right")
    guardar(fig, out, "grados")


def distancias(f1, out):
    h = np.array(f1["histograma_distancias"], dtype=float)
    total = h.sum() + f1["pares_inalcanzables"]
    fig, ax = plt.subplots(figsize=(7.5, 4.4))
    x = np.arange(1, len(h))
    vals = list(100 * h[1:] / total) + [100 * f1["pares_inalcanzables"] / total]
    xs = list(x) + [len(h)]
    ax.bar(xs[:-1], vals[:-1], color=SENAL, width=0.72)
    ax.bar([xs[-1]], [vals[-1]], color="white", edgecolor=TINTA, hatch="///", width=0.72, linewidth=1.5)
    for xi, v in zip(xs, vals):
        if v >= 0.5:
            ax.text(xi, v + 0.9, f"{v:.1f}%", ha="center", fontsize=10, color=TINTA, fontweight="bold")
    ax.set_xticks(xs, [str(i) for i in x] + ["sin\ncamino"])
    ax.set_xlabel("paradas del camino más corto")
    ax.set_ylabel("% de pares de estaciones")
    ax.grid(axis="x", visible=False)
    titulo(ax, f"Media {f1['distancia_media']:.2f} paradas; el viaje más largo, {f1['diametro']}")
    guardar(fig, out, "distancias")


SERIES_T = [("bfs", "BFS", VERDE, CONTINUO), ("dijkstra_monticulo", "Dijkstra (montículo)", AZUL, DISCONT),
            ("floyd", "Floyd", NARANJA, PUNTOS), ("dijkstra_v2", "Dijkstra O(V²) (apuntes)", MORADO, RAYAPUNTO)]


def tiempos(t2, out):
    filas = t2["filas"]
    fig, ax = plt.subplots(figsize=(8, 5))
    finales = []
    for clave, nombre, color, trazo in SERIES_T:
        pts = [(f["nodos"], f[clave]) for f in filas if f[clave] > 0]
        xs, ys = zip(*pts)
        linea(ax, xs, ys, color, trazo)
        finales.append([xs[-1], ys[-1], f"{nombre}  {ys[-1]:.2f} s", color])
    ax.set_xscale("log")
    ax.set_yscale("log")
    # etiquetas directas separadas en vertical (en escala log)
    finales.sort(key=lambda f: f[1])
    for i in range(1, len(finales)):
        if finales[i][1] / finales[i - 1][1] < 1.9:
            finales[i][1] = finales[i - 1][1] * 1.9
    for x, y, t, c in finales:
        ax.annotate(t, (x, y), textcoords="offset points", xytext=(12, 0), va="center", fontsize=10,
                    fontweight="bold", color=TINTA)
    ax.xaxis.set_minor_formatter(matplotlib.ticker.NullFormatter())
    ax.set_xticks([f["nodos"] for f in filas], [str(f["nodos"]) for f in filas])
    ax.set_xlim(filas[0]["nodos"] * 0.85, filas[-1]["nodos"] * 3.2)
    ax.set_ylim(top=max(f[1] for f in finales) * 2.5)  # que quepan las etiquetas de arriba
    ax.set_xlabel("estaciones de la red")
    ax.set_ylabel("segundos (distancias entre todos los pares)")
    titulo(ax, "Carrera de trenes: tiempo según el tamaño")
    guardar(fig, out, "tiempos")


def temas(f3, out):
    nombres = [NOMBRES_TEMA.get(t, t) for t in f3["temas"]]
    M = np.array(f3["distancia_entre_temas"])
    fig, ax = plt.subplots(figsize=(9, 7.6))
    im = ax.imshow(M, cmap="Blues_r", vmin=M.min(), vmax=M.max())
    etq = [f"{i + 1} {n}" for i, n in enumerate(nombres)]
    ax.set_xticks(range(len(nombres)), etq, rotation=55, ha="right")
    ax.set_yticks(range(len(nombres)), etq)
    ax.grid(False)
    for i in range(len(nombres)):
        for j in range(len(nombres)):
            ax.text(j, i, f"{M[i, j]:.1f}", ha="center", va="center", fontsize=8,
                    color="white" if M[i, j] < (M.min() + M.max()) / 2 else TINTA)
    ax.set_xlabel("línea de destino")
    ax.set_ylabel("línea de origen")
    titulo(ax, "Paradas de media entre las estaciones de cada línea")
    fig.colorbar(im, ax=ax, shrink=0.7, label="paradas")
    guardar(fig, out, "temas")


def jugadores(f3, out):
    j = f3["jugadores"]
    por = [p for p in j["por_distancia_optima"] if p["terminadas"] > 0]
    d = [p["optimo"] for p in por]
    fig, axs = plt.subplots(1, 2, figsize=(12, 4.6))
    ax = axs[0]
    linea(ax, d, [p["clics_medios"] for p in por], NARANJA, DISCONT)
    linea(ax, d, d, SENAL, CONTINUO)
    etiqueta_final(ax, d[-1], por[-1]["clics_medios"], "personas (media)")
    etiqueta_final(ax, d[-1], d[-1], "tren exprés (BFS)")
    ax.set_xlim(0.6, d[-1] + 2.2)
    ax.set_xlabel("paradas del camino más corto")
    ax.set_ylabel("clics")
    titulo(ax, "La gente hace el doble de paradas")
    ax = axs[1]
    todas = [p for p in j["por_distancia_optima"] if p["terminadas"] + p["no_terminadas"] >= 100]
    ax.barh([str(p["optimo"]) for p in todas], [100 * p["tasa_exito"] for p in todas], color=SENAL, height=0.62)
    for i, p in enumerate(todas):
        ax.text(100 * p["tasa_exito"] + 1.5, i, f"{100 * p['tasa_exito']:.0f}%", va="center", fontsize=10, fontweight="bold")
    ax.invert_yaxis()
    ax.set_xlim(0, 110)
    ax.grid(axis="y", visible=False)
    ax.set_ylabel("paradas del camino más corto")
    ax.set_xlabel("% que llega al destino")
    titulo(ax, "Cuanto más lejos, más se bajan")
    guardar(fig, out, "jugadores")

    h = np.array(j["histograma_clics_extra"], dtype=float)
    fig, ax = plt.subplots(figsize=(7.5, 4.2))
    ax.bar(range(len(h)), 100 * h / h.sum(), color=SENAL, width=0.75)
    ax.set_xticks(range(0, len(h), 2), [str(i) if i < len(h) - 1 else f"{i}+" for i in range(0, len(h), 2)])
    ax.grid(axis="x", visible=False)
    ax.set_xlabel("clics de más respecto al óptimo")
    ax.set_ylabel("% de partidas terminadas")
    titulo(ax, f"Solo el {100 * j['fraccion_optimas']:.0f}% sigue el camino más corto")
    guardar(fig, out, "clics_extra")


def estrategia(f3, out):
    datos = f3["jugadores"]["estrategia_por_posicion"]
    fig, axs = plt.subplots(1, 2, figsize=(12, 4.6))
    estilos = [(SENAL, CONTINUO), (NARANJA, DISCONT), (VERDE, PUNTOS), (MORADO, RAYAPUNTO), (GRIS, (0, (3, 3)))]
    for e, (c, t) in zip(datos, estilos):
        x = np.linspace(0, 1, e["clics"] + 1)
        linea(axs[0], x, e["grado_entrada_medio"], c, t, f"{e['clics']} clics ({e['partidas']} partidas)", lw=3.5)
        linea(axs[1], x, e["distancia_restante_media"], c, t, f"{e['clics']} clics", lw=3.5)
    titulo(axs[0], "Primero se sube a un intercambiador…")
    axs[0].set_ylabel("enlaces de entrada medios")
    titulo(axs[1], "…y desde allí se baja al destino")
    axs[1].set_ylabel("paradas que faltan")
    for ax in axs:
        ax.set_xlabel("avance del viaje (0 = origen, 1 = destino)")
    axs[0].legend(fontsize=9, loc="upper right")
    guardar(fig, out, "estrategia")


def enlaces(f4, out):
    conj = [("voraz_atajos", "voraz: atajos"), ("voraz_eficiencia", "voraz: eficiencia"),
            ("hubs", "entre los más conectados"), ("azar", "al azar")]
    fig, axs = plt.subplots(1, 2, figsize=(12, 4.2))
    nombres = [c[1] for c in conj]
    v1 = [-f4[c[0]]["cambio_distancia_media"] for c in conj]
    v2 = [100 * f4[c[0]]["ganancia_eficiencia_relativa"] for c in conj]
    for ax, vals, tit, fmt in [(axs[0], v1, "Paradas menos de media", "{:.4f}"),
                               (axs[1], v2, "Eficiencia global (+%)", "{:.3f}%")]:
        colores = [SENAL, SENAL, GRIS, GRIS]
        ax.barh(nombres, vals, color=colores, height=0.6, hatch=[None, "//", None, ".."], edgecolor="white")
        for i, v in enumerate(vals):
            ax.text(v, i, "  " + fmt.format(v), va="center", fontsize=10, fontweight="bold")
        titulo(ax, tit)
        ax.invert_yaxis()
        ax.grid(axis="y", visible=False)
        ax.set_xlim(0, max(vals) * 1.35)
        ax.xaxis.set_major_locator(matplotlib.ticker.MaxNLocator(4))
    fig.suptitle(f"10 obras nuevas (distancia media de partida {f4['base']['distancia_media']:.3f})".upper(),
                 fontweight="bold", x=0.01, ha="left", y=1.05)
    guardar(fig, out, "enlaces")


def robustez(f5, out):
    r = f5["robustez"]
    k = [x["borrados"] for x in r]
    fig, axs = plt.subplots(1, 2, figsize=(12, 4.4))
    for ax, clave, f, tit, yl in [(axs[0], "distancia_media", 1, "Sin intercambiadores los viajes se alargan", "paradas de media"),
                                  (axs[1], "fraccion_alcanzable", 100, "…y algunos dejan de existir", "% de pares con camino")]:
        h = [f * x[f"hubs_{clave}"] for x in r]
        a = [f * x[f"azar_{clave}"] for x in r]
        linea(ax, k, h, NARANJA, CONTINUO)
        linea(ax, k, a, SENAL, DISCONT)
        etiqueta_final(ax, k[-1], h[-1], "cerrar los más conectados")
        etiqueta_final(ax, k[-1], a[-1], "cerrar al azar")
        ax.set_xlim(-15, k[-1] * 1.55)
        ax.set_xlabel("estaciones cerradas")
        ax.set_ylabel(yl)
        titulo(ax, tit)
    guardar(fig, out, "robustez")


def disposicion_metro(n, aristas):
    """Árbol en capas a los dos lados de su centro (mismo método que la web, pantalla 7).
    Devuelve posiciones y, para cada arista, el trazado recta-45°-recta."""
    ady = {i: [] for i in range(n)}
    for a, b in aristas:
        ady[a].append(b)
        ady[b].append(a)

    def dist(r):
        d, cola = {r: 0}, [r]
        for v in cola:
            for w in ady[v]:
                if w not in d:
                    d[w] = d[v] + 1
                    cola.append(w)
        return d

    raiz = min(range(n), key=lambda v: (max(dist(v).values()), -len(ady[v]), v))
    padre, hijos, prof, orden = {raiz: raiz}, {i: [] for i in range(n)}, {raiz: 0}, [raiz]
    for v in orden:
        for w in ady[v]:
            if w not in padre:
                padre[w], prof[w] = v, prof[v] + 1
                hijos[v].append(w)
                orden.append(w)
    tam = {v: 1 for v in range(n)}
    for v in reversed(orden[1:]):
        tam[padre[v]] += tam[v]
    for v in hijos:
        hijos[v].sort(key=lambda w: -tam[w])
    lado, sd, si = {}, 0, 0
    for h in hijos[raiz]:
        if sd <= si:
            lado[h], sd = 1, sd + tam[h]
        else:
            lado[h], si = -1, si + tam[h]
    for v in orden[1:]:
        if padre[v] != raiz:
            lado[v] = lado[padre[v]]
    da, db = 1.7, 1.25
    pa, pb = {raiz: 0.0}, {raiz: 0.0}
    for l in (1, -1):
        hojas = [v for v in orden[1:] if lado[v] == l and not hijos[v]]
        slot = [0]

        def colocar(v):
            pa[v] = l * prof[v] * da
            if not hijos[v]:
                pb[v] = (slot[0] - (len(hojas) - 1) / 2) * db
                slot[0] += 1
                return
            for w in hijos[v]:
                colocar(w)
            pb[v] = pb[hijos[v][0]]

        for h in hijos[raiz]:
            if lado[h] == l:
                colocar(h)
    via = {}
    for v in orden[1:]:
        u = padre[v]
        a0, b0, a1, b1 = pa[u], pb[u], pa[v], pb[v]
        sa, dbv, margen = np.sign(a1 - a0), b1 - b0, 0.15
        diag = min(abs(dbv), abs(a1 - a0) - margen)
        if abs(dbv) <= abs(a1 - a0) - margen:
            am = a1 - sa * (margen + diag)
            pts = [(a0, b0), (am, b0), (am + sa * diag, b1), (a1, b1)]
        else:
            bm = b1 - np.sign(dbv) * diag
            pts = [(a0, b0), (a0, bm), (a0 + sa * diag, b1), (a1, b1)]
        via[(min(u, v), max(u, v))] = pts
    return {v: (pa[v], -pb[v]) for v in range(n)}, {k: [(x, -y) for x, y in p] for k, p in via.items()}


def kruskal(f5, temas_orden, out):
    for clave, fich, tit in [("kruskal_temas", "kruskal_temas", "distancia bruta"),
                             ("kruskal_temas_corregido", "kruskal_temas_corregido", "distancia corregida")]:
        k = f5[clave]
        nodos = k["nodos"]
        ar = [(e["a"], e["b"]) for e in k["aristas_arbol"]]
        grado = [0] * len(nodos)
        for a, b in ar:
            grado[a] += 1
            grado[b] += 1
        estrella = max(grado) == len(nodos) - 1
        if estrella:  # todas las vías salen de una estación: radios a 45°, en dos anillos
            c = grado.index(max(grado))
            otros = [i for i in range(len(nodos)) if i != c]
            pos = {c: (0.0, 0.0)}
            via = {}
            for j, v in enumerate(otros):
                ang = np.pi / 2 - (j % 8) * np.pi / 4 - (np.pi / 8 if j >= 8 else 0)
                r = 2.2 if j < 8 else 4.0
                pos[v] = (r * np.cos(ang), r * np.sin(ang))
                via[(min(c, v), max(c, v))] = [(0.0, 0.0), pos[v]]
        else:
            pos, via = disposicion_metro(len(nodos), ar)
        xs_ = [p[0] for p in pos.values()]
        ys_ = [p[1] for p in pos.values()]
        ancho, alto = max(xs_) - min(xs_) + 3.5, max(ys_) - min(ys_) + 2.4
        fig, ax = plt.subplots(figsize=(13, min(9, 13 * alto / ancho + 1.6)))
        for e in k["aristas_arbol"]:
            pts = via[(min(e["a"], e["b"]), max(e["a"], e["b"]))]
            xs, ys = zip(*pts)
            ax.plot(xs, ys, color=TINTA, lw=7, solid_joinstyle="round", zorder=1)
        maxa = max(nd["articulos"] for nd in nodos)
        for i, nd in enumerate(nodos):
            x, y = pos[i]
            num, nombre, color = tema(nd["nombre"], temas_orden)
            ax.scatter([x], [y], s=260 + 900 * (nd["articulos"] / maxa) ** 0.5, color="white", edgecolors=color,
                       linewidths=4.5, zorder=2)
            ax.text(x, y, str(num), ha="center", va="center", fontsize=9, fontweight="bold", zorder=3)
            if estrella:
                izq = x < -0.01 or (abs(x) < 0.01 and y == 0)
                dy = 0.5 if (abs(x) < 0.01 and y == 0) else 0
                ax.text(x + (-0.4 if izq else 0.4), y + dy, nombre, ha="right" if izq else "left", va="center",
                        fontsize=11, fontweight="bold", zorder=4,
                        bbox=dict(boxstyle="square,pad=0.15", fc="white", ec="none"))
            else:
                ax.text(x + 0.15, y + 0.32, nombre, ha="left", va="bottom", fontsize=11, fontweight="bold",
                        rotation=30, rotation_mode="anchor", zorder=4,
                        bbox=dict(boxstyle="square,pad=0.1", fc="white", ec="none", alpha=0.9))
        # pesos en una tabla aparte, en el orden en que Kruskal acepta las vías
        nom = lambda i: tema(nodos[i]["nombre"], temas_orden)[1]
        lineas = [f"{nom(e['a'])} – {nom(e['b'])}  {e['peso']:.3f}" for e in sorted(k["aristas_arbol"], key=lambda e: e["peso"])]
        mitad = (len(lineas) + 1) // 2
        for col, trozo in enumerate((lineas[:mitad], lineas[mitad:])):
            ax.text(0.02 + 0.5 * col, -0.04, ("Vías, en orden de Kruskal\n" if col == 0 else "\n") + "\n".join(trozo),
                    transform=ax.transAxes, va="top", ha="left", fontsize=10, color=TINTA, linespacing=1.5)
        ax.set_axis_off()
        ax.set_aspect("equal")
        ax.margins(0.08, 0.36 if not estrella else 0.08)
        titulo(ax, f"Plano de la red: Kruskal entre temas ({tit}, coste {k['coste_kruskal']:.4f})")
        guardar(fig, out, fich)


def main():
    res = Path(sys.argv[1] if len(sys.argv) > 1 else "resultados")
    out = Path(sys.argv[2] if len(sys.argv) > 2 else "figuras")
    out.mkdir(parents=True, exist_ok=True)
    for viejo in out.glob("*.png"):  # las versiones anteriores, solo PNG
        viejo.unlink()
    f1, f3, f4, f5 = (cargar(res, f"fase{i}.json") for i in (1, 3, 4, 5))
    t2 = cargar(res, "tiempos_fase2.json")
    print("Generando gráficas (SVG y PNG):")
    grados(f1, out)
    distancias(f1, out)
    tiempos(t2, out)
    temas(f3, out)
    jugadores(f3, out)
    estrategia(f3, out)
    enlaces(f4, out)
    robustez(f5, out)
    kruskal(f5, f3["temas"], out)


if __name__ == "__main__":
    main()
