// Retratos en plantilla (stencil), como los carteles pegados en la calle.
// El número de cada uno se guarda en el progreso: no cambiar el orden.
(function () {
  const N = "#111", B = "#fff";
  const A = [
    { nombre: "Capucha", fondo: "#e4002b", pieza: "capucha", ojos: "abiertos" },
    { nombre: "Boina", fondo: "#ffe100", pieza: "boina", ojos: "abiertos" },
    { nombre: "Visera", fondo: "#00a0c6", pieza: "visera", ojos: "sombra" },
    { nombre: "Noir", fondo: "#d9d9d6", pieza: "fedora", ojos: "sombra" },
    { nombre: "Cascos", fondo: "#ff7a00", pieza: "cascos", ojos: "abiertos" },
    { nombre: "Gafas", fondo: "#ffe100", pieza: "bob", ojos: "gafas" },
    { nombre: "Gorro", fondo: "#e4002b", pieza: "gorro", ojos: "abiertos" },
    { nombre: "Bufanda", fondo: "#00a0c6", pieza: "bufanda", ojos: "abiertos" }
  ];
  const largo = `<path d="M29 40Q26 22 50 21Q74 22 71 40L76 82L64 86L60 50H40L36 86L24 82Z" fill="${N}"/>`;
  const flequillo = `<path d="M32 47Q30 25 51 24Q70 25 68 47Q64 37 55 33Q48 41 32 47Z" fill="${N}"/>`;
  const DETRAS = {
    capucha: `<path d="M50 9Q79 14 78 52L86 100H14L22 52Q21 14 50 9Z" fill="${N}"/>`,
    boina: `<path d="M30 38H70L73 68Q62 74 60 64H40Q38 74 27 68Z" fill="${N}"/>`,
    visera: `<path d="M30 34H70L72 50Q90 58 82 88Q77 76 66 66H34Z" fill="${N}"/>`,
    fedora: largo, cascos: largo, gorro: largo,
    bob: `<path d="M27 68Q22 20 50 18Q78 20 73 68L60 70H40Z" fill="${N}"/>`,
    bufanda: `<path d="M29 58Q24 22 50 19Q76 22 71 58Z" fill="${N}"/><circle cx="50" cy="14" r="9" fill="${N}"/>`
  };
  const DELANTE = {
    capucha: `<path d="M50 14Q72 18 71 52Q70 30 50 25Q30 30 29 52Q28 18 50 14Z" fill="${N}"/><path d="M35 45Q36 30 52 28Q45 40 35 45Z" fill="${N}"/>`,
    boina: `${flequillo}<path d="M25 31Q24 13 52 12Q80 14 77 27Q60 24 25 31Z" fill="${N}"/><path d="M50 13L53 6" stroke="${N}" stroke-width="3"/>`,
    visera: `<path d="M30 39Q29 15 50 15Q71 15 70 39Z" fill="${N}"/><path d="M29 37Q48 31 71 37L79 44Q50 38 27 45Z" fill="${N}"/><path d="M45 21h10v9h-10z" fill="${B}"/>`,
    fedora: `<path d="M32 32L36 12Q50 17 64 12L68 32Z" fill="${N}"/><path d="M33 27H67L68 32H32Z" fill="${B}"/><path d="M15 36Q50 26 85 36Q70 44 50 41Q30 44 15 36Z" fill="${N}"/>`,
    cascos: `${flequillo}<path d="M27 50Q22 15 50 14Q78 15 73 50" fill="none" stroke="${N}" stroke-width="5"/><rect x="21" y="43" width="11" height="20" rx="5" fill="${B}" stroke="${N}" stroke-width="3"/><rect x="68" y="43" width="11" height="20" rx="5" fill="${B}" stroke="${N}" stroke-width="3"/>`,
    bob: `<path d="M31 45V30Q50 20 69 30V45Q50 37 31 45Z" fill="${N}"/>`,
    gorro: `<path d="M30 38Q28 11 50 11Q72 11 70 38Z" fill="${N}"/><path d="M28 31H72V41H28Z" fill="${B}" stroke="${N}" stroke-width="2.5"/><path d="M36 32v8M43 32v8M50 32v8M57 32v8M64 32v8" stroke="${N}" stroke-width="2"/>`,
    bufanda: `${flequillo}<path d="M29 56Q50 64 71 55L74 78Q50 90 26 78Z" fill="${N}"/><path d="M33 64Q50 71 68 63M31 72Q50 80 70 71" stroke="${B}" stroke-width="2" fill="none"/>`
  };
  const OJOS = {
    abiertos: `<path d="M35 43L46 42M54 42L65 43" stroke="${N}" stroke-width="2.6"/><path d="M35 50Q40 45 46 50Q40 53 35 50ZM54 50Q60 45 65 50Q60 53 54 50Z" fill="${N}"/>`,
    sombra: `<path d="M31 40H69V48Q61 54 52 48H48Q39 54 31 48Z" fill="${N}"/>`,
    gafas: `<path d="M32 44H48V50Q40 60 33 51ZM52 44H68L67 51Q60 60 52 50Z" fill="${N}"/><path d="M46 46H54" stroke="${N}" stroke-width="3"/><path d="M36 47L41 47M56 47L61 47" stroke="${B}" stroke-width="2"/>`
  };
  // Disfraces de la Operación Monito y Pollito: van detrás o delante del retrato
  const oreja = x => `<circle cx="${x}" cy="42" r="15" fill="${N}" stroke="${B}" stroke-width="2"/><circle cx="${x}" cy="42" r="8.5" fill="#f2b27a"/>`;
  const OREJAS = { mono: oreja(17) + oreja(83) };
  const DISFRAZ = {
    mono: `<path d="M50 50C60 49 69 56 68 65C67 75 58 78 50 78C42 78 33 75 32 65C31 56 40 49 50 50Z" fill="#f2b27a" stroke="${N}" stroke-width="2.5"/><path d="M46 57v3M54 57v3" stroke="${N}" stroke-width="3" stroke-linecap="round"/><path d="M39 66Q50 75 61 66" fill="none" stroke="${N}" stroke-width="2.5" stroke-linecap="round"/>`,
    pollo: `<path d="M50 15Q36 10 37 1Q45 3 47 8Q46 0 51 -4Q56 0 54 8Q58 3 65 3Q64 11 50 15Z" fill="#ffe100" stroke="${N}" stroke-width="2.5" transform="translate(0 5)"/>
<path d="M22 58Q34 50 50 50Q66 50 78 58" fill="none" stroke="${N}" stroke-width="1.5"/><path d="M33 61Q50 46 67 61Q58 66 50 66Q42 66 33 61Z" fill="#ff7a00" stroke="${N}" stroke-width="2.5"/><path d="M38 64Q50 82 62 64Q56 67 50 67Q44 67 38 64Z" fill="#ff7a00" stroke="${N}" stroke-width="2.5"/>`
  };
  function svg(i, size, disfraz) {
    const a = A[((i | 0) % A.length + A.length) % A.length], z = size || 64;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${z}" height="${z}" role="img" aria-label="${a.nombre}">
<rect width="100" height="100" fill="${a.fondo}"/>${OREJAS[disfraz] || ""}${DETRAS[a.pieza]}
<path d="M12 100Q16 82 41 78H59Q84 82 88 100Z" fill="${N}"/>
<path d="M42 66H58V80L50 90L42 80Z" fill="${B}"/>
<path d="M32 34Q50 24 68 34L67 57Q63 73 50 77Q37 73 33 57Z" fill="${B}"/>
<path d="M68 34L67 57Q63 73 50 77Q59 66 60 54Q66 48 63 34Z" fill="${N}"/>
${OJOS[a.ojos]}
<path d="M51 47L54 59L48 60" fill="none" stroke="${N}" stroke-width="2"/>
<path d="M43 66Q47 63 50 65Q53 63 57 66Q50 71 43 66Z" fill="${N}"/>
${DELANTE[a.pieza]}${DISFRAZ[disfraz] || ""}</svg>`;
  }
  window.AVATARES = { lista: A, svg };
})();
