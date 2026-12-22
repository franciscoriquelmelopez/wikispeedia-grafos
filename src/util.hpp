// util.hpp — Utilidades: JSON mínimo, generador aleatorio con semilla fija y cronómetro.
#pragma once
#include <chrono>
#include <cstdint>
#include <cstdio>
#include <fstream>
#include <string>
#include <vector>

// Semilla fija de todo el proyecto: dos ejecuciones dan los mismos resultados.
constexpr uint64_t SEMILLA = 20261222ULL;

// SplitMix64: generador sencillo y portable (std::uniform_int_distribution no
// garantiza los mismos números en todas las implementaciones de la STL).
struct Aleatorio {
    uint64_t s;
    explicit Aleatorio(uint64_t semilla = SEMILLA) : s(semilla) {}
    uint64_t siguiente() {
        uint64_t z = (s += 0x9E3779B97F4A7C15ULL);
        z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9ULL;
        z = (z ^ (z >> 27)) * 0x94D049BB133111EBULL;
        return z ^ (z >> 31);
    }
    int entero(int n) { return (int)(siguiente() % (uint64_t)n); }  // [0, n)
    template <class T>
    void barajar(std::vector<T>& v) {  // Fisher-Yates
        for (int i = (int)v.size() - 1; i > 0; --i) std::swap(v[i], v[entero(i + 1)]);
    }
};

struct Cronometro {
    std::chrono::steady_clock::time_point t0 = std::chrono::steady_clock::now();
    double segundos() const {
        return std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();
    }
};

// Escritor JSON en streaming. Uso: j.obj(); j.k("a").v(1); j.end();
class Json {
   public:
    explicit Json(const std::string& ruta);
    ~Json();
    Json& obj();
    Json& arr();
    Json& end();
    Json& k(const std::string& clave);
    Json& v(const std::string& s);
    Json& v(const char* s) { return v(std::string(s)); }
    Json& v(double x);
    Json& v(int x) { return entero((long long)x); }
    Json& v(long x) { return entero((long long)x); }
    Json& v(long long x) { return entero(x); }
    Json& v(size_t x) { return entero((long long)x); }
    Json& v(bool b);
    Json& nulo();
    template <class T>
    Json& lista(const std::vector<T>& xs) {
        arr();
        for (const auto& x : xs) v(x);
        return end();
    }

   private:
    Json& entero(long long x);
    void coma();
    std::ofstream f;
    std::vector<bool> primero;
    std::vector<bool> tipos;  // true = objeto, false = array
    bool trasClave = false;
};

std::string escaparJson(const std::string& s);
std::string formatoNumero(double x);  // "%.6g" o null si no es finito

// Decodifica nombres URL ("%C3%81ed%C3%A1n" -> "Áedán") y cambia '_' por ' '.
std::string decodificarUrl(const std::string& s, bool guionesAEspacios = true);

// Lee el argumento "--datos DIR" o devuelve el valor por defecto.
std::string argumento(int argc, char** argv, const std::string& nombre, const std::string& defecto);
