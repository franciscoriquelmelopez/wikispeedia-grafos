# Navegabilidad de Wikipedia con Wikispeedia (SNAP) — AED1, tema 4
#   make todo      descarga, compila, prueba, experimenta y genera gráficas y web
#   make web       sirve la web en local y la abre en el navegador
#   make publicar  hace público el repositorio y activa GitHub Pages (NO se ejecuta en 'todo')

CXX      ?= g++
CXXFLAGS ?= -std=c++17 -O3 -Wall -Wextra -pedantic
PYTHON   ?= python3
PUERTO   ?= 8000

DATOS_URL := https://snap.stanford.edu/data/wikispeedia/wikispeedia_paths-and-graph.tar.gz
DATOS_DIR := data/wikispeedia_paths-and-graph
DATOS_OK  := $(DATOS_DIR)/links.tsv

LIB_SRC := src/grafo.cpp src/recorridos.cpp src/caminos.cpp src/articulacion.cpp \
           src/arbol_expansion.cpp src/util.cpp src/wikispeedia.cpp
LIB_OBJ := $(LIB_SRC:src/%.cpp=build/%.o)
FASES   := fase1 fase2 fase3 fase4 fase5
BINS    := $(FASES:%=bin/%) bin/test_algoritmos bin/test_dataset

.PHONY: todo datos compilar pruebas pruebas-web experimentos graficas web-datos web demo publicar \
        reproducible capturas limpiar $(FASES)
.NOTPARALLEL:  # los pasos de 'todo' van en orden

todo: datos compilar pruebas experimentos pruebas-web graficas web-datos
	@echo "== make todo: terminado. Resultados en resultados/, gráficas en figuras/, web en web/"

# ------------------------------------------------------------------ datos
datos: $(DATOS_OK)
$(DATOS_OK):
	mkdir -p data
	curl -fsSL -o data/wikispeedia.tar.gz $(DATOS_URL)
	tar xzf data/wikispeedia.tar.gz -C data
	touch $@

# -------------------------------------------------------------- compilar
compilar: $(BINS)
build/%.o: src/%.cpp src/*.hpp
	@mkdir -p build
	$(CXX) $(CXXFLAGS) -c $< -o $@
bin/fase%: src/fase%.cpp $(LIB_OBJ) src/*.hpp
	@mkdir -p bin
	$(CXX) $(CXXFLAGS) $< $(LIB_OBJ) -o $@
bin/test_%: tests/test_%.cpp $(LIB_OBJ) src/*.hpp
	@mkdir -p bin
	$(CXX) $(CXXFLAGS) $< $(LIB_OBJ) -o $@

# ---------------------------------------------------------------- pruebas
pruebas: bin/test_algoritmos bin/test_dataset $(DATOS_OK)
	./bin/test_algoritmos
	./bin/test_dataset --datos $(DATOS_DIR)

# Lo que la web recalcula en JavaScript debe coincidir con lo que dio el C++.
pruebas-web:
	node tests/web/test_web.js resultados

# ------------------------------------------------------------ experimentos
experimentos: $(FASES)
$(FASES): %: bin/% $(DATOS_OK)
	@mkdir -p resultados
	./bin/$@ --datos $(DATOS_DIR) --salida resultados

graficas:
	$(PYTHON) scripts/graficas.py resultados figuras

web-datos:
	$(PYTHON) scripts/preparar_web.py resultados web/datos

# Sirve la web; si aún no hay datos para ella, primero ejecuta 'make todo'.
web:
	@test -f web/datos/datos.js || $(MAKE) todo
	@echo "Abriendo http://localhost:$(PUERTO)/ (Ctrl+C para parar)"
	@(sleep 1; xdg-open http://localhost:$(PUERTO)/ >/dev/null 2>&1 || open http://localhost:$(PUERTO)/ >/dev/null 2>&1 || true) &
	cd web && $(PYTHON) -m http.server $(PUERTO)

# Visita guiada de unos dos minutos por las ocho pantallas (avanza sola; espacio = pausa).
demo:
	@test -f web/datos/datos.js || $(MAKE) todo
	@echo "Visita guiada en http://localhost:$(PUERTO)/?demo#inicio (Ctrl+C para parar)"
	@(sleep 1; xdg-open "http://localhost:$(PUERTO)/?demo#inicio" >/dev/null 2>&1 || open "http://localhost:$(PUERTO)/?demo#inicio" >/dev/null 2>&1 || true) &
	cd web && $(PYTHON) -m http.server $(PUERTO)

# Ejecuta los experimentos dos veces y comprueba que todo coincide salvo los tiempos.
reproducible: compilar $(DATOS_OK)
	@A=$$(mktemp -d) && B=$$(mktemp -d) && \
	for f in $(FASES); do ./bin/$$f --datos $(DATOS_DIR) --salida $$A > /dev/null && \
	                      ./bin/$$f --datos $(DATOS_DIR) --salida $$B > /dev/null || exit 1; done && \
	diff -r -x 'tiempos*' $$A $$B && diff -r -x 'tiempos*' -x web $$A resultados && \
	echo "Reproducible: dos ejecuciones idénticas entre sí y con resultados/ (salvo tiempos)"; \
	r=$$?; rm -rf $$A $$B; exit $$r

# Capturas de la web para el README (necesita firefox)
capturas: web-datos
	./scripts/capturas.sh

publicar:
	./scripts/publicar.sh

limpiar:
	rm -rf build bin web/datos
