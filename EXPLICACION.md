# Explicación de los algoritmos

Aquí tenemos cada algoritmo explicado: qué hace, dónde está en el código, su orden y unas
cuantas preguntas que nos pueden hacer, con la respuesta. *n = |V|* (artículos) y *m = |E|* (enlaces). En
Wikispeedia n = 4604 y m = 119 882.

---

## 0. Representación: listas de adyacencia

Qué hace. `ady[u]` es un vector con los nodos a los que sale un enlace desde `u`
(apuntes, "Listas de adyacencia"). Para los nodos entrantes se construye el grafo
traspuesto. `GrafoPonderado` guarda pares (nodo, peso).

Dónde. `src/grafo.hpp` / `src/grafo.cpp`: `Grafo`, `traspuesto()`, `noDirigido()`,
`inducido()`.

Orden. Memoria O(n + m). Recorrer los vecinos de `u`: O(grado(u)). Saber si existe
(u,v): O(grado(u)).

1. ¿Por qué listas y no matriz? Con n = 4604 la matriz tendría 21 millones de casillas
   para 120 000 enlaces (densidad 0,6%). Las listas ocupan O(n + m) y los recorridos pasan
   a ser O(n + m) en vez de O(n²).
2. ¿Cuándo conviene la matriz? En grafos densos o cuando se pregunta mucho "¿existe
   (u,v)?", que es O(1). Floyd y Prim de los apuntes usan matriz.
3. ¿Cómo se obtienen los nodos entrantes? Con listas es ineficiente (recorrer todo);
   se construye una vez el traspuesto en O(n + m) (`traspuesto()`).
4. ¿Cómo se cuentan las aristas? Sumando los tamaños de las listas: O(n)
   (`numAristas()`).
5. ¿Y en un grafo no dirigido? Cada arista se guarda dos veces, (u,v) y (v,u).
   `noDirigido()` además elimina duplicados y lazos.

---

## 1. Recorrido en anchura (BFS)

Qué hace. Desde un origen `s` visita los nodos por niveles con una cola FIFO. En un
grafo sin pesos, el nivel en que se descubre un nodo es su distancia mínima a `s`, y el
array de padres da el camino. Ejecutado desde los n nodos da las distancias entre todos
los pares.

Dónde. `src/recorridos.cpp`: `bfs()` (distancias y padres), `bfsFila()` (versión que
escribe una fila de bytes), `bfsTodosLosPares()`, `caminoDesdePadres()`. Se usa en todas
las fases; en la web, `bfs()` de `web/app.js` hace lo mismo para las consultas.

Orden. O(n + m) por origen; O(n·(n + m)) para todos los pares (alrededor de 1 s aquí).

1. ¿Por qué BFS da el camino más corto y DFS no? BFS saca los nodos de la cola en orden
   no decreciente de distancia: cuando descubre un nodo por primera vez lo hace por el
   camino con menos aristas. DFS profundiza sin ese orden.
2. ¿Cuándo marcas como visitado, al meter o al sacar de la cola? Al meter. Si se marca
   al sacar, un nodo puede entrar varias veces en la cola.
3. ¿Cómo comprobaste que está bien? `tests/test_dataset.cpp` compara las 21 196 816
   distancias con la matriz que publica SNAP: 0 diferencias.
4. ¿Por qué una matriz de `uint8_t`? Las distancias son ≤ 9, y n² bytes son 21 MB en
   lugar de 85 MB con `int`. 255 representa "inalcanzable".
5. ¿Qué tipos de arcos de no árbol aparecen? En dirigidos, de cruce y de retroceso; en
   no dirigidos, solo de cruce (apuntes).

---

## 2. Recorrido en profundidad (DFS)

Qué hace. Avanza lo más profundo posible antes de retroceder. Es la base de las
componentes fuertemente conexas, la detección de ciclos, el orden topológico y los puntos
de articulación.

Dónde. `src/recorridos.cpp`: `dfs()` / `dfsGrafo()`; variantes en
`componentesFuertementeConexas()`, `ciclosDirigidoAux()`, `dfsTopo()` y
`src/articulacion.cpp`.

Orden. O(n + m).

1. ¿Recursivo o con pila? Recursivo, como en los apuntes. La profundidad máxima es n
   (4604), que cabe en la pila por defecto; con millones de nodos habría que usar una pila
   explícita.
2. ¿El recorrido es único? No: depende del nodo inicial y del orden de los vecinos.
   Aquí las listas están ordenadas por id, así que el resultado es determinista.
3. ¿Qué es el bosque de expansión en profundidad? Los nodos con las aristas por las
   que se descubre cada nodo nuevo.
4. ¿Cómo detecta ciclos en un dirigido? Con estados 0/1/2: encontrar un vecino en
   estado 1 (en proceso) es un arco de retroceso, luego hay ciclo (`tieneCicloDirigido()`).
5. ¿Y en un no dirigido? Llevando el padre: un vecino visitado que no es el padre
   cierra un ciclo.

---

## 3. Componentes conexas (BFS_comp)

Qué hace. Cada BFS lanzada desde un nodo no visitado recorre una componente. Sobre la
versión no dirigida de un grafo dirigido da las componentes débilmente conexas.

Dónde. `src/recorridos.cpp`: `componentesConexas()`. Fase 1 (14 componentes débiles; la
mayor con 4589 artículos) y fase 5 (algoritmo trivial de articulación).

Orden. O(n + m).

1. ¿Sirve con DFS? Sí, igual de bien.
2. ¿Qué es una componente débilmente conexa? Una componente del grafo si se ignora la
   dirección de los enlaces.
3. ¿Por qué no sirve para las fuertemente conexas? Desde un nodo se alcanzan nodos
   que no pueden volver; el resultado depende del origen (ejemplo de los apuntes).
4. ¿Cuántas componentes débiles hay y qué significan? 14; la mayor tiene 4589
   artículos y la segunda 3 (artículos tipo *Directdebit* que solo se enlazan entre sí).
5. ¿Alternativa sin recorridos? Union-Find uniendo los extremos de cada arista:
   O(m·α(n)).

---

## 4. Componentes fuertemente conexas (dos DFS, apuntes "Tarjan")

Qué hace. Los apuntes lo presentan como "algoritmo de Tarjan: idea principal": (1) DFS
sobre G numerando los nodos por orden de finalización; (2) construir el grafo invertido;
(3) DFS sobre el invertido en orden decreciente de numeración: cada árbol es una
componente. Este procedimiento de dos DFS se conoce en la bibliografía como algoritmo de
Kosaraju; el algoritmo de Tarjan propiamente dicho usa una sola DFS con `low-link`.
Después se construye el grafo reducido.

Dónde. `src/recorridos.cpp`: `componentesFuertementeConexas()` (`dfsNumerar`,
`dfsAsignar`), `grafoReducido()`. Fase 1.

Orden. O(n + m): dos DFS y la construcción del traspuesto.

1. ¿Por qué funciona? El nodo que termina el último está en una componente "fuente"
   del grafo reducido. En el traspuesto, desde él solo se alcanza su propia componente; al
   marcarla, el siguiente en orden repite el argumento.
2. ¿Qué resultado da en Wikipedia? 531 componentes: una gigante de 4051 artículos y
   512 de un solo artículo (casi todos sin enlaces de entrada).
3. ¿Cómo lo comprobaste? Con fuerza bruta en 30 grafos aleatorios: u y v están en la
   misma componente si y solo si hay camino u→v y v→u (`pruebaSccAleatorio`).
4. ¿Qué propiedad tiene el grafo reducido? Siempre es un DAG; el programa lo comprueba
   con la detección de ciclos (`grafo_reducido_es_dag: true`).
5. ¿Diferencia con el Tarjan "de verdad"? Tarjan hace una sola DFS con `ndfs` y `low`
   y una pila (parecido a los puntos de articulación) y no necesita el traspuesto; ambos
   son O(n + m).

---

## 5. Orden topológico (DFS)

Qué hace. En un DAG, ordena los nodos de modo que toda arista va hacia delante: es el
orden inverso de finalización de la DFS.

Dónde. `src/recorridos.cpp`: `ordenTopologico()`. Se prueba en
`tests/test_algoritmos.cpp`; sirve para el grafo reducido.

Orden. O(n + m).

1. ¿Por qué el orden inverso de finalización? Si hay arista u→v, v termina antes que u
   (o ya había terminado), luego u queda delante.
2. ¿Qué pasa si hay ciclos? No existe orden topológico; la DFS daría un orden sin
   sentido. Hay que comprobar antes que es un DAG.
3. ¿Alternativa? El algoritmo de Kahn: ir quitando nodos con grado de entrada 0 (cola).
   Además detecta ciclos si quedan nodos sin quitar.
4. ¿Es único? No; puede haber muchos órdenes válidos.
5. ¿Aplicaciones? Dependencias de tareas, compilación, backpropagation.

---

## 6. Dijkstra (versión de los apuntes, O(V²))

Qué hace. Caminos mínimos desde un origen con pesos no negativos. En cada una de las
n iteraciones escoge el nodo no visitado con menor distancia provisional (búsqueda
lineal), lo marca y relaja sus vecinos. Arrays `D`, `P` y `T` como en los apuntes.

Dónde. `src/caminos.cpp`: `dijkstra()`, `caminoDijkstra()`. Fase 2 (comparación de
tiempos y comprobación con BFS).

Orden. O(n² + m) con listas de adyacencia = O(n²). Para todos los pares, O(n³).

1. ¿Por qué no admite pesos negativos? Se basa en que el nodo escogido ya tiene su
   distancia definitiva; un peso negativo posterior podría mejorarla. Para eso está
   Bellman-Ford o Floyd.
2. ¿Cómo se recupera el camino? Con el array de padres `P`, desde el destino hasta que
   `v == P[v]` (el origen).
3. ¿Por qué en tu tabla es el más lento? n búsquedas lineales de O(n) por origen: con
   2000 nodos y todos los orígenes son 8·10⁹ pasos, unas dos veces el tiempo de Floyd,
   que hace el mismo número de pasos pero más simples.
4. ¿Con pesos 1 qué da? Lo mismo que BFS; el programa lo comprueba en todos los tamaños.
5. ¿Cuándo es mejor esta versión que la del montículo? En grafos densos (m ≈ n²): el
   montículo añade un log n por arista y la búsqueda lineal deja de ser el cuello de botella.

---

## 7. Dijkstra con montículo

Qué hace. La optimización que mencionan los apuntes ("usando estructuras adecuadas"):
una cola de prioridad (`std::priority_queue`) con entradas (distancia, nodo). Se usa
inserción perezosa: las entradas obsoletas se ignoran al sacarlas.

Dónde. `src/caminos.cpp`: `dijkstraMonticulo()`. Fase 2 (tiempos y "camino más fácil"
con peso `log2(1 + grado de salida)`).

Orden. O((n + m) log n).

1. ¿Por qué inserción perezosa? `std::priority_queue` no permite disminuir una clave;
   se inserta otra entrada y se descarta la vieja comprobando `T[v]`. El montículo crece
   hasta O(m) entradas, lo que sigue siendo O(m log n).
2. ¿Cuánto mejora aquí? Con 2000 nodos y todos los pares, más de 10 veces más rápido
   que la versión O(V²) (ver `resultados/tiempos_fase2.json`).
3. ¿Y con un montículo de Fibonacci? O(m + n log n), pero en la práctica las
   constantes lo hacen más lento que el binario.
4. ¿Qué es el "camino más fácil"? Peso = bits para elegir el enlace en una página con
   g enlaces, `log2(1+g)`. Sale casi igual de corto (3,20 frente a 3,18 clics) con un 7%
   menos de bits: pasa por páginas con menos enlaces.
5. ¿Cómo evitas errores de redondeo con `double`? Las comparaciones con pesos unidad
   son exactas (enteros pequeños). Con pesos reales las pruebas comparan con una
   tolerancia de 10⁻⁹.

---

## 8. Floyd (y Warshall)

Qué hace. Distancias entre todos los pares por programación dinámica:
`D[i][j] = min(D[i][j], D[i][k] + D[k][j])` para k = 1..n. Con la matriz `P` (el k
intermedio) se recupera el camino recursivamente (`camino(i, j)` de los apuntes). Warshall
es la versión booleana: cierre transitivo.

Dónde. `src/caminos.cpp`: `floyd()`, `caminoFloyd()`, `warshall()`. Fase 2 y pruebas.

Orden. O(n³) en tiempo, O(n²) en memoria.

1. ¿Por qué basta una sola matriz y no D₀..Dₙ? En el paso k, la fila y la columna k no
   cambian (D[i][k] + D[k][k] = D[i][k]), así que actualizar en el sitio da el mismo
   resultado.
2. ¿Admite pesos negativos? Sí, pero no ciclos negativos; un D[i][i] < 0 al final los
   delata.
3. ¿Por qué el `if (dik == INF) continue`? Si i no llega a k, la fila i no puede
   mejorar en ese paso; ahorra mucho en grafos poco conexos y no cambia el resultado.
4. ¿Por qué no lo ejecutaste con los 4604 nodos? 4604³ ≈ 10¹¹ pasos (más de un minuto)
   y la matriz de `double` y la de padres ocuparían 250 MB. BFS da lo mismo en un segundo.
5. ¿En qué gana Floyd a n Dijkstra? En grafos densos, con pesos negativos, o por
   simplicidad: tres bucles sin estructuras auxiliares y acceso a memoria secuencial.

---

## 9. Puntos de articulación (ndfs / bajo)

Qué hace. En un grafo no dirigido, encuentra los nodos cuya eliminación desconecta su
componente. DFS numerando `ndfs[v]`; al terminar cada llamada,
`bajo[v] = min(ndfs[v], ndfs[z] de arcos de retroceso, bajo[hijos])`. La raíz es punto de
articulación si tiene 2 o más hijos; otro nodo, si tiene un hijo w con
`bajo[w] >= ndfs[v]`. Además se suma el tamaño de esos subárboles: los artículos que
quedarían separados.

Dónde. `src/articulacion.cpp`: `puntosArticulacion()`, `dfsArt()`. Fase 5.

Orden. O(n + m).

1. ¿Qué significa `bajo[w] >= ndfs[v]`? Que desde el subárbol de w no se puede subir
   por encima de v sin pasar por v: v es el único paso.
2. ¿Por qué la raíz es un caso aparte? No tiene antecesores; solo separa algo si tiene
   al menos dos subárboles en el árbol DFS.
3. ¿Cómo lo comprobaste? Con el algoritmo trivial de los apuntes (quitar cada nodo y
   contar componentes con BFS_comp) en 40 grafos aleatorios y, en Wikipedia, en los 15
   principales (`comprobacion_algoritmo_trivial: true`).
4. ¿Qué sale en Wikipedia? Solo 14 puntos (0,3%), que aíslan 16 artículos en total. La
   red es muy redundante frente a la caída de un artículo; en cambio, borrar 400 hubs
   sube la distancia media de 3,20 a 4,25.
5. ¿Y las aristas puente? Misma DFS con `bajo[w] > ndfs[v]` (estricto) para la arista
   (v, w).

---

## 10. Union-Find

Qué hace. Mantiene conjuntos disjuntos con `find` (representante) y `unir`. Con
compresión de caminos y unión por rango.

Dónde. `src/arbol_expansion.cpp`: `UnionFind`. Lo usa Kruskal.

Orden. O(α(n)) amortizado por operación (prácticamente constante).

1. ¿Para qué lo usa Kruskal? Para saber en O(α(n)) si una arista une dos árboles
   distintos o cerraría un ciclo.
2. ¿Qué es la compresión de caminos? Al buscar el representante, se acortan los
   punteros de los nodos recorridos (aquí "por mitades": `padre[x] = padre[padre[x]]`).
3. ¿Y la unión por rango? Se cuelga el árbol más bajo del más alto para que la altura
   crezca como mucho logarítmicamente.
4. ¿Qué es α(n)? La inversa de la función de Ackermann; es ≤ 4 para cualquier tamaño
   práctico.
5. ¿Y sin optimizaciones? Un árbol degenerado en lista: O(n) por `find`.

---

## 11. Kruskal

Qué hace. Árbol de expansión mínimo: ordena las aristas por peso y añade la más
barata que no forme ciclo (Union-Find). Aquí los nodos son los 15 temas (o los 105
subtemas) y el peso es la distancia media simétrica entre sus artículos, en dos versiones:
cruda y corregida por centralidad (doble centrado:
`d'(A,B) = d(A,B) − dSalida(A) − dEntrada(B) + dGlobal`). Los empates se rompen por
(u, v) para que el resultado sea determinista.

Dónde. `src/arbol_expansion.cpp`: `kruskal()`; pesos en `src/fase5.cpp`:
`distanciaGrupos()`.

Orden. O(m log m) por la ordenación (aquí m = 105 o 5460 aristas).

1. ¿Por qué es correcto (propiedad del corte)? La arista más barata que cruza
   cualquier corte pertenece a algún árbol mínimo; Kruskal siempre añade una así.
2. ¿Funciona con pesos negativos? Sí: solo compara pesos. La versión corregida los tiene.
3. ¿Por qué corregir por centralidad? Con la distancia cruda, *Countries* está cerca de
   todo y el árbol sale en estrella. Restando la centralidad aparecen afinidades reales
   (*IT–Mathematics*, rama de humanidades).
4. ¿Cómo comprobaste el coste? Con Prim sobre la misma matriz: mismo coste en las cuatro
   versiones, y en 30 grafos completos aleatorios en las pruebas.
5. ¿Es único el árbol? Solo si todos los pesos son distintos; si hay empates puede haber
   varios con el mismo coste.

---

## 12. Prim

Qué hace. Árbol de expansión mínimo creciendo desde un nodo con los arrays `key`,
`parent` e `inMST` y matriz de adyacencia (apuntes). Se usa para verificar Kruskal.

Dónde. `src/arbol_expansion.cpp`: `prim()`.

Orden. O(n²) con matriz.

1. ¿Prim o Kruskal? Prim O(n²) para grafos densos; Kruskal O(m log m) para dispersos.
   Aquí el grafo de temas es completo, así que Prim encaja bien.
2. ¿En qué se parece a Dijkstra? Misma estructura; Prim usa `key[v]` = peso de una
   arista y Dijkstra la distancia acumulada desde el origen.
3. ¿Y si el grafo no es conexo? Para cuando la menor `key` es infinito; da el árbol de
   la componente del nodo inicial.
4. ¿Con montículo? O(m log n).
5. ¿Por qué da el mismo coste que Kruskal aunque las aristas cambien? Todos los árboles
   mínimos tienen el mismo coste; con empates pueden diferir las aristas.

---

## 13. Búsqueda voraz de enlaces nuevos (fase 4)

Qué hace. Elige 10 enlaces nuevos uno a uno. Si se añade u→v,
`d'(i,j) = min(d(i,j), d(i,u) + 1 + d(v,j))`. En cada paso se estima la ganancia de unos
4500 candidatos (u entre los 30 artículos más fáciles de alcanzar, v entre 150 difíciles
de alcanzar o que alcanzan bien al resto) con 300 orígenes de muestra; se añade el mejor y
se recalculan todas las distancias con n BFS. Dos criterios: atajos (suma de
distancias, u y v en la componente gigante) y eficiencia global (media de 1/d, que
premia también hacer alcanzable lo que no lo era). Las cifras publicadas son exactas.
Todo se calcula con enteros (`L/d` con L = mcm(1..20)) para que dé lo mismo en cualquier
máquina.

Dónde. `src/fase4.cpp`: `busquedaVoraz()`, `medir()`, `medirConUna()`.

Orden. Por paso: O(C·S·n) para evaluar C candidatos con S orígenes, más O(n·(n + m))
de las BFS. Unos 25–30 s por criterio.

1. ¿Por qué voraz y no la mejor combinación de 10? Hay unos 2·10⁷ enlaces posibles;
   las combinaciones de 10 son inabordables. La ganancia tiene rendimientos decrecientes y
   el voraz es la aproximación habitual.
2. ¿Por qué estimar con una muestra? La ganancia exacta de un candidato cuesta O(n²)
   (21 millones de pares); con 300 orígenes cuesta 15 veces menos, y el ranking apenas
   cambia. Tras elegir, la ganancia se calcula exacta.
3. ¿Por qué los enlaces salen de *United States*? Es el artículo al que se llega antes
   desde cualquier sitio; un atajo desde ahí lo aprovechan casi todos los caminos.
4. ¿Qué conclusión sale? Los atajos voraces reducen la distancia media 44 veces más que
   10 enlaces al azar y 23 veces más que 10 entre hubs, que ya están a 2 clics entre sí.
5. ¿Por qué dos criterios? La distancia media solo vale entre pares con camino; la
   eficiencia (1/∞ = 0) también cuenta los pares que pasan a tener camino. Con ella los 10
   enlaces van a artículos sin enlaces de entrada (82 502 pares nuevos).

---

## 14. La web: qué recalcula y cómo se comprueba

La web (El Metro de Wikipedia) dibuja casi todo a partir de los resultados del C++, que
`scripts/preparar_web.py` junta en `web/datos/datos.js`. Lo que es interactivo (cualquier
origen y destino, cualquier estación cerrada, tus propias obras) no puede salir
precalculado, así que `web/js/nucleo.js` repite en JavaScript una parte de los algoritmos.
`tests/web/test_web.js` (`make pruebas-web`, dentro de `make todo`) comprueba que coincide
con el C++.

| Pantalla | Qué calcula la web | Se compara con |
|---|---|---|
| 1 Ruta exprés, portada | `bfs()` desde el origen, niveles de la onda, camino | histograma de distancias, pares sin camino, diámetro y camino del diámetro de `fase1.json` |
| 2 Ruta tranquila | `dijkstraFacil()`: Dijkstra con montículo, peso log₂(1 + salidas) | coste y paradas de 2000 pares de `facil.json` (fase 2) |
| 3 Billete solo de ida | `soloIda()`: gigante, entrada, salida o suelta según el BFS directo y el traspuesto | tamaños de la «pajarita» de `fase1.json` |
| 6 Estación cerrada | `cerrar()`: componentes del grafo no dirigido sin esa estación | estaciones aisladas de los puntos principales y número de puntos (14) de `fase5.json` |
| 7 Plano de la red | `kruskalPasos()`: Kruskal paso a paso con Union-Find (unión por rango) | aristas y coste de los dos árboles de `fase5.json` |
| 5 Ministro | `evaluarObras()`: el mismo `min(d, d(i,u)+1+d(v,j))` con 150 orígenes de muestra | efecto exacto de cada enlace del C++; la estimación se desvía menos de un 5 % (voraz) y de un 30 % (al azar) y mantiene el orden voraz > hubs > azar |

Las pantallas 4 (partidas) y 8 (tiempos) no recalculan nada: muestran `partidas.json` y
`tiempos_fase2.json`. Los tiempos son del ordenador en que se ejecutó `make todo`.

Por qué no dibuja los 4604 nodos. Un dibujo así es una mancha. Cada pantalla enseña
lo que el algoritmo mira en ese momento: el camino, los niveles de la onda con una muestra
de estaciones por nivel, los vecinos de la estación cerrada o las 15 líneas.

1. ¿Por qué repetir algoritmos en JavaScript si ya están en C++? Para que la web
   responda a lo que elige quien la usa sin servidor. A cambio, hay que probar que da lo
   mismo: si las pruebas fallan, `make todo` se detiene.
2. ¿Por qué Dijkstra con montículo y no la versión O(V²) en la web? Es la que se mide
   más rápida en la carrera (pantalla 8) y la que usa `fase2` para `facil.json`; los
   desempates (por número de nodo) son los mismos que en el C++.
3. ¿Por qué la estimación de las obras no es exacta? La exacta necesita 4604 BFS por
   cada propuesta (0,73 s en C++ según la fase 2, sin contar el JavaScript). Con 150 orígenes
   se hacen 30 veces menos BFS y la prueba acota el error. La web compara tu estimación con las cifras exactas del C++.
4. ¿Qué es `?captura`, `?ejemplo` y `?demo`? `captura` quita las animaciones (igual que
   «reducir movimiento» del sistema); `ejemplo` deja la pantalla con el ejemplo de la
   visita hecho, para las capturas; `demo` es la visita guiada de `make demo`.
5. ¿Cómo se distinguen las líneas sin depender del color? Cada línea lleva su número
   dentro de la estación y su nombre al lado, y en las gráficas cada serie tiene un trazo
   distinto (continuo, discontinuo, punteado), además del color.
