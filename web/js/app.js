// app.js — Enrutado entre pantallas, plano de navegación y botón de pausa.
(function () {
  "use strict";
  if (!window.DATOS) { document.getElementById("sinDatos").classList.remove("oculto"); return; }
  const M = window.Metro;
  const P = window.Pantallas || [];
  const main = document.getElementById("main");
  M.rellenarLista();

  // cada pantalla: { id, num, titulo, corto, alg, montar(section) }
  P.forEach((p) => {
    const s = document.createElement("section");
    s.className = "pantalla";
    s.id = "p-" + p.id;
    s.setAttribute("aria-labelledby", "t-" + p.id);
    main.appendChild(s);
    p.seccion = s;
  });
  document.getElementById("nav").innerHTML = P.map((p) =>
    `<li><a href="#${p.id}" data-id="${p.id}"><i aria-hidden="true"></i>${p.corto}</a></li>`).join("");

  const montadas = new Set();
  function ir() {
    const id = (location.hash || "#inicio").slice(1).split("?")[0];
    const p = P.find((x) => x.id === id) || P[0];
    P.forEach((x) => x.seccion.classList.toggle("activa", x === p));
    document.querySelectorAll("#nav a").forEach((a) => (a.dataset.id === p.id ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    document.querySelector(`#nav a[data-id="${p.id}"]`).scrollIntoView({ block: "nearest", inline: "center" });
    if (!montadas.has(p.id)) { montadas.add(p.id); p.montar(p.seccion); }
    if (p.alMostrar) p.alMostrar();
    window.scrollTo(0, 0);
    document.title = p.id === "inicio" ? "El Metro de Wikipedia" : `${p.titulo} · El Metro de Wikipedia`;
  }
  window.addEventListener("hashchange", ir);
  document.getElementById("btnPausa").addEventListener("click", () => M.setPausa(!M.estaPausado()));
  document.addEventListener("keydown", (e) => {
    if (e.key === " " && e.target === document.body) { e.preventDefault(); M.setPausa(!M.estaPausado()); }
  });
  ir();
})();
