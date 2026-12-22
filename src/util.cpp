#include "util.hpp"

#include <cmath>
#include <stdexcept>

Json::Json(const std::string& ruta) : f(ruta) {
    if (!f) throw std::runtime_error("No se puede escribir " + ruta);
}
Json::~Json() { f << "\n"; }

void Json::coma() {
    if (trasClave) {
        trasClave = false;
        return;
    }
    if (!primero.empty()) {
        if (!primero.back()) f << ",";
        primero.back() = false;
    }
}

Json& Json::obj() {
    coma();
    f << "{";
    primero.push_back(true);
    tipos.push_back(true);
    return *this;
}
Json& Json::arr() {
    coma();
    f << "[";
    primero.push_back(true);
    tipos.push_back(false);
    return *this;
}
Json& Json::end() {
    f << (tipos.back() ? "}" : "]");
    tipos.pop_back();
    primero.pop_back();
    if (tipos.size() <= 1) f << "\n";  // un salto de línea por elemento de primer nivel
    return *this;
}
Json& Json::k(const std::string& clave) {
    coma();
    f << "\"" << escaparJson(clave) << "\":";
    trasClave = true;
    return *this;
}
Json& Json::v(const std::string& s) {
    coma();
    f << "\"" << escaparJson(s) << "\"";
    return *this;
}
Json& Json::v(double x) {
    coma();
    f << formatoNumero(x);
    return *this;
}
Json& Json::v(bool b) {
    coma();
    f << (b ? "true" : "false");
    return *this;
}
Json& Json::nulo() {
    coma();
    f << "null";
    return *this;
}
Json& Json::entero(long long x) {
    coma();
    f << x;
    return *this;
}

std::string escaparJson(const std::string& s) {
    std::string r;
    r.reserve(s.size() + 2);
    for (unsigned char c : s) {
        switch (c) {
            case '"': r += "\\\""; break;
            case '\\': r += "\\\\"; break;
            case '\n': r += "\\n"; break;
            case '\t': r += "\\t"; break;
            default:
                if (c < 0x20) {
                    char b[8];
                    std::snprintf(b, sizeof b, "\\u%04x", c);
                    r += b;
                } else {
                    r += (char)c;
                }
        }
    }
    return r;
}

std::string formatoNumero(double x) {
    if (!std::isfinite(x)) return "null";
    char b[32];
    std::snprintf(b, sizeof b, "%.6g", x);
    return b;
}

static int hex(char c) {
    if (c >= '0' && c <= '9') return c - '0';
    if (c >= 'a' && c <= 'f') return c - 'a' + 10;
    if (c >= 'A' && c <= 'F') return c - 'A' + 10;
    return -1;
}

std::string decodificarUrl(const std::string& s, bool guionesAEspacios) {
    std::string r;
    for (size_t i = 0; i < s.size(); ++i) {
        if (s[i] == '%' && i + 2 < s.size() && hex(s[i + 1]) >= 0 && hex(s[i + 2]) >= 0) {
            r += (char)(hex(s[i + 1]) * 16 + hex(s[i + 2]));
            i += 2;
        } else if (s[i] == '_' && guionesAEspacios) {
            r += ' ';
        } else {
            r += s[i];
        }
    }
    return r;
}

std::string argumento(int argc, char** argv, const std::string& nombre, const std::string& defecto) {
    for (int i = 1; i + 1 < argc; ++i)
        if (argv[i] == nombre) return argv[i + 1];
    return defecto;
}
