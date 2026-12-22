# Cómo de navegable es Wikipedia: Wikispeedia con grafos en C++

Actividad del tema 4 de Algoritmos y Estructuras de Datos I, curso 26/27.
Francisco Riquelme López y Alessio Ginorella Coco, grupo 3.2.

## De qué va

En el juego Wikispeedia te dan un artículo de Wikipedia y tienes que llegar a otro
pulsando solo enlaces. Los artículos son nodos y los enlaces aristas dirigidas, así que es
un problema de grafos. Con el grafo y unas 76 000 partidas de gente real lo hemos dividido
en cinco fases:

1. Cómo de conectada está Wikipedia: distancias entre todos los pares con BFS y
   componentes fuertemente conexas.
2. Comparar BFS, Dijkstra y Floyd midiendo tiempos.
3. Qué temas están lejos entre sí y cómo juega la gente comparado con el óptimo.
4. Qué 10 enlaces nuevos acortarían más los caminos.
5. Puntos de articulación, robustez y Kruskal entre temas.

El núcleo está en C++17 sin librerías de grafos, con listas de adyacencia y los algoritmos
como en los apuntes. Python solo se usa para las gráficas. También hay una web, El Metro de
Wikipedia, donde los artículos son estaciones y los temas líneas de metro.

## Qué hace falta

- `g++` con C++17 y `make`
- `curl` y `tar` para bajar el dataset
- Python 3 con `matplotlib` y `numpy` para las gráficas (`pip install -r requirements.txt`)
- Node.js para las pruebas de la web

## Cómo se usa

```bash
make todo
```

Baja el dataset, compila, pasa las pruebas, ejecuta las cinco fases y saca las gráficas y
los datos de la web. Tarda unos 2 minutos.

```bash
make web
```

Abre la web en `http://localhost:8000`. Con `make demo` se hace una visita guiada de unos
dos minutos.

Otras cosas que se pueden hacer:

| Comando | Qué hace |
|---|---|
| `make pruebas` | pruebas de los algoritmos y comparación con la matriz de SNAP |
| `make pruebas-web` | comprueba que la web da lo mismo que el C++ |
| `make graficas` | saca las gráficas en `figuras/` |
| `make fase1` … `make fase5` | ejecuta una sola fase |
| `make reproducible` | ejecuta todo dos veces y comprueba que sale lo mismo |

La semilla aleatoria es fija, así que siempre salen los mismos resultados menos los
tiempos.

## Resultados

Todas las cifras salen de `resultados/*.json`.

### Fase 1: estructura del grafo

Hay 4604 artículos y 119 882 enlaces. Nuestro BFS da exactamente la misma matriz de
distancias que la de SNAP. La distancia media es 3,20 clics y el diámetro 9, y el 12,3% de
los pares no tiene camino. Hay 531 componentes fuertemente conexas, pero una tiene 4051
artículos, el 88%. El más enlazado es United States, con 1551 enlaces de entrada.

![Distancias](figuras/distancias.png)

### Fase 2: BFS, Dijkstra y Floyd

Los cuatro métodos dan las mismas distancias. Tiempos para todos los pares:

| Nodos | Aristas | BFS | Dijkstra montículo | Dijkstra apuntes | Floyd |
|---:|---:|---:|---:|---:|---:|
| 1000 | 13 731 | 0,03 s | 0,11 s | 0,87 s | 0,34 s |
| 2000 | 48 319 | 0,14 s | 0,58 s | 6,88 s | 3,53 s |
| 4604 | 119 882 | 0,73 s | 3,40 s | — | — |

Al doblar los nodos Floyd y el Dijkstra de los apuntes tardan unas 8 veces más, como dice
la teoría. Sin pesos BFS es lo más rápido con diferencia.

![Tiempos](figuras/tiempos.png)

También buscamos el camino más fácil con Dijkstra, dando más peso a los artículos con
muchos enlaces. Sale casi con los mismos clics pero un 7% más fácil.

### Fase 3: temas y jugadores

El tema más fácil de alcanzar es Countries y el más difícil IT. La gente hace 5,76 clics de
media cuando bastaban 2,85, y solo el 20% va por un camino óptimo. Lo más curioso es que la
gente primero salta a un artículo muy conectado y desde ahí baja al destino.

![Jugadores](figuras/jugadores.png)
![Estrategia](figuras/estrategia.png)

### Fase 4: los 10 enlaces que más acortan los caminos

| 10 enlaces | Distancia media | Eficiencia | Pares nuevos con camino |
|---|---:|---:|---:|
| Sin cambios | 3,2025 | 0,2941 | — |
| Voraz por atajos | 3,1864 | +0,29% | 0 |
| Voraz por eficiencia | 3,1968 | +0,54% | 82 502 |
| Entre los más conectados | 3,2018 | +0,02% | 0 |
| Al azar | 3,2022 | +0,007% | 0 |

Los enlaces del voraz mejoran unas 44 veces más que poner 10 al azar. Todos salen de United
States hacia artículos lejanos.

![Enlaces](figuras/enlaces.png)

### Fase 5: puntos débiles y mapa de temas

Solo hay 14 puntos de articulación y entre todos dejan aislados a 16 artículos. Wikipedia
aguanta bien que se borren artículos al azar, pero si quitas los 400 más enlazados la
distancia media sube de 3,20 a 4,25. Con Kruskal entre temas, corrigiendo un poco las
distancias, salen grupos como IT con Mathematics o una rama de humanidades.

![Kruskal](figuras/kruskal_temas_corregido.png)

## Dataset

Wikispeedia de SNAP: <https://snap.stanford.edu/data/wikispeedia.html>. No está en el
repositorio, `make datos` lo descarga.

- Robert West y Jure Leskovec. Human Wayfinding in Information Networks. WWW 2012.
- Robert West, Joelle Pineau y Doina Precup. Wikispeedia: An Online Game for Inferring
  Semantic Distances between Concepts. IJCAI 2009.

## Uso de la IA

Usamos IA generativa como ayuda. Con ella hemos hecho y entendido el código en C++ de los
algoritmos, partiendo del pseudocódigo de los apuntes, las pruebas, los scripts de Python de
las gráficas y la web. También la usamos como ayuda para redactar y revisar la
documentación. El tema, el dataset y las preguntas los decidimos nosotros. Para no fiarnos a ciegas lo comprobamos todo con pruebas, por ejemplo
comparando nuestro BFS con la matriz oficial de SNAP, y en `EXPLICACION.md` tenemos cada
algoritmo explicado para entenderlo bien.
