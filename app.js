import { crearStore, guardarFotoLocal, leerFotoLocal, FIREBASE_CONFIG } from "./sync.js";

const G = window.GYM, AV = window.AVATARES;
const PIN_PAPA = "2912";
const RADIO_CERCA = 200; // metros
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const NOMBRES = { irene: "Irene", julia: "Julia", papa: "Papá" };
const MI_NIVEL = { irene: "Experta", julia: "Exploradora" };

// ---------- Índice de retos ----------
const RETOS = {};
G.lugares.forEach(l => l.retos.forEach(r => RETOS[r.id] = { r, sec: "lugar", lugar: l }));
G.comodines.forEach(g => g.retos.forEach(r => RETOS[r.id] = { r, sec: "comodines", grupo: g.grupo }));
G.viaje.forEach(g => g.retos.forEach(r => RETOS[r.id] = { r, sec: "viaje", grupo: g.grupo }));
const TOTAL = Object.values(RETOS).reduce((s, x) => s + x.r.c, 0);

// ---------- Perfil de este móvil ----------
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let perfil = lsGet("gym.perfil", null); // { quien }
let vistos = lsGet("gym.vistos", {});  // hitos ya mostrados en este móvil

// ---------- Estado compartido ----------
let S = null, store = null;
store = crearStore(st => { S = st; alCambiar(); }, (s, n) => pintarSync(s, n));

const cfg = () => Object.assign({ umbral: G.umbral, premioTitulo: "", premioMensaje: "", abrirPredicciones: false }, S.config.general || {});
const hecho = id => S.hechos[id];
const monedas = () => Object.keys(S.hechos).reduce((s, id) => s + (RETOS[id] ? RETOS[id].r.c : 0), 0);
const avatarDe = q => (S.jugadoras[q] && S.jugadoras[q].avatar != null) ? S.jugadoras[q].avatar : (q === "irene" ? 0 : 2);
const av = (q, size) => q === "papa" ? papaSVG(size) : AV.svg(avatarDe(q), size);
function papaSVG(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size || 64}" height="${size || 64}"><circle cx="50" cy="50" r="50" fill="#12355b"/><text x="50" y="64" text-anchor="middle" font-size="40" font-family="Baloo 2, sans-serif" font-weight="800" fill="#f2b705">P</text></svg>`;
}

// ---------- Utilidades ----------
function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 2600); }
function vibrar(p) { try { navigator.vibrate && navigator.vibrate(p); } catch {} }
function hora(ts) { try { return new Date(ts).toLocaleString("es-ES", { weekday: "short", hour: "2-digit", minute: "2-digit" }); } catch { return ""; } }
function distM(a, b) {
  const R = 6371000, r = x => x * Math.PI / 180;
  const dLat = r(b[0] - a[0]), dLng = r(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const fmtDist = m => m == null ? "" : m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace(".", ",")} km`;
const andando = m => m == null ? "" : `${Math.max(1, Math.round(m / 75))} min andando`;
const rutaURL = p => `https://www.google.com/maps/dir/?api=1&destination=${p[0]},${p[1]}&travelmode=walking`;
const ICO_ALTAVOZ = `<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9H3Zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4Zm-2.5-9v2.1a7 7 0 0 1 0 13.8V21a9 9 0 0 0 0-18Z"/></svg>`;

function hablar(t) {
  try {
    const sp = window.speechSynthesis; if (!sp) { toast("Este móvil no puede leer en voz alta"); return; }
    sp.cancel();
    const u = new SpeechSynthesisUtterance(t.replace(/…/g, ""));
    u.lang = "de-DE"; u.rate = .8;
    const v = sp.getVoices().find(v => /^de/i.test(v.lang)); if (v) u.voice = v;
    sp.speak(u);
  } catch { toast("No se ha podido reproducir el audio"); }
}

// ---------- Cabecera ----------
function pintarCabecera() {
  if (!perfil) return;
  const c = monedas(), u = cfg().umbral;
  $("#nmon").textContent = c;
  $("#barra").style.width = Math.min(100, c / u * 100) + "%";
  $("#yo").innerHTML = av("irene", 42) + av("julia", 42);
}
function pintarSync(s, n) {
  const e = $("#sync"); if (!e) return;
  e.className = "sync " + s;
  e.title = { ok: "Sincronizado", "sin-red": "Sin conexión: se guarda en el móvil y se enviará después", error: "Error al sincronizar", local: "Solo en este móvil", conectando: "Conectando…" }[s] + (n ? ` (${n} pendiente${n > 1 ? "s" : ""})` : "");
}

// ---------- Rutas ----------
const VISTAS = { mapa: vistaMapa, comodines: () => vistaLista("comodines"), viaje: () => vistaLista("viaje"), album: vistaAlbum, aleman: vistaAleman };
function ruta() { const h = location.hash.slice(1); return VISTAS[h] ? h : "mapa"; }
let vistaActual = null;
function render() {
  if (!perfil) { $("#top").hidden = true; $("#tabs").hidden = true; return vistaBienvenida(); }
  $("#top").hidden = false; $("#tabs").hidden = false;
  pintarCabecera();
  const r = ruta();
  document.querySelectorAll("#tabs a").forEach(a => a.classList.toggle("on", a.dataset.t === r));
  if (vistaActual !== r) { vistaActual = r; window.scrollTo(0, 0); }
  VISTAS[r]();
}
addEventListener("hashchange", () => { vistaActual = null; render(); });

let primeraVez = true;
function alCambiar() {
  if (!S || !store) return;
  // Si hay una hoja abierta, se repinta ella; la vista de debajo solo si no es el mapa (para no reiniciar el mapa)
  if (hojaPila.length) { pintarCabecera(); pintarHoja(); if (ruta() !== "mapa") render(); else actualizarListaMapa(); }
  else if (ruta() === "mapa" && mapa) { pintarCabecera(); actualizarListaMapa(); }
  else render();
  comprobarPredicciones();
  comprobarHitos(primeraVez);
  primeraVez = false;
}

// ---------- Bienvenida ----------
let elegido = null, quienTmp = null;
function vistaBienvenida() {
  const v = $("#view");
  if (!quienTmp) {
    v.innerHTML = `<section class="portada">
      ${skyline()}
      <h1>Las Detectives del Rin</h1>
      <p>Una gymkana por Colonia para hacer juntas. Cada reto superado da Monedas de Colonia al equipo. Con ${G.umbral} monedas se abre el cofre.</p>
      <p><b>¿Quién lleva este móvil?</b></p>
      <div class="quien">
        <button data-q="irene">Irene</button><button data-q="julia">Julia</button>
        <button class="papa" data-q="papa">Soy papá (organizador)</button>
      </div></section>`;
    v.querySelectorAll("[data-q]").forEach(b => b.onclick = () => { quienTmp = b.dataset.q; elegido = S.jugadoras[quienTmp]?.avatar ?? null; vistaBienvenida(); });
    return;
  }
  if (quienTmp === "papa") {
    v.innerHTML = `<section class="portada"><h1>Modo papá</h1><p>Escribe el PIN para entrar. Desde aquí puedes cambiar el premio del cofre y ver todas las respuestas.</p>
      <form id="fpin" class="pin"><input id="pin" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="PIN"></form>
      <div class="fila"><button class="boton oro" id="okpin">Entrar</button><button class="boton claro" id="volver">Volver</button></div></section>`;
    const ok = () => { if ($("#pin").value === PIN_PAPA) { perfil = { quien: "papa" }; lsSet("gym.perfil", perfil); quienTmp = null; render(); } else { toast("PIN incorrecto"); vibrar(200); } };
    $("#fpin").onsubmit = e => { e.preventDefault(); ok(); };
    $("#okpin").onclick = ok; $("#volver").onclick = () => { quienTmp = null; vistaBienvenida(); };
    $("#pin").focus();
    return;
  }
  const otra = quienTmp === "irene" ? "julia" : "irene";
  const deOtra = S.jugadoras[otra]?.avatar;
  v.innerHTML = `<section class="portada">
    <h1>¡Hola, ${NOMBRES[quienTmp]}!</h1>
    <p>Elige tu detective. Será tu avatar durante toda la investigación.</p>
    <div class="elige">${AV.lista.map((a, i) => `<button data-a="${i}" class="${elegido === i ? "sel" : ""}" aria-label="${esc(a.nombre)}">${AV.svg(i, 80)}<span>${esc(a.nombre)}</span>${deOtra === i ? `<em class="de">${NOMBRES[otra]}</em>` : ""}</button>`).join("")}</div>
    <div class="fila"><button class="boton oro" id="listo" ${elegido == null ? "disabled" : ""}>¡Empezar la investigación!</button><button class="boton claro" id="volver">Volver</button></div>
  </section>`;
  v.querySelectorAll("[data-a]").forEach(b => b.onclick = () => { elegido = +b.dataset.a; vistaBienvenida(); });
  $("#volver").onclick = () => { quienTmp = null; vistaBienvenida(); };
  $("#listo").onclick = () => {
    store.escribir("jugadoras", quienTmp, { avatar: elegido, at: Date.now() });
    perfil = { quien: quienTmp }; lsSet("gym.perfil", perfil); quienTmp = null;
    location.hash = "#mapa"; render();
    toast(`¡Bienvenida, ${NOMBRES[perfil.quien]}!`);
  };
}
function skyline() {
  return `<svg class="skyline" viewBox="0 0 360 120" aria-hidden="true">
    <path d="M0 120 L0 104 Q90 96 180 104 T360 104 L360 120Z" fill="#1d4f82"/>
    <g fill="#e8dcc4">
      <path d="M130 104 L130 44 L136 14 L142 44 L142 104Z"/><path d="M162 104 L162 44 L168 14 L174 44 L174 104Z"/>
      <rect x="126" y="60" width="52" height="44"/><path d="M142 60 L152 46 L162 60Z"/>
      <rect x="40" y="84" width="16" height="20"/><rect x="58" y="78" width="12" height="26"/><rect x="72" y="88" width="20" height="16"/>
      <rect x="220" y="80" width="14" height="24"/><rect x="236" y="74" width="18" height="30"/><rect x="256" y="86" width="14" height="18"/>
    </g>
    <g fill="none" stroke="#e8dcc4" stroke-width="3"><path d="M186 100 Q206 80 226 100 Q246 80 266 100 Q286 80 306 100"/><path d="M182 100 L320 100"/></g>
    <circle cx="300" cy="30" r="12" fill="#f2b705"/>
  </svg>`;
}

// ---------- Mapa ----------
let mapa = null, capaYo = null, marcadores = {};
let posicion = null, cercaDe = null, ultimoAviso = lsGet("gym.avisos", {});

function puntoMasCercano(l) {
  if (!posicion) return { d: null, p: l.puntos[0] };
  let best = null;
  l.puntos.forEach(p => { const d = distM(posicion, p); if (!best || d < best.d) best = { d, p }; });
  return best;
}
function progLugar(l) { const n = l.retos.filter(r => hecho(r.id)).length; return { n, t: l.retos.length, todo: n === l.retos.length }; }

function vistaMapa() {
  const v = $("#view");
  v.innerHTML = `<div id="mapa"></div>
    <div id="avisoCerca"></div>
    <div id="gpsBox"></div>
    <ul class="lista" id="listaLugares"></ul>
    <p class="pad" style="color:var(--suave);font-size:14px;margin:0">Sin orden ni horario: id a los sitios que os apetezca y haced los retos que queráis. ${TOTAL} monedas en total, ${cfg().umbral} abren el cofre.</p>`;
  mapa = null; marcadores = {}; capaYo = null;
  montarMapa();
  actualizarListaMapa();
}

function montarMapa() {
  const el = $("#mapa");
  if (!window.L) { el.innerHTML = `<div class="sinmapa">El mapa necesita conexión la primera vez. La lista de abajo funciona igual.</div>`; return; }
  try {
    mapa = L.map(el, { zoomControl: false, attributionControl: true }).setView([50.9365, 6.9580], 14);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(mapa);
    const h = G.hotel;
    L.marker([h.lat, h.lng], { icon: L.divIcon({ className: "", html: `<div class="pin-lugar hotel"><b>H</b></div>`, iconSize: [34, 34], iconAnchor: [17, 34] }) }).addTo(mapa).bindTooltip("Hotel");
    G.lugares.forEach(l => {
      l.puntos.forEach((p, i) => {
        const m = L.marker(p, { icon: iconoLugar(l) }).addTo(mapa);
        m.on("click", () => abrirLugar(l.id));
        (marcadores[l.id] = marcadores[l.id] || []).push(m);
      });
    });
    const b = L.latLngBounds(G.lugares.flatMap(l => l.puntos).concat([[h.lat, h.lng]]));
    mapa.fitBounds(b, { padding: [24, 24] });
    if (posicion) dibujarYo();
  } catch (e) { console.warn(e); el.innerHTML = `<div class="sinmapa">No se ha podido cargar el mapa.</div>`; }
}
function iconoLugar(l) {
  const todo = progLugar(l).todo;
  return L.divIcon({ className: "", html: `<div class="pin-lugar ${todo ? "todo" : ""}"><b>${l.n}</b></div>`, iconSize: [34, 34], iconAnchor: [17, 34] });
}
function dibujarYo() {
  if (!mapa || !posicion) return;
  if (!capaYo) capaYo = L.circleMarker(posicion, { radius: 9, color: "#fff", weight: 3, fillColor: "#1a73e8", fillOpacity: 1 }).addTo(mapa);
  else capaYo.setLatLng(posicion);
}

function actualizarListaMapa() {
  const ul = $("#listaLugares"); if (!ul) return;
  const filas = G.lugares.map(l => ({ l, ...puntoMasCercano(l), pr: progLugar(l) }));
  if (posicion) filas.sort((a, b) => a.d - b.d);
  ul.innerHTML = filas.map(({ l, d, pr }) => `<li><button class="lugar ${cercaDe === l.id ? "cerquita" : ""}" data-l="${l.id}">
      <span class="num ${pr.todo ? "todo" : ""}">${l.n}</span>
      <span class="txt"><span class="nom">${esc(l.nombre)}</span><span class="de">${esc(l.aleman)}</span>
        <span class="prog" aria-label="${pr.n} de ${pr.t} retos">${l.retos.map(r => `<i class="${hecho(r.id) ? "si" : ""}"></i>`).join("")}</span></span>
      <span class="dist">${d != null ? fmtDist(d) + `<small>${andando(d)}</small>` : `${pr.n}/${pr.t}`}</span>
    </button></li>`).join("");
  ul.querySelectorAll("[data-l]").forEach(b => b.onclick = () => abrirLugar(b.dataset.l));
  if (mapa) G.lugares.forEach(l => (marcadores[l.id] || []).forEach(m => m.setIcon(iconoLugar(l))));
  // Aviso de cercanía
  const ac = $("#avisoCerca");
  if (ac) {
    const l = G.lugares.find(x => x.id === cercaDe);
    ac.innerHTML = l ? `<div class="cerca"><span>¡Estáis cerca de ${esc(l.nombre)}!</span><button class="boton azul" id="abrirCerca">Abrir</button></div>` : "";
    if (l) $("#abrirCerca").onclick = () => abrirLugar(l.id);
  }
  const gb = $("#gpsBox");
  if (gb) {
    if (!posicion && !gpsActivo) {
      gb.innerHTML = `<div class="gps"><span>Activa la ubicación para ver distancias y saber cuándo estáis cerca de un lugar.</span><button class="boton azul" id="btnGps">Activar</button></div>`;
      $("#btnGps").onclick = iniciarGPS;
    } else if (gpsError) {
      gb.innerHTML = `<div class="gps"><span>${esc(gpsError)}</span><button class="boton claro" id="btnGps">Reintentar</button></div>`;
      $("#btnGps").onclick = iniciarGPS;
    } else gb.innerHTML = "";
  }
}

let gpsActivo = false, gpsError = "", watchId = null;
function iniciarGPS() {
  if (!("geolocation" in navigator)) { gpsError = "Este móvil no permite ver la ubicación."; actualizarListaMapa(); return; }
  gpsActivo = true; gpsError = ""; lsSet("gym.gps", true);
  if (watchId != null) navigator.geolocation.clearWatch(watchId);
  watchId = navigator.geolocation.watchPosition(p => {
    posicion = [p.coords.latitude, p.coords.longitude]; gpsError = "";
    comprobarCerca(); dibujarYo(); if (ruta() === "mapa" && !hojaPila.length) actualizarListaMapa();
  }, e => {
    gpsError = e.code === 1 ? "No hay permiso de ubicación. Actívalo en los ajustes del navegador para ver las distancias." : "No encuentro la ubicación ahora mismo.";
    if (ruta() === "mapa") actualizarListaMapa();
  }, { enableHighAccuracy: true, maximumAge: 15000, timeout: 30000 });
  actualizarListaMapa();
}
function comprobarCerca() {
  let mejor = null;
  G.lugares.forEach(l => { const { d } = puntoMasCercano(l); if (d != null && d < RADIO_CERCA && (!mejor || d < mejor.d)) mejor = { l, d }; });
  const nuevo = mejor ? mejor.l.id : null;
  if (nuevo && nuevo !== cercaDe) {
    const ahora = Date.now();
    if (!ultimoAviso[nuevo] || ahora - ultimoAviso[nuevo] > 45 * 60000) {
      ultimoAviso[nuevo] = ahora; lsSet("gym.avisos", ultimoAviso);
      vibrar([150, 80, 150]);
      toast(`¡Estáis cerca de ${mejor.l.nombre}!`);
    }
  }
  if (nuevo !== cercaDe) { cercaDe = nuevo; if (ruta() === "mapa") actualizarListaMapa(); }
}

// ---------- Hoja (lugar y reto) ----------
let hojaPila = []; // [{tipo:'lugar',id} | {tipo:'reto',id} | {tipo:'foto',id} | {tipo:'ajustes'} ...]
function abrirHoja(e) { hojaPila.push(e); pintarHoja(); $("#hoja").hidden = false; document.body.style.overflow = "hidden"; }
function cerrarHoja() { hojaPila = []; $("#hoja").hidden = true; document.body.style.overflow = ""; render(); }
function atrasHoja() { hojaPila.pop(); if (!hojaPila.length) cerrarHoja(); else pintarHoja(); }
$("#hoja").addEventListener("click", e => { if (e.target.closest("[data-cerrar]")) cerrarHoja(); });
$("#hojaAtras").onclick = atrasHoja;
addEventListener("keydown", e => { if (e.key === "Escape" && hojaPila.length) atrasHoja(); });

const abrirLugar = id => abrirHoja({ tipo: "lugar", id });
const abrirReto = id => abrirHoja({ tipo: "reto", id });

let scrollHoja = {};
function pintarHoja() {
  const top = hojaPila[hojaPila.length - 1]; if (!top) return;
  const cuerpo = $("#hojaCuerpo");
  const clave = top.tipo + top.id;
  const mismo = pintarHoja.ultima === clave;
  const sc = cuerpo.scrollTop;
  // No repintar si el usuario está escribiendo en un campo de esta hoja
  if (mismo && cuerpo.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  $("#hojaAtras").style.visibility = hojaPila.length > 1 ? "visible" : "hidden";
  ({ lugar: hojaLugar, reto: hojaReto, foto: hojaFoto, ajustes: hojaAjustes, diploma: hojaDiploma, cofre: hojaCofre })[top.tipo](cuerpo, top);
  cuerpo.scrollTop = mismo ? sc : 0;
  pintarHoja.ultima = clave;
}

function filaReto(r) {
  const h = hecho(r.id), T = G.tipos[r.t];
  return `<button class="reto ${h ? "hecho" : ""}" data-r="${r.id}">
    <span class="txt"><span><span class="chip" style="background:${T.color}">${T.nombre}</span>${r.opcional ? `<span class="chip gris">Opcional</span>` : ""}${r.dentro ? `<span class="chip gris">Dentro</span>` : ""}</span>
    <span class="tit">${esc(r.titulo)}</span></span>
    ${h ? `<span class="check">✓</span>` : `<span class="vale"><span class="moneda"></span>${r.c}</span>`}
  </button>`;
}

function hojaLugar(c, { id }) {
  const l = G.lugares.find(x => x.id === id);
  const { d, p } = puntoMasCercano(l);
  const pr = progLugar(l);
  c.innerHTML = `<p class="kicker">Lugar ${l.n} · ${esc(l.aleman)}${d != null ? ` · a ${fmtDist(d)}` : ""}</p>
    <h2>${esc(l.nombre)}</h2>
    <div class="fila"><a class="boton azul" href="${rutaURL(p)}" target="_blank" rel="noopener">Cómo llegar</a><span style="font-weight:700;color:var(--suave)">${pr.n} de ${pr.t} retos hechos</span></div>
    <div class="caja llegada"><h3>Al llegar</h3><p>${esc(l.llegada)}</p></div>
    ${l.aviso ? `<div class="caja aviso">${esc(l.aviso)}</div>` : ""}
    <h3 style="margin-top:16px">Retos</h3>
    ${l.retos.map(filaReto).join("")}`;
  c.querySelectorAll("[data-r]").forEach(b => b.onclick = () => abrirReto(b.dataset.r));
}

let desvelado = {}; // "id:i:a" / "id:i:p"
let borrador = {};  // respuestas a medio escribir por reto
function hojaReto(c, { id }) {
  const { r, lugar, grupo } = RETOS[id];
  const T = G.tipos[r.t], h = hecho(id), yo = perfil.quien;
  const fotos = Object.entries(S.fotos).filter(([, f]) => f.reto === id).sort((a, b) => a[1].at - b[1].at);
  const b = borrador[id] || {};
  let html = `<p class="kicker">${esc(lugar ? lugar.nombre : grupo)}</p>
    <div><span class="chip" style="background:${T.color}">${T.nombre}</span>${r.opcional ? `<span class="chip gris">Opcional</span>` : ""}${r.dentro ? `<span class="chip gris">Dentro</span>` : ""}
    <span class="vale" style="display:inline-flex;margin-left:6px"><span class="moneda"></span>${r.c} moneda${r.c > 1 ? "s" : ""}</span></div>
    <h2 style="margin-top:8px">${esc(r.titulo)}</h2>
    ${r.donde ? `<p><b>Dónde:</b> ${esc(r.donde)}</p>` : ""}
    ${r.texto ? `<p style="font-size:17px">${esc(r.texto)}</p>` : ""}`;
  if (r.duo) {
    if (yo === "papa") html += `<div class="duo"><p><b>Móvil de Irene:</b> ${esc(r.duo.irene)}</p><p><b>Móvil de Julia:</b> ${esc(r.duo.julia)}</p></div>`;
    else html += `<div class="duo"><p><b>Reto a dos. Tu mitad, ${NOMBRES[yo]}:</b></p><p style="font-size:17px">${esc(r.duo[yo])}</p>${r.predicciones ? "" : `<p style="font-size:14px">${NOMBRES[yo === "irene" ? "julia" : "irene"]} tiene la otra mitad en su móvil. ¡Hablad!</p>`}</div>`;
  }
  r.partes.forEach((p, i) => {
    const mia = MI_NIVEL[yo] === p.nivel;
    const ka = `${id}:${i}:a`, kp = `${id}:${i}:p`;
    const verA = desvelado[ka] || h;
    html += `<div class="parte ${mia ? "mia" : ""}"><div class="nivel">${esc(p.nivel)}${mia ? " · tu parte" : ""}</div><p>${esc(p.q)}</p>
      <div class="mini">${p.pista && !desvelado[kp] ? `<button data-pista="${kp}">Pista</button>` : ""}${p.a && !verA ? `<button data-resp="${ka}">Ver respuesta</button>` : ""}</div>
      ${p.pista && desvelado[kp] ? `<div class="desvela pista">Pista: ${esc(p.pista)}</div>` : ""}
      ${p.a && verA ? `<div class="desvela">Respuesta: ${esc(p.a)}</div>` : ""}
      ${p.respuestaLibre && !h ? `<label class="campo" for="resp-${id}">Vuestra respuesta</label><input class="campo-in" id="resp-${id}" value="${esc(b.resp || "")}" autocomplete="off">` : ""}
      ${p.nota && !h ? `<label class="campo">Nota del 1 al 10</label><div class="nota">${[1,2,3,4,5,6,7,8,9,10].map(n => `<button data-nota="${n}" class="${b.nota === n ? "sel" : ""}">${n}</button>`).join("")}</div>` : ""}
    </div>`;
  });
  if (r.predicciones) html += bloquePredicciones();
  if (r.palabras) html += `<div class="palabras">${r.palabras.map(w => `<div class="palabra"><span lang="de">${esc(w)}</span><button class="altavoz" data-hablar="${esc(w)}" aria-label="Escuchar">${ICO_ALTAVOZ}</button></div>`).join("")}</div>`;
  if (r.foto || fotos.length || h) {
    html += `<h3 style="margin-top:14px">Fotos${r.foto ? "" : " (opcional)"}</h3>
      ${fotos.length ? `<div class="fotos">${fotos.map(([fid, f]) => `<button data-foto="${fid}" style="border:0;padding:0;background:none"><img src="${f.thumb}" alt="Foto del reto"></button>`).join("")}</div>` : ""}
      <div class="fila"><button class="boton claro" data-cam="cam">Hacer foto</button><button class="boton claro" data-cam="gal">De la galería</button></div>`;
  } else {
    html += `<div class="fila" style="margin-top:12px"><button class="discreto" data-cam="cam">Añadir una foto a este reto</button></div>`;
  }
  if (h) {
    const quien = h.by;
    html += `<div class="hechopor">${quien && quien !== "dos" ? av(quien, 40) : AV.svg(avatarDe("irene"), 40)}<span>¡Conseguido! ${quien === "dos" ? "Por las dos" : "Marcado por " + (NOMBRES[quien] || "el equipo")} · ${esc(hora(h.at))}${h.resp ? `<br>Respuesta: ${esc(h.resp)}` : ""}${h.nota ? `<br>Nota: ${h.nota}/10` : ""}</span></div>
      <div class="caja historia"><h3>Historia desbloqueada</h3><p>${esc(r.historia)}</p></div>
      <button class="discreto" id="desmarcar">Desmarcar este reto</button>`;
  } else if (!r.predicciones) {
    html += `<div class="conseguido"><button class="boton oro ancho" id="hecho">¡Conseguido! +${r.c} moneda${r.c > 1 ? "s" : ""}</button></div>`;
  }
  c.innerHTML = html;

  c.querySelectorAll("[data-pista],[data-resp]").forEach(x => x.onclick = () => { desvelado[x.dataset.pista || x.dataset.resp] = 1; pintarHoja(); });
  c.querySelectorAll("[data-nota]").forEach(x => x.onclick = () => { borrador[id] = { ...(borrador[id] || {}), nota: +x.dataset.nota }; pintarHoja(); });
  const ri = c.querySelector(`#resp-${CSS.escape(id)}`); if (ri) ri.oninput = () => { borrador[id] = { ...(borrador[id] || {}), resp: ri.value }; };
  c.querySelectorAll("[data-hablar]").forEach(x => x.onclick = () => hablar(x.dataset.hablar));
  c.querySelectorAll("[data-cam]").forEach(x => x.onclick = () => pedirFoto(id, x.dataset.cam));
  c.querySelectorAll("[data-foto]").forEach(x => x.onclick = () => abrirHoja({ tipo: "foto", id: x.dataset.foto }));
  const bh = c.querySelector("#hecho");
  if (bh) bh.onclick = () => {
    const d = { by: yo, at: Date.now() };
    if (b.resp) d.resp = b.resp.slice(0, 300);
    if (b.nota) d.nota = b.nota;
    store.escribir("hechos", id, d);
    delete borrador[id];
    vibrar(60); lluviaMonedas();
    toast(`+${r.c} moneda${r.c > 1 ? "s" : ""} para Las Detectives del Rin`);
  };
  const dm = c.querySelector("#desmarcar");
  if (dm) dm.onclick = () => confirmar("¿Desmarcar este reto? Se quitan sus monedas (las fotos se quedan).", "Desmarcar", () => store.escribir("hechos", id, null));
}

// ---------- Predicciones secretas ----------
const prediccionesAbiertas = () => cfg().abrirPredicciones || new Date() >= new Date(2027, 0, 1);
function bloquePredicciones() {
  const yo = perfil.quien, P = S.predicciones;
  const estado = q => P[q] ? `<b>${NOMBRES[q]}:</b> guardadas y cerradas con candado` : `<b>${NOMBRES[q]}:</b> todavía no ha escrito las suyas`;
  let h = `<div class="caja"><p>${estado("irene")}</p><p>${estado("julia")}</p></div>`;
  if (prediccionesAbiertas() && (P.irene || P.julia)) {
    h += `<div class="caja historia"><h3>¡Predicciones abiertas!</h3>${["irene", "julia"].filter(q => P[q]).map(q => `<p><b>${NOMBRES[q]}</b></p>${P[q].items.map((t, i) => `<label class="palabra" style="gap:10px"><input type="checkbox" data-hit="${q}:${i}" ${P[q].hits && P[q].hits[i] ? "checked" : ""} style="width:24px;height:24px"><span style="font-weight:700">${esc(t)}</span></label>`).join("")}`).join("")}<p style="font-size:14px">Marcad las que habéis acertado: salen en el diploma.</p></div>`;
  } else if (yo !== "papa" && !P[yo]) {
    const b = borrador.pred || ["", "", ""];
    h += `<div class="caja"><h3>Tus 3 predicciones secretas</h3>${[0, 1, 2].map(i => `<input class="campo-in" id="pred${i}" style="margin:6px 0" maxlength="120" placeholder="Predicción ${i + 1}" value="${esc(b[i])}">`).join("")}
      <button class="boton oro ancho" id="guardarPred" style="margin-top:8px">Guardar y cerrar con candado</button></div>`;
  } else if (!prediccionesAbiertas()) {
    h += `<p>Se abren el 1 de enero (o cuando papá lo decida).</p>`;
  }
  setTimeout(() => {
    const g = $("#guardarPred");
    if (g) {
      [0, 1, 2].forEach(i => { const e = $("#pred" + i); e.oninput = () => { borrador.pred = [0, 1, 2].map(j => $("#pred" + j).value); }; });
      g.onclick = () => {
        const items = [0, 1, 2].map(i => $("#pred" + i).value.trim()).filter(Boolean);
        if (items.length < 3) { toast("Escribe las 3 predicciones"); return; }
        store.escribir("predicciones", perfil.quien, { items, at: Date.now() });
        delete borrador.pred; toast("Guardadas con candado hasta el final del viaje");
      };
    }
    document.querySelectorAll("[data-hit]").forEach(x => x.onchange = () => {
      const [q, i] = x.dataset.hit.split(":"); const p = S.predicciones[q]; if (!p) return;
      const hits = (p.hits || [false, false, false]).slice(); hits[+i] = x.checked;
      store.escribir("predicciones", q, { ...p, hits });
    });
  });
  return h;
}
function comprobarPredicciones() {
  if (S.predicciones.irene && S.predicciones.julia && !hecho("vi-predicciones") && perfil && perfil.quien !== "papa")
    store.escribir("hechos", "vi-predicciones", { by: "dos", at: Date.now() });
}

// ---------- Fotos ----------
let fotoPara = null;
function pedirFoto(id, modo) { fotoPara = id; const i = modo === "gal" ? $("#fileGal") : $("#fileCam"); i.value = ""; i.click(); }
["#fileCam", "#fileGal"].forEach(s => $(s).addEventListener("change", async e => {
  const f = e.target.files && e.target.files[0]; if (!f || !fotoPara) return;
  toast("Guardando foto…");
  try {
    const img = await cargarImagen(f);
    const grande = await reducir(img, 1600, .85);
    const mini = await reducir(img, 420, .6);
    const thumb = await blobADataURL(mini);
    const fid = `${fotoPara}-${Date.now()}`;
    await guardarFotoLocal(fid, grande);
    store.escribir("fotos", fid, { reto: fotoPara, by: perfil.quien, at: Date.now(), thumb });
    toast("Foto guardada en el álbum");
  } catch (err) { console.warn(err); toast("No se ha podido guardar la foto"); }
}));
function cargarImagen(file) {
  return new Promise((res, rej) => { const u = URL.createObjectURL(file); const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
}
function reducir(img, max, q) {
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return new Promise(res => c.toBlob(res, "image/jpeg", q));
}
const blobADataURL = b => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });

async function hojaFoto(c, { id }) {
  const f = S.fotos[id]; if (!f) { c.innerHTML = `<p>Esta foto ya no está.</p>`; return; }
  const x = RETOS[f.reto];
  c.innerHTML = `<p class="kicker">${esc(x ? x.r.titulo : "")} · ${esc(NOMBRES[f.by] || "")} · ${esc(hora(f.at))}</p>
    <div class="visor"><img id="fotoGrande" src="${f.thumb}" alt="Foto"></div>
    <div class="fila" style="margin-top:12px"><a class="boton azul" id="bajar" download="detectives-del-rin-${esc(id)}.jpg" href="${f.thumb}">Guardar en el móvil</a>
    ${x ? `<button class="boton claro" id="irReto">Ver el reto</button>` : ""}</div>
    <p id="notaCalidad" style="font-size:14px;color:var(--suave)"></p>
    <button class="discreto" id="borrarFoto">Borrar esta foto</button>`;
  const full = await leerFotoLocal(id);
  if (full) { const u = URL.createObjectURL(full); $("#fotoGrande").src = u; $("#bajar").href = u; }
  else $("#notaCalidad").textContent = "Esta foto se hizo con el otro móvil: aquí se ve en tamaño pequeño. La original está en ese móvil.";
  const ir = $("#irReto"); if (ir) ir.onclick = () => abrirReto(f.reto);
  $("#borrarFoto").onclick = () => confirmar("¿Borrar esta foto del álbum de las dos?", "Borrar", () => { store.escribir("fotos", id, null); atrasHoja(); });
}

// ---------- Listas: comodines y viaje ----------
function vistaLista(sec) {
  const grupos = sec === "comodines" ? G.comodines : G.viaje;
  const t = sec === "comodines"
    ? ["Comodines", "Para el hotel, las comidas, el tranvía o cualquier calle. Sin moverse de donde estéis."]
    : ["Retos del viaje", "Málaga, aeropuerto y avión. Funcionan sin conexión: las monedas se comparten al aterrizar."];
  $("#view").innerHTML = `<div class="cabeza"><h1>${t[0]}</h1><p>${t[1]}</p></div>
    ${grupos.map(g => `<div class="grupo"><h2>${esc(g.grupo)}</h2>${g.retos.map(filaReto).join("")}</div>`).join("")}`;
  $("#view").querySelectorAll("[data-r]").forEach(b => b.onclick = () => abrirReto(b.dataset.r));
}

// ---------- Álbum ----------
function vistaAlbum() {
  const fotos = Object.entries(S.fotos).sort((a, b) => b[1].at - a[1].at);
  const c = monedas(), u = cfg().umbral;
  $("#view").innerHTML = `<div class="cabeza"><h1>Álbum del viaje</h1><p>${fotos.length} foto${fotos.length === 1 ? "" : "s"} · ${Object.keys(S.hechos).filter(k => RETOS[k]).length} retos conseguidos · ${c} monedas</p>
      <div class="fila" style="margin-top:12px"><button class="boton oro" id="verDiploma">Diploma</button>${c >= u ? `<button class="boton claro" id="verCofre">Abrir el cofre</button>` : ""}</div></div>
    ${fotos.length ? `<div class="album">${fotos.map(([id, f]) => `<button data-foto="${id}" aria-label="Foto"><img src="${f.thumb}" alt="" loading="lazy"><span class="quien-foto">${f.by && f.by !== "papa" ? av(f.by, 24) : ""}</span></button>`).join("")}</div>`
      : `<p class="vacio">Todavía no hay fotos. Los retos de foto las guardan aquí, y salen en el diploma final.</p>`}`;
  $("#view").querySelectorAll("[data-foto]").forEach(b => b.onclick = () => abrirHoja({ tipo: "foto", id: b.dataset.foto }));
  $("#verDiploma").onclick = () => abrirHoja({ tipo: "diploma", id: "d" });
  const vc = $("#verCofre"); if (vc) vc.onclick = () => abrirHoja({ tipo: "cofre", id: "c" });
}

// ---------- Alemán ----------
function vistaAleman() {
  const aprendidas = [];
  Object.keys(S.hechos).forEach(id => { const x = RETOS[id]; if (x && x.r.palabras) x.r.palabras.forEach(w => aprendidas.push([w, x.r.titulo])); });
  $("#view").innerHTML = `<div class="cabeza"><h1>Mini-diccionario</h1><p>Pulsa el altavoz para oír cómo se dice.</p></div>
    ${aprendidas.length ? `<div class="grupo"><h2>Palabras que ya habéis usado</h2></div><ul class="dic">${aprendidas.map(([w, t]) => `<li><div><span class="de" lang="de">${esc(w)}</span><span class="pr">Del reto: ${esc(t)}</span></div><button class="altavoz" data-hablar="${esc(w)}" aria-label="Escuchar">${ICO_ALTAVOZ}</button></li>`).join("")}</ul>` : ""}
    <div class="grupo"><h2>Palabras básicas</h2></div>
    <ul class="dic">${G.diccionario.map(([de, pr, es]) => `<li><div><span class="de" lang="de">${esc(de)}</span><span class="pr">Se dice: ${esc(pr)}</span><span class="es">${esc(es)}</span></div><button class="altavoz" data-hablar="${esc(de.replace(/\s*\/\s*/g, ". "))}" aria-label="Escuchar">${ICO_ALTAVOZ}</button></li>`).join("")}</ul>`;
  $("#view").querySelectorAll("[data-hablar]").forEach(x => x.onclick = () => hablar(x.dataset.hablar));
}

// ---------- Hitos y cofre ----------
function comprobarHitos(inicial) {
  if (!perfil || perfil.quien === "papa") return;
  const c = monedas(), u = cfg().umbral;
  const pend = [];
  Object.keys(G.hitos).map(Number).sort((a, b) => a - b).forEach(h => { if (c >= h && h < u && !vistos["h" + h]) pend.push(["h" + h, h]); });
  if (c >= u && !vistos.cofre) pend.push(["cofre", u]);
  if (!pend.length) return;
  // Al abrir la app con hitos ya pasados (por ejemplo, un móvil nuevo) solo se enseña el último
  const [k, h] = pend[pend.length - 1];
  pend.forEach(([kk]) => vistos[kk] = 1); lsSet("gym.vistos", vistos);
  if (k === "cofre") { setTimeout(() => abrirHoja({ tipo: "cofre", id: "c" }), inicial ? 300 : 900); return; }
  const H = G.hitos[h];
  setTimeout(() => modal(`<div class="big">${h}</div><h2>${esc(H.titulo)}</h2><p>${esc(H.texto)}</p><button class="boton oro ancho" data-ok>¡Seguimos!</button>`), inicial ? 300 : 900);
  confeti();
}
function cofreSVG() {
  return `<svg class="cofre" viewBox="0 0 120 100" aria-hidden="true">
    <g class="brillo"><circle cx="60" cy="52" r="34" fill="#ffe680" opacity=".6"/><path d="M60 8v14M28 22l8 10M92 22l-8 10M14 48h12M94 48h12" stroke="#f2b705" stroke-width="4" stroke-linecap="round"/></g>
    <rect x="18" y="56" width="84" height="38" rx="6" fill="#8a4b1d"/><rect x="18" y="66" width="84" height="6" fill="#c98f00"/>
    <rect x="54" y="62" width="12" height="16" rx="3" fill="#f2b705"/>
    <g class="tapa"><path d="M18 58 Q18 34 60 34 Q102 34 102 58Z" fill="#a65c24"/><rect x="18" y="52" width="84" height="6" fill="#c98f00"/></g>
  </svg>`;
}
function hojaCofre(c) {
  const k = cfg();
  const titulo = k.premioTitulo || "¡Premio sorpresa!";
  const msg = k.premioMensaje || "Habéis abierto el cofre de Las Detectives del Rin. Enseñadle esta pantalla a papá para recibir vuestro premio.";
  c.innerHTML = `<div style="text-align:center">${cofreSVG()}<h2>¡Cofre abierto!</h2>
    <div class="premio">${esc(titulo)}</div><p class="mensaje">${esc(msg)}</p>
    <div class="fila" style="justify-content:center;margin-top:14px"><button class="boton oro" id="aDiploma">Ver el diploma</button></div>
    <p style="color:var(--suave);font-size:14px;margin-top:14px">Podéis seguir haciendo retos: todas las monedas salen en el diploma.</p></div>`;
  $("#aDiploma").onclick = () => abrirHoja({ tipo: "diploma", id: "d" });
  if (!hojaCofre.c) { hojaCofre.c = 1; confeti(); }
}

// ---------- Diploma ----------
function datosDiploma() {
  const ids = Object.keys(S.hechos).filter(k => RETOS[k]);
  const lugares = G.lugares.filter(l => l.retos.some(r => hecho(r.id))).length;
  const aleman = ids.filter(k => RETOS[k].r.t === "aleman").length;
  const P = S.predicciones; let aciertos = 0;
  ["irene", "julia"].forEach(q => { if (P[q] && P[q].hits) aciertos += P[q].hits.filter(Boolean).length; });
  return { retos: ids.length, monedas: monedas(), lugares, aleman, aciertos, fotos: Object.values(S.fotos).sort((a, b) => a.at - b.at) };
}
function hojaDiploma(c) {
  const d = datosDiploma();
  c.innerHTML = `<div class="diploma"><p class="kicker">Colonia · diciembre 2026 – enero 2027</p><h2>Diploma de Detectives de Colonia</h2>
    <div class="dos"><div>${av("irene", 84)}Irene</div><div>${av("julia", 84)}Julia</div></div>
    <p>Por resolver juntas los misterios de Colonia como <b>Las Detectives del Rin</b>.</p>
    <div class="big">${d.monedas}</div><p style="margin-top:0">Monedas de Colonia</p>
    <p>${d.retos} retos · ${d.lugares} lugares investigados · ${d.aleman} retos en alemán${d.aciertos ? ` · ${d.aciertos} predicciones acertadas` : ""}</p>
    ${d.fotos.length ? `<div class="fotos">${d.fotos.slice(-9).map(f => `<img src="${f.thumb}" alt="">`).join("")}</div>` : ""}
    <p lang="de"><b>Et hätt noch immer jot jejange!</b></p></div>
    <button class="boton azul ancho" id="pngDiploma">Guardar el diploma como imagen</button>`;
  $("#pngDiploma").onclick = () => diplomaPNG(d).catch(e => { console.warn(e); toast("No se ha podido crear la imagen"); });
}
async function svgAImg(svg) { const i = new Image(); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); await i.decode(); return i; }
async function srcAImg(src) { const i = new Image(); i.src = src; await i.decode(); return i; }
async function diplomaPNG(d) {
  await document.fonts.ready;
  const W = 1080, H = 1500, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.fillStyle = "#fffaf0"; x.fillRect(0, 0, W, H);
  x.strokeStyle = "#c98f00"; x.lineWidth = 14; x.strokeRect(30, 30, W - 60, H - 60); x.lineWidth = 4; x.strokeRect(56, 56, W - 112, H - 112);
  x.textAlign = "center"; x.fillStyle = "#12355b";
  x.font = '800 64px "Baloo 2", sans-serif'; x.fillText("Diploma de Detectives", W / 2, 170); x.fillText("de Colonia", W / 2, 240);
  x.font = '700 30px Nunito, sans-serif'; x.fillStyle = "#5d6675"; x.fillText("Colonia · diciembre 2026 – enero 2027", W / 2, 295);
  const a1 = await svgAImg(av("irene", 220)), a2 = await svgAImg(av("julia", 220));
  x.drawImage(a1, W / 2 - 260, 330, 220, 220); x.drawImage(a2, W / 2 + 40, 330, 220, 220);
  x.fillStyle = "#1d2430"; x.font = '800 46px "Baloo 2", sans-serif'; x.fillText("Irene", W / 2 - 150, 600); x.fillText("Julia", W / 2 + 150, 600);
  x.font = '400 32px Nunito, sans-serif'; x.fillText("por resolver juntas los misterios de Colonia como", W / 2, 670);
  x.font = '800 44px "Baloo 2", sans-serif'; x.fillStyle = "#d6452f"; x.fillText("Las Detectives del Rin", W / 2, 728);
  x.fillStyle = "#c98f00"; x.font = '800 120px "Baloo 2", sans-serif'; x.fillText(String(d.monedas), W / 2, 860);
  x.fillStyle = "#1d2430"; x.font = '700 32px Nunito, sans-serif'; x.fillText("Monedas de Colonia", W / 2, 905);
  x.font = '400 30px Nunito, sans-serif'; x.fillText(`${d.retos} retos · ${d.lugares} lugares · ${d.aleman} retos en alemán`, W / 2, 955);
  const fs = d.fotos.slice(-6);
  const sz = 270, gap = 18;
  for (let i = 0; i < fs.length; i++) {
    try {
      const im = await srcAImg(fs[i].thumb);
      const enFila = Math.min(3, fs.length - Math.floor(i / 3) * 3), xf = (W - (enFila * sz + (enFila - 1) * gap)) / 2;
      const cx = xf + (i % 3) * (sz + gap), cy = 995 + Math.floor(i / 3) * (sz + gap) * .78;
      const s = Math.min(im.width, im.height);
      x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, cx, cy, sz, sz * .74);
    } catch {}
  }
  x.fillStyle = "#12355b"; x.font = '800 34px "Baloo 2", sans-serif'; x.fillText("Et hätt noch immer jot jejange!", W / 2, H - 90);
  c.toBlob(b => {
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "diploma-detectives-del-rin.png";
    document.body.appendChild(a); a.click(); a.remove();
    toast("Diploma guardado en descargas");
  }, "image/png");
}

// ---------- Ajustes y modo papá ----------
$("#yo").onclick = () => abrirHoja({ tipo: "ajustes", id: "a" });
let toquesMonedas = 0;
$("#monedas").onclick = () => {
  const c = monedas(), u = cfg().umbral;
  if (c >= u) abrirHoja({ tipo: "cofre", id: "c" });
  else toast(`${c} de ${u} monedas. ¡Faltan ${u - c} para el cofre!`);
};
function hojaAjustes(c) {
  const yo = perfil.quien, k = cfg();
  const est = store.estado(), pen = store.pendientes();
  const txtEstado = { ok: "Sincronizado con el otro móvil", "sin-red": "Sin conexión: todo se guarda en este móvil y se enviará solo", error: "Problema al sincronizar (se reintentará)", local: "Solo en este móvil (falta conectar Firebase)", conectando: "Conectando…" }[est];
  let h = `<div class="ajustes"><h2>Equipo</h2>
    <div class="caja"><div class="fila">${av("irene", 56)}<b>Irene</b>${av("julia", 56)}<b>Julia</b></div>
    <p style="margin-top:8px">Este móvil: <b>${NOMBRES[yo]}</b></p>
    <p class="estado"><span class="sync ${est}"></span>${txtEstado}${pen ? ` · ${pen} cambio${pen > 1 ? "s" : ""} pendiente${pen > 1 ? "s" : ""}` : ""}</p>
    <div class="fila">${yo !== "papa" ? `<button class="boton claro" id="cambiarAv">Cambiar mi detective</button>` : ""}<button class="boton claro" id="cambiarQuien">Cambiar de persona</button></div></div>
    <div class="caja"><h3>Cómo funciona</h3><p>Sois un solo equipo. Lo que marca una aparece en el móvil de la otra. No hay orden ni horario: abrid un lugar cuando estéis allí y haced los retos que queráis. Las pistas no restan nada. Con ${k.umbral} monedas se abre el cofre.</p></div>`;
  if (yo === "papa") {
    h += `<h2>Modo papá</h2>
      <div class="caja"><h3>Premio del cofre</h3>
      <p style="font-size:14px;color:var(--suave)">Se ve en los dos móviles al llegar a ${k.umbral} monedas. Puedes cambiarlo hasta el último momento.</p>
      <label class="campo" for="pTit">Premio (titular)</label><input class="campo-in" id="pTit" maxlength="80" value="${esc(k.premioTitulo)}" placeholder="Ej.: ¡Cena especial en el Rin!">
      <label class="campo" for="pMsg">Mensaje para ellas</label><textarea class="campo-in" id="pMsg" maxlength="800" placeholder="Un mensaje vuestro…">${esc(k.premioMensaje)}</textarea>
      <label class="campo" for="pUmb">Monedas para abrir el cofre</label><input class="campo-in" id="pUmb" type="number" min="5" max="${TOTAL}" value="${k.umbral}">
      <div class="fila" style="margin-top:10px"><button class="boton oro" id="guardarCfg">Guardar</button><button class="boton claro" id="probarCofre">Ver cómo queda</button></div></div>
      <div class="caja"><h3>Predicciones secretas</h3><p>${k.abrirPredicciones ? "Abiertas." : "Se abren solas el 1 de enero, o ahora con este botón."}</p>
      <button class="boton claro" id="togglePred">${k.abrirPredicciones ? "Volver a cerrarlas" : "Abrirlas ya"}</button></div>
      <div class="caja"><h3>Resumen</h3><p>${monedas()} monedas de ${TOTAL} · ${Object.keys(S.hechos).filter(x => RETOS[x]).length} retos · ${Object.keys(S.fotos).length} fotos</p>
      <p style="font-size:14px;color:var(--suave)">Como papá ves todas las respuestas y las dos mitades de los retos a dos.</p>
      <button class="discreto" id="borrarTodo">Borrar todo el progreso (para empezar de cero)</button></div>`;
  }
  c.innerHTML = h + `</div>`;
  const ca = $("#cambiarAv"); if (ca) ca.onclick = () => { cerrarHoja(); quienTmp = yo; elegido = avatarDe(yo); perfil = null; lsSet("gym.perfil", null); render(); };
  $("#cambiarQuien").onclick = () => confirmar("¿Cambiar quién lleva este móvil? El progreso del equipo no se pierde.", "Cambiar", () => { perfil = null; lsSet("gym.perfil", null); cerrarHoja(); });
  if (yo === "papa") {
    $("#guardarCfg").onclick = () => {
      const umb = Math.max(5, Math.min(TOTAL, parseInt($("#pUmb").value, 10) || G.umbral));
      const nuevo = { ...(S.config.general || {}), premioTitulo: $("#pTit").value.trim(), premioMensaje: $("#pMsg").value.trim(), umbral: umb };
      if (umb === G.umbral) delete nuevo.umbral; // así sigue el valor por defecto si se cambia en el código
      store.escribir("config", "general", nuevo);
      document.activeElement && document.activeElement.blur();
      toast("Guardado. Les llegará a los dos móviles.");
    };
    $("#probarCofre").onclick = () => abrirHoja({ tipo: "cofre", id: "c" });
    $("#togglePred").onclick = () => store.escribir("config", "general", { ...(S.config.general || {}), abrirPredicciones: !k.abrirPredicciones });
    $("#borrarTodo").onclick = () => confirmar("Se borran todos los retos hechos, fotos y predicciones de los dos móviles. No se puede deshacer.", "Borrar todo", () => {
      ["hechos", "fotos", "predicciones"].forEach(col => Object.keys(S[col]).forEach(id => store.escribir(col, id, null)));
      toast("Progreso borrado");
    });
  }
}

// ---------- Modales ----------
function modal(html) {
  const m = $("#modal"); $("#modalCaja").innerHTML = html; m.hidden = false;
  m.querySelectorAll("[data-ok]").forEach(b => b.onclick = () => m.hidden = true);
}
function confirmar(texto, boton, fn) {
  modal(`<p style="font-size:17px">${esc(texto)}</p><div class="fila" style="justify-content:center"><button class="boton" id="mSi">${esc(boton)}</button><button class="boton claro" data-ok>Cancelar</button></div>`);
  $("#mSi").onclick = () => { $("#modal").hidden = true; fn(); };
}
function confeti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const d = document.createElement("div"); d.className = "confeti";
  const cols = ["#f2b705", "#d6452f", "#12355b", "#2e8b57", "#fff"];
  d.innerHTML = Array.from({ length: 70 }, () => `<i style="left:${Math.random() * 100}%;background:${cols[Math.random() * 5 | 0]};animation-duration:${1.8 + Math.random() * 1.8}s;animation-delay:${Math.random() * .6}s"></i>`).join("");
  document.body.appendChild(d); setTimeout(() => d.remove(), 4500);
}
function lluviaMonedas() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const d = document.createElement("div"); d.className = "confeti";
  d.innerHTML = Array.from({ length: 18 }, () => `<i class="moneda" style="left:${Math.random() * 100}%;width:22px;height:22px;border-radius:50%;animation-duration:${1.2 + Math.random()}s;animation-delay:${Math.random() * .4}s"></i>`).join("");
  document.body.appendChild(d); setTimeout(() => d.remove(), 3000);
}

// ---------- Arranque ----------
alCambiar();
if (lsGet("gym.gps", false) && perfil) setTimeout(iniciarGPS, 400);
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
window.__gym = { store, RETOS, TOTAL, FIREBASE_CONFIG };
