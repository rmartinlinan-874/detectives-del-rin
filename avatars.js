// Avatares dibujados de detective (SVG). Cada uno es una combinación de piel, pelo, sombrero y abrigo.
(function () {
  const A = [
    { nombre: "Sherlock", fondo: "#f6d6a8", piel: "#f1c7a0", pelo: "#b5481f", peinado: "largo", sombrero: "cazador", somb: "#8a5a2b", abrigo: "#7a4b25", lupa: true },
    { nombre: "La Artista", fondo: "#e3d4f5", piel: "#e0b08a", pelo: "#2b1d16", peinado: "mono", sombrero: "boina", somb: "#6b2fa3", abrigo: "#3d2a6b", lupa: true },
    { nombre: "Gorra Azul", fondo: "#cfe6f7", piel: "#f5d2b5", pelo: "#e8c35a", peinado: "coleta", sombrero: "gorra", somb: "#1f5fa8", abrigo: "#d6452f", lupa: true },
    { nombre: "Misterio", fondo: "#d9d9d9", piel: "#c98d63", pelo: "#5a3520", peinado: "rizos", sombrero: "fedora", somb: "#222222", abrigo: "#3a3a3a", lupa: true },
    { nombre: "La Exploradora", fondo: "#d4ecd6", piel: "#8d5a3b", pelo: "#151515", peinado: "trenzas", sombrero: "cazador", somb: "#3f7a4a", abrigo: "#c49a3c", lupa: true },
    { nombre: "Gafas Listas", fondo: "#fbe2c8", piel: "#f3cfb0", pelo: "#c4561e", peinado: "corto", sombrero: "ninguno", somb: "#000", abrigo: "#1d6f6a", gafas: true, lupa: true },
    { nombre: "Pompón", fondo: "#fbd3d3", piel: "#f6d7bf", pelo: "#f0d27a", peinado: "largo", sombrero: "gorro", somb: "#c62828", abrigo: "#f2f2f2", lupa: true },
    { nombre: "Ninja del Rin", fondo: "#cde3e9", piel: "#a9744f", pelo: "#2a1a10", peinado: "corto", sombrero: "cinta", somb: "#12355b", abrigo: "#12355b", gafas: true, lupa: true }
  ];

  function pelo(a, capa) {
    const c = a.pelo;
    if (capa === "detras") {
      if (a.peinado === "largo") return `<path d="M27 44 Q24 72 30 84 L70 84 Q76 72 73 44 Z" fill="${c}"/>`;
      if (a.peinado === "trenzas") return `<rect x="24" y="50" width="9" height="30" rx="4.5" fill="${c}"/><rect x="67" y="50" width="9" height="30" rx="4.5" fill="${c}"/><circle cx="28.5" cy="82" r="4" fill="#d6452f"/><circle cx="71.5" cy="82" r="4" fill="#d6452f"/>`;
      if (a.peinado === "coleta") return `<path d="M70 40 Q86 50 78 72 Q74 60 68 52 Z" fill="${c}"/>`;
      if (a.peinado === "rizos") return `<circle cx="29" cy="52" r="8" fill="${c}"/><circle cx="71" cy="52" r="8" fill="${c}"/><circle cx="31" cy="63" r="7" fill="${c}"/><circle cx="69" cy="63" r="7" fill="${c}"/>`;
      return "";
    }
    // delante (flequillo)
    if (a.peinado === "mono") return `<circle cx="50" cy="20" r="9" fill="${c}"/><path d="M30 44 Q32 26 50 26 Q68 26 70 44 Q60 34 50 35 Q40 34 30 44Z" fill="${c}"/>`;
    if (a.peinado === "corto") return `<path d="M30 46 Q30 26 50 26 Q70 26 70 46 Q64 36 56 36 Q50 40 42 36 Q34 38 30 46Z" fill="${c}"/>`;
    return `<path d="M30 46 Q31 27 50 27 Q69 27 70 46 Q62 37 50 36 Q38 37 30 46Z" fill="${c}"/>`;
  }

  function sombrero(a) {
    const s = a.somb;
    switch (a.sombrero) {
      case "cazador": return `<path d="M28 36 Q30 18 50 17 Q70 18 72 36 Z" fill="${s}"/><path d="M24 37 Q50 30 76 37 Q50 42 24 37Z" fill="${s}" opacity=".85"/><path d="M33 26 L67 26" stroke="#0003" stroke-width="2"/><circle cx="50" cy="17" r="3" fill="${s}"/>`;
      case "boina": return `<ellipse cx="46" cy="28" rx="25" ry="9" fill="${s}"/><circle cx="46" cy="19" r="2.5" fill="${s}"/>`;
      case "gorra": return `<path d="M29 36 Q30 18 50 18 Q70 18 71 36 Z" fill="${s}"/><path d="M50 34 Q70 32 84 38 Q70 40 52 38Z" fill="${s}"/><circle cx="50" cy="18" r="2.5" fill="#fff"/>`;
      case "fedora": return `<rect x="31" y="18" width="38" height="16" rx="5" fill="${s}"/><rect x="31" y="28" width="38" height="4" fill="#b8860b"/><ellipse cx="50" cy="34" rx="28" ry="5" fill="${s}"/>`;
      case "gorro": return `<path d="M29 38 Q30 16 50 16 Q70 16 71 38 Z" fill="${s}"/><rect x="28" y="33" width="44" height="7" rx="3.5" fill="#fff"/><circle cx="50" cy="13" r="6" fill="#fff"/>`;
      case "cinta": return `<rect x="29" y="33" width="42" height="6" rx="3" fill="${s}"/><path d="M70 36 L80 32 L78 41Z" fill="${s}"/>`;
      default: return "";
    }
  }

  function svg(i, size) {
    const a = A[((i | 0) % A.length + A.length) % A.length];
    const sz = size || 64;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${sz}" height="${sz}" role="img" aria-label="Detective ${a.nombre}">
<circle cx="50" cy="50" r="50" fill="${a.fondo}"/>
${pelo(a, "detras")}
<path d="M20 100 Q22 74 50 72 Q78 74 80 100Z" fill="${a.abrigo}"/>
<path d="M50 72 L42 100 M50 72 L58 100" stroke="#0002" stroke-width="2"/>
<path d="M40 74 L50 84 L60 74" fill="#fff" opacity=".9"/>
<rect x="45" y="62" width="10" height="12" fill="${a.piel}"/>
<ellipse cx="50" cy="48" rx="20" ry="21" fill="${a.piel}"/>
${pelo(a, "delante")}
<circle cx="42.5" cy="50" r="2.6" fill="#222"/><circle cx="57.5" cy="50" r="2.6" fill="#222"/>
<circle cx="43.3" cy="49.2" r=".8" fill="#fff"/><circle cx="58.3" cy="49.2" r=".8" fill="#fff"/>
${a.gafas ? `<g fill="none" stroke="#222" stroke-width="1.8"><circle cx="42.5" cy="50" r="6"/><circle cx="57.5" cy="50" r="6"/><path d="M48.5 50 L51.5 50"/></g>` : ""}
<circle cx="36" cy="57" r="3.2" fill="#f28b82" opacity=".55"/><circle cx="64" cy="57" r="3.2" fill="#f28b82" opacity=".55"/>
<path d="M44 59 Q50 64 56 59" stroke="#7a3b2e" stroke-width="2" fill="none" stroke-linecap="round"/>
${sombrero(a)}
${a.lupa ? `<g transform="rotate(-30 78 78)"><rect x="75.5" y="80" width="5" height="16" rx="2.5" fill="#6b3e1d"/><circle cx="78" cy="74" r="10" fill="#bfe3ff" fill-opacity=".55" stroke="#c8961e" stroke-width="3.5"/><path d="M73 70 Q76 67 80 68" stroke="#fff" stroke-width="2" fill="none"/></g>` : ""}
</svg>`;
  }

  window.AVATARES = { lista: A, svg };
})();
