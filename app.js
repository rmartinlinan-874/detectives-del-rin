import { crearStore, guardarFotoLocal, leerFotoLocal, FIREBASE_CONFIG, ES_IOS, INSTALADA, hayEquipo, enlaceEquipo, unirse } from "./sync.js";

const G = window.GYM, AV = window.AVATARES, CASO = window.CASO;
const VERSION = "10"; // la misma que V en sw.js
const PIN_INICIAL = "2912"; // se cambia desde el modo organizador
const RADIO_CERCA = 200; // metros
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const OP = CASO.operacion;
// Tras la alarma de H. las dos pasan a llamarse por su nombre en clave en toda la app
const NOMBRES = {
  get irene() { return camuflaje() ? "Detective " + OP.irene.clave : "Irene"; },
  get julia() { return camuflaje() ? "Detective " + OP.julia.clave : "Julia"; },
  papa: "Organizador"
};
const nt = t => camuflaje() ? String(t ?? "").replace(/\bIrene\b/g, OP.irene.clave).replace(/\bJulia\b/g, OP.julia.clave) : t;
const MI_NIVEL = { irene: "Experta", julia: "Exploradora" };

// ---------- Índice de retos ----------
const RETOS = {};
G.lugares.forEach(l => l.retos.forEach(r => RETOS[r.id] = { r, sec: "lugar", lugar: l }));
G.comodines.forEach(g => g.retos.forEach(r => RETOS[r.id] = { r, sec: "comodines", grupo: g.grupo }));
G.viaje.forEach(g => g.retos.forEach(r => RETOS[r.id] = { r, sec: "viaje", grupo: g.grupo }));
RETOS[OP.mision.id] = { r: OP.mision, sec: "secreto", grupo: OP.titulo };
const TOTAL = Object.values(RETOS).reduce((s, x) => s + (x.sec === "secreto" ? 0 : x.r.c), 0);
const total = () => TOTAL + (camuflaje() ? OP.mision.c : 0); // la misión secreta no se cuenta hasta que salta la alarma

// ---------- Perfil de este móvil ----------
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let perfil = lsGet("gym.perfil", null); // { quien, at }
let seguirSafari = false; // iPhone: usarla en Safari sin instalar
let vistos = lsGet("gym.vistos", {});  // hitos ya mostrados en este móvil

// ---------- Estado compartido ----------
let S = null, store = null;
store = crearStore(st => { S = st; alCambiar(); }, (s, n) => pintarSync(s, n));

const cfg = () => Object.assign({ umbral: G.umbral, premioTitulo: "", premioMensaje: "", abrirPredicciones: false }, S.config.general || {});
const hecho = id => S.hechos[id];
const monedas = () => Object.keys(S.hechos).reduce((s, id) => s + (RETOS[id] ? RETOS[id].r.c : 0), 0);
const avatarDe = q => (S.jugadoras[q] && S.jugadoras[q].avatar != null) ? S.jugadoras[q].avatar : (q === "irene" ? 0 : 2);
const av = (q, size, disfraz = camuflaje()) => q === "papa" ? papaSVG(size) : AV.svg(avatarDe(q), size, disfraz ? OP[q].disfraz : "");
const letras = () => G.lugares.filter(l => hecho("caso-" + l.id)).length;
const operacion = () => letras() >= OP.letras;
// En los móviles de ellas nada cambia hasta que han visto la alarma
const camuflaje = () => !!S && operacion() && (perfil?.quien === "papa" || !!vistos.operacion);
function papaSVG(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size || 64}" height="${size || 64}"><rect width="100" height="100" fill="#111"/><text x="50" y="74" text-anchor="middle" font-size="66" font-family="Anton, Impact, sans-serif" fill="#fff">O</text></svg>`;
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
const VISTAS = { mapa: vistaMapa, comodines: () => vistaLista("comodines"), viaje: () => vistaLista("viaje"), caso: vistaCaso, album: vistaAlbum, aleman: vistaAleman, validar: vistaValidar };
function ruta() { const h = location.hash.slice(1); return VISTAS[h] && (h !== "validar" || perfil?.quien === "papa") ? h : "mapa"; }
let vistaActual = null;
function render() {
  if (ES_IOS && !INSTALADA && enlaceEquipo() && !seguirSafari) { $("#top").hidden = true; $("#tabs").hidden = true; return vistaInstalar(); }
  if (!perfil) { $("#top").hidden = true; $("#tabs").hidden = true; return vistaBienvenida(); }
  $("#top").hidden = false; $("#tabs").hidden = false;
  pintarCabecera();
  pintarPestana();
  const r = ruta();
  document.querySelectorAll("#tabs a").forEach(a => a.classList.toggle("on", a.dataset.t === (r === "viaje" ? "comodines" : r)));
  if (vistaActual !== r) { vistaActual = r; window.scrollTo(0, 0); }
  VISTAS[r]();
}
addEventListener("hashchange", () => { vistaActual = null; render(); });

let primeraVez = true;
function alCambiar() {
  if (!S || !store) return;
  // Si hay una hoja abierta, se repinta ella; la vista de debajo solo si no es el mapa (para no reiniciar el mapa)
  // Si el organizador ha reiniciado la partida, cada móvil empieza de cero y vuelve a elegir personaje
  const partida = cfg().partida || 0;
  if (partida > (vistos.partida || 0)) { vistos = { partida }; lsSet("gym.vistos", vistos); }
  if (perfil && (perfil.at || 0) < partida) {
    perfil = null; quienTmp = null; borrador = {}; lsSet("gym.perfil", null);
    hojaPila = []; $("#hoja").hidden = true; $("#alarma").hidden = true; $("#modal").hidden = true; document.body.style.overflow = "";
    vistaActual = null; mapa = null; render(); primeraVez = false; return;
  }
  if (perfil) pintarPestana();
  if (hojaPila.length) { pintarCabecera(); pintarHoja(); if (ruta() !== "mapa") render(); else actualizarListaMapa(); }
  else if (ruta() === "mapa" && mapa) { pintarCabecera(); actualizarListaMapa(); }
  else render();
  comprobarPredicciones();
  comprobarPremios();
  comprobarHitos(primeraVez);
  comprobarAlarma();
  primeraVez = false;
}

// ---------- Monedas: ellas las piden, el organizador las concede ----------
const pedido = id => (!hecho(id) && S.solicitudes[id] && !S.solicitudes[id].no) ? S.solicitudes[id] : null;
const rechazado = id => (!hecho(id) && S.solicitudes[id]?.no) ? S.solicitudes[id] : null;
const pendientes = () => Object.keys(S.solicitudes).filter(id => RETOS[id] && pedido(id)).sort((a, b) => S.solicitudes[a].at - S.solicitudes[b].at);
// Cada una escribe su respuesta. "resps" las guarda por separado y "resp" las junta en un texto
function pedir(id, texto, nota) {
  const prev = S.solicitudes[id] || {}, vale = !!pedido(id), resps = { ...(prev.resps || {}) };
  if (texto) resps[perfil.quien] = texto; else delete resps[perfil.quien];
  const d = { by: vale ? prev.by : perfil.quien, at: vale ? prev.at : Date.now() }, qs = ["irene", "julia"].filter(q => resps[q]);
  if (qs.length) { d.resps = resps; d.resp = qs.length > 1 ? qs.map(q => `${NOMBRES[q]}: ${resps[q]}`).join(" / ") : resps[qs[0]]; }
  if (nota || prev.nota) d.nota = nota || prev.nota;
  store.escribir("solicitudes", id, d);
}
// Los retos con solución o con algo que apuntar necesitan respuesta escrita; en los demás es opcional
const pideRespuesta = r => r.partes.some(p => p.a || p.respuestaLibre);
function verRespuestas(p) {
  const qs = ["irene", "julia"].filter(q => p.resps?.[q]);
  if (qs.length) return qs.map(q => `<p class="resp"><b>${NOMBRES[q]}:</b> ${esc(p.resps[q])}</p>`).join("");
  return p.resp ? `<p class="resp">${p.by && p.by !== "dos" ? `<b>${NOMBRES[p.by]}:</b> ` : ""}${esc(p.resp)}</p>` : "";
}
function conceder(id) {
  const p = S.solicitudes[id] || {}, d = { by: p.by || "dos", at: Date.now() };
  if (p.resp) d.resp = p.resp;
  if (p.resps) d.resps = p.resps;
  if (p.nota) d.nota = p.nota;
  store.escribir("hechos", id, d);
  if (S.solicitudes[id]) store.escribir("solicitudes", id, null);
  const c = RETOS[id].r.c; vibrar(60); lluviaMonedas(); toast(`+${c} moneda${c > 1 ? "s" : ""} para el equipo`);
}
function rechazar(id) { store.escribir("solicitudes", id, { ...S.solicitudes[id], no: Date.now() }); toast("Les aparecerá para que lo intenten otra vez"); }
// Validar en el móvil de ellas: sirve en el avión o si no hay conexión
function pedirPin(fn) {
  modal(`<h2>PIN del organizador</h2><form id="fval"><input class="campo-in" id="pval" type="password" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="PIN" style="text-align:center;font-size:28px;letter-spacing:10px"><button class="boton oro ancho" style="margin-top:12px">Dar las monedas</button></form><button class="discreto" data-ok>Cancelar</button>`);
  $("#pval").focus();
  $("#fval").onsubmit = e => { e.preventDefault(); if ($("#pval").value === (cfg().pin || PIN_INICIAL)) { $("#modal").hidden = true; fn(); } else { vibrar(200); toast("PIN incorrecto"); $("#pval").value = ""; } };
}
let avisados = null;
function pintarPestana() {
  const org = perfil?.quien === "papa", a = document.querySelector("#tabs a:last-child"), n = org ? pendientes().length : 0;
  a.dataset.t = org ? "validar" : "aleman"; a.setAttribute("href", "#" + a.dataset.t);
  a.lastChild.textContent = org ? `Validar${n ? ` (${n})` : ""}` : "Alemán";
  a.classList.toggle("avisa", n > 0);
  if (!org) { avisados = null; return; }
  const ids = pendientes(), nuevos = avisados ? ids.filter(i => !avisados.includes(i)) : []; avisados = ids;
  if (nuevos.length) { vibrar([80, 60, 80]); toast(`Piden monedas: ${RETOS[nuevos[0]].r.titulo}`); }
}
function vistaValidar() {
  const ids = pendientes();
  $("#view").innerHTML = `<div class="cabeza"><h1>Validar retos</h1><p>${ids.length ? "Ellas dicen que lo han conseguido. Tú decides." : "No hay nada pendiente. También puedes abrir cualquier reto y dar las monedas directamente."}</p></div>
    <div class="grupo">${ids.map(id => { const { r, lugar, grupo } = RETOS[id], p = S.solicitudes[id], fs = Object.values(S.fotos).filter(f => f.reto === id);
      return `<div class="caja"><div class="fila" style="flex-wrap:nowrap">${p.by === "dos" ? "" : av(p.by, 48)}<div><p class="kicker">${esc(lugar ? lugar.nombre : grupo)} · ${esc(hora(p.at))}</p><h3 style="margin:0">${esc(r.titulo)}</h3></div></div>
        <div class="respondido"><b>Lo que han respondido</b>${verRespuestas(p) || `<p>No han escrito nada. Pregúntaselo a ellas.</p>`}</div>${p.nota ? `<p><b>Nota:</b> ${esc(p.nota)}/10</p>` : ""}
        ${r.partes.filter(x => x.a).map(x => `<p style="font-size:15px"><b>Solución (${esc(x.nivel)}):</b> ${esc(x.a)}</p>`).join("")}
        ${fs.length ? `<div class="fotos">${fs.map(f => `<img src="${f.thumb}" alt="Foto del reto">`).join("")}</div>` : ""}
        <button class="boton oro ancho" data-si="${id}" style="margin-top:8px">Dar ${r.c} moneda${r.c > 1 ? "s" : ""}</button>
        <div class="fila" style="margin-top:8px"><button class="boton claro" data-no="${id}">Todavía no</button><button class="discreto" data-r="${id}">Ver el reto</button></div></div>`; }).join("")}
      <p style="margin-top:18px"><a href="#aleman">Ver el mini-diccionario de alemán</a></p></div>`;
  const v = $("#view");
  v.querySelectorAll("[data-si]").forEach(b => b.onclick = () => conceder(b.dataset.si));
  v.querySelectorAll("[data-no]").forEach(b => b.onclick = () => rechazar(b.dataset.no));
  v.querySelectorAll("[data-r]").forEach(b => b.onclick = () => abrirReto(b.dataset.r));
}

// ---------- Instalar en el iPhone y entrar en el equipo ----------
function vistaInstalar() {
  $("#view").innerHTML = `<section class="portada"><h1>Instala la app</h1><p>Hazlo desde Safari y sin cambiar de página.</p>
    <ol class="pasos"><li>Toca <b>Compartir</b>, el cuadrado con una flecha hacia arriba. Si no lo ves, está en el botón de los tres puntos.</li>
    <li>Baja y elige <b>Añadir a pantalla de inicio</b>.</li><li>Si sale <b>Abrir como app web</b>, déjalo activado. Toca <b>Añadir</b>.</li>
    <li>Cierra Safari y abre el icono <b>Detectives</b>.</li></ol>
    <button class="boton oro ancho" id="copiar">Copiar el enlace del equipo</button><p>Cópialo por si la app te lo pide al abrirla.</p>
    <button class="discreto" id="seguir" style="color:inherit">Seguir en Safari sin instalar</button></section>`;
  $("#copiar").onclick = async () => { try { await navigator.clipboard.writeText(location.href); toast("Enlace copiado"); } catch { toast("No se ha podido copiar"); } };
  $("#seguir").onclick = () => { seguirSafari = true; lsSet("gym.sinInstalar", 1); render(); };
}
function pedirEnlace() {
  modal(`<h2>Entrar en el equipo</h2><p>Pega aquí el enlace que os ha mandado el organizador.</p><form id="fenl"><input class="campo-in" id="enl" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Enlace del equipo"><button class="boton oro ancho" style="margin-top:12px">Entrar</button></form><button class="discreto" data-ok>Cancelar</button>`);
  $("#fenl").onsubmit = e => { e.preventDefault(); if (!unirse($("#enl").value)) toast("Ese enlace no vale. Cópialo entero."); };
}

// ---------- Bienvenida ----------
let elegido = null, quienTmp = null;
function vistaBienvenida() {
  const v = $("#view");
  if (!quienTmp) {
    v.innerHTML = `<section class="portada cartel"><div class="escena"><h1>Las<br>Detectives<br>del Rin</h1><span class="pinta" aria-hidden="true">H.</span>${skyline()}</div>
      <div class="entrada"><p>Alguien en Colonia sabe que venís. Superad retos juntas, descifrad sus mensajes y conseguid ${cfg().umbral} monedas para abrir la caja fuerte.</p>
      <p><b>¿Quién lleva este móvil?</b></p>
      <div class="quien">
        <button data-q="irene">${NOMBRES.irene}</button><button data-q="julia">${NOMBRES.julia}</button>
        <button class="papa" data-q="papa">Organizador</button>
      </div>${hayEquipo() ? "" : `<p>Este móvil aún no está conectado con los demás.</p><button class="boton claro ancho" id="unirme">Pegar el enlace del equipo</button>`}</div></section>`;
    const un = $("#unirme"); if (un) un.onclick = pedirEnlace;
    v.querySelectorAll("[data-q]").forEach(b => b.onclick = () => { quienTmp = b.dataset.q; elegido = S.jugadoras[quienTmp]?.avatar ?? null; vistaBienvenida(); });
    return;
  }
  if (quienTmp === "papa") {
    v.innerHTML = `<section class="portada"><h1>Organizador</h1><p>Escribe el PIN. Desde aquí das las monedas y eliges el premio.</p>
      <form id="fpin" class="pin"><input id="pin" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="PIN"></form>
      <div class="fila"><button class="boton oro" id="okpin">Entrar</button><button class="boton claro" id="volver">Volver</button></div></section>`;
    const ok = () => { if ($("#pin").value === (cfg().pin || PIN_INICIAL)) { perfil = { quien: "papa", at: Date.now() }; lsSet("gym.perfil", perfil); quienTmp = null; render(); } else { toast("PIN incorrecto"); vibrar(200); } };
    $("#fpin").onsubmit = e => { e.preventDefault(); ok(); };
    $("#okpin").onclick = ok; $("#volver").onclick = () => { quienTmp = null; vistaBienvenida(); };
    $("#pin").focus();
    return;
  }
  const otra = quienTmp === "irene" ? "julia" : "irene";
  const deOtra = S.jugadoras[otra]?.avatar;
  v.innerHTML = `<section class="portada">
    <h1>${NOMBRES[quienTmp]}, elige tu cara</h1>
    <p>Con ella firmarás cada reto. Puedes cambiarla cuando quieras.</p>
    <div class="elige">${AV.lista.map((a, i) => `<button data-a="${i}" class="${elegido === i ? "sel" : ""}" aria-label="${esc(a.nombre)}">${AV.svg(i, 80, camuflaje() ? OP[quienTmp].disfraz : "")}<span>${esc(a.nombre)}</span>${deOtra === i ? `<em class="de">${NOMBRES[otra]}</em>` : ""}</button>`).join("")}</div>
    <div class="fila pegado"><button class="boton oro" id="listo" ${elegido == null ? "disabled" : ""}>Empezar</button><button class="boton claro" id="volver">Volver</button></div>
  </section>`;
  v.querySelectorAll("[data-a]").forEach(b => b.onclick = () => { elegido = +b.dataset.a; vistaBienvenida(); });
  $("#volver").onclick = () => { quienTmp = null; vistaBienvenida(); };
  $("#listo").onclick = () => {
    store.escribir("jugadoras", quienTmp, { avatar: elegido, at: Date.now() });
    perfil = { quien: quienTmp, at: Date.now() }; lsSet("gym.perfil", perfil); quienTmp = null;
    location.hash = "#mapa"; render();
    toast(`Estás dentro, ${NOMBRES[perfil.quien]}`);
  };
}
function skyline() {
  // Catedral, puente y casas del Rin en plantilla
  const torre = x => `<path d="M${x} 210V96l4-6 3-22 3 10 9-62 9 62 3-10 3 22 4 6V210Z"/>`;
  const hueco = x => `<path d="M${x + 13} 124q6-14 12 0v26h-12ZM${x + 13} 160q6-14 12 0v34h-12ZM${x + 17} 66l2-18 2 18v18h-4Z"/>`;
  return `<svg viewBox="0 0 390 230" aria-hidden="true">
    <g fill="#111">${torre(90)}${torre(136)}<path d="M126 210V112l12-22 12 22v98Z"/>
      <path d="M174 210v-62l6-8 5-20 5 20h38l8 14v56Z"/>
      <path d="M0 210v-46l10-12 10 12v-10l11-13 11 13v14l10-12 10 12v-8l10-12 12 12v52Z"/>
      <path d="M0 208H390V230H0Z"/></g>
    <g fill="none" stroke="#111"><path d="M236 206Q266 128 296 206M288 206Q318 128 348 206M340 206Q370 128 400 206" stroke-width="7"/>
      <path d="M251 206v-30M266 206v-39M281 206v-30M303 206v-30M318 206v-39M333 206v-30M355 206v-30M370 206v-39M385 206v-30" stroke-width="3"/></g>
    <g fill="#e4002b">${hueco(90)}${hueco(136)}<path d="M133 210v-24q5-10 10 0v24ZM133 130a5 5 0 1 0 10 0a5 5 0 1 0-10 0Z"/>
      <path d="M182 196v-28q4-8 8 0v28ZM198 196v-28q4-8 8 0v28ZM214 196v-28q4-8 8 0v28Z"/>
      <path d="M7 176h6v8H7ZM28 172h6v8h-6ZM28 188h6v8h-6ZM49 180h6v8h-6ZM71 176h6v8h-6ZM7 192h6v8H7ZM71 192h6v8h-6Z"/></g>
    <path d="M0 217h60M84 217h110M220 217h40M286 217h104M30 224h90M150 224h60M240 224h110" stroke="#fff" stroke-width="2"/></svg>`;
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
    <p class="pad" style="color:var(--gris);font-size:15px;margin:0">Sin orden ni horario: id a los sitios que os apetezca y haced los retos que queráis. Hay ${total()} monedas y con ${cfg().umbral} se abre la caja fuerte.</p>`;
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
    const h = [G.hotel.lat, G.hotel.lng];
    L.marker(h, { icon: L.divIcon({ className: "", html: `<div class="pin-lugar hotel"><b>H</b></div>`, iconSize: [34, 34], iconAnchor: [17, 34] }) }).addTo(mapa).bindTooltip("Hotel");
    G.lugares.forEach(l => {
      l.puntos.forEach((p, i) => {
        const m = L.marker(p, { icon: iconoLugar(l) }).addTo(mapa);
        m.on("click", () => abrirLugar(l.id));
        (marcadores[l.id] = marcadores[l.id] || []).push(m);
      });
    });
    const b = L.latLngBounds(G.lugares.flatMap(l => l.puntos).concat([h]));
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
  if (!capaYo) capaYo = L.circleMarker(posicion, { radius: 9, color: "#fff", weight: 3, fillColor: "#0067c5", fillOpacity: 1 }).addTo(mapa);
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
    gpsError = e.code === 1 ? `No hay permiso de ubicación. Actívalo en ${ES_IOS ? "Ajustes > Privacidad y seguridad > Localización > Sitios web de Safari" : "los ajustes del navegador"} para ver las distancias.` : "No encuentro la ubicación ahora mismo.";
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
let hayNueva = false; // versión nueva lista: se carga al cerrar la hoja abierta
function cerrarHoja() { if (hayNueva) return location.reload(); hojaPila = []; $("#hoja").hidden = true; document.body.style.overflow = ""; render(); }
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
  ({ lugar: hojaLugar, reto: hojaReto, foto: hojaFoto, ajustes: hojaAjustes, diploma: hojaDiploma, cofre: hojaCofre, mensaje: hojaMensaje, azar: hojaAzar, cartel: hojaCartel })[top.tipo](cuerpo, top);
  cuerpo.scrollTop = mismo ? sc : 0;
  pintarHoja.ultima = clave;
}

function filaReto(r) {
  const h = hecho(r.id), T = G.tipos[r.t];
  return `<button class="reto ${h ? "hecho" : ""}" data-r="${r.id}">
    <span class="txt"><span><span class="chip">${T.nombre}</span>${r.opcional ? `<span class="chip gris">Opcional</span>` : ""}${r.dentro ? `<span class="chip gris">Dentro</span>` : ""}</span>
    <span class="tit">${esc(r.titulo)}</span></span>
    ${h ? `<span class="check">Hecho</span>` : pedido(r.id) ? `<span class="espera">Pedido</span>` : `<span class="vale"><span class="moneda"></span>${r.c}</span>`}
  </button>`;
}

function hojaLugar(c, { id }) {
  const l = G.lugares.find(x => x.id === id);
  const { d, p } = puntoMasCercano(l);
  const pr = progLugar(l);
  c.innerHTML = `<p class="kicker">Lugar ${l.n} · ${esc(l.aleman)}${d != null ? ` · a ${fmtDist(d)}` : ""}</p>
    <h2>${esc(l.nombre)}</h2>
    <div class="fila"><a class="boton azul" href="${rutaURL(p)}" target="_blank" rel="noopener">Cómo llegar</a><span style="font-weight:700;color:var(--gris)">${pr.n} de ${pr.t} retos hechos</span></div>
    <div class="caja llegada"><h3>Al llegar</h3><p>${esc(l.llegada)}</p></div>
    ${avisoCaso(l.id)}
    ${l.aviso ? `<div class="caja aviso">${esc(l.aviso)}</div>` : ""}
    <h3 style="margin-top:16px">Retos</h3>
    ${l.retos.map(filaReto).join("")}`;
  c.querySelectorAll("[data-r]").forEach(b => b.onclick = () => abrirReto(b.dataset.r));
  const vm = c.querySelector("[data-caso]"); if (vm) vm.onclick = () => abrirHoja({ tipo: "mensaje", id: vm.dataset.caso });
}

let desvelado = {}; // pistas abiertas
let borrador = {};  // respuestas a medio escribir por reto
function hojaReto(c, { id }) {
  const { r, lugar, grupo } = RETOS[id];
  const T = G.tipos[r.t], h = hecho(id), yo = perfil.quien;
  const fotos = Object.entries(S.fotos).filter(([, f]) => f.reto === id).sort((a, b) => a[1].at - b[1].at);
  const b = borrador[id] || {};
  let html = `<p class="kicker">${esc(lugar ? lugar.nombre : grupo)}</p>
    <div><span class="chip">${T.nombre}</span>${r.opcional ? `<span class="chip gris">Opcional</span>` : ""}${r.dentro ? `<span class="chip gris">Dentro</span>` : ""}
    <span class="vale" style="display:inline-flex;margin-left:6px"><span class="moneda"></span>${r.c} moneda${r.c > 1 ? "s" : ""}</span></div>
    <h2 style="margin-top:8px">${esc(r.titulo)}</h2>
    ${r.donde ? `<p><b>Dónde:</b> ${esc(r.donde)}</p>` : ""}
    ${r.texto ? `<p style="font-size:17px">${esc(nt(r.texto))}</p>` : ""}`;
  if (r.duo) {
    if (yo === "papa") html += `<div class="duo"><p><b>Móvil de ${NOMBRES.irene}:</b> ${esc(nt(r.duo.irene))}</p><p><b>Móvil de ${NOMBRES.julia}:</b> ${esc(nt(r.duo.julia))}</p></div>`;
    else html += `<div class="duo"><p><b>Reto a dos. Tu mitad, ${NOMBRES[yo]}:</b></p><p style="font-size:17px">${esc(nt(r.duo[yo]))}</p>${r.predicciones ? "" : `<p style="font-size:14px">${NOMBRES[yo === "irene" ? "julia" : "irene"]} tiene la otra mitad en su móvil. ¡Hablad!</p>`}</div>`;
  }
  r.partes.forEach((p, i) => {
    const mia = MI_NIVEL[yo] === p.nivel;
    const kp = `${id}:${i}:p`;
    const verA = h || yo === "papa"; // ellas ven la solución al recibir las monedas
    html += `<div class="parte ${mia ? "mia" : ""}"><div class="nivel">${esc(p.nivel)}${mia ? " · tu parte" : ""}</div><p>${esc(nt(p.q))}</p>
      <div class="mini">${p.pista && !desvelado[kp] ? `<button data-pista="${kp}">Pista</button>` : ""}</div>
      ${p.pista && desvelado[kp] ? `<div class="desvela pista">Pista: ${esc(p.pista)}</div>` : ""}
      ${p.a && verA ? `<div class="desvela">Respuesta: ${esc(p.a)}</div>` : ""}
      ${p.nota && !h && !pedido(id) && yo !== "papa" ? `<label class="campo">Nota del 1 al 10</label><div class="nota">${[1,2,3,4,5,6,7,8,9,10].map(n => `<button data-nota="${n}" class="${b.nota === n ? "sel" : ""}">${n}</button>`).join("")}</div>` : ""}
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
    html += `<div class="hechopor">${quien && quien !== "dos" ? av(quien, 40) : av("irene", 40)}<span>¡Conseguido! ${quien === "dos" ? "Por las dos" : (NOMBRES[quien] || "El equipo")} · ${esc(hora(h.at))}${h.nota ? `<br>Nota: ${h.nota}/10` : ""}</span></div>${h.resp ? `<div class="respondido"><b>${yo === "papa" ? "Lo que respondieron" : "Lo que respondisteis"}</b>${verRespuestas(h)}</div>` : ""}
      <div class="caja historia"><h3>Lo que no sale en el cartel</h3><p>${esc(r.historia)}</p></div>${lugar ? avisoCaso(lugar.id) : ""}
      ${yo === "papa" ? `<button class="discreto" id="desmarcar">Quitar estas monedas</button>` : ""}`;
  } else if (yo === "papa") {
    const p = pedido(id);
    if (p) html += `<div class="respondido"><b>Lo que han respondido</b>${verRespuestas(p) || `<p>No han escrito nada. Pregúntaselo a ellas.</p>`}${p.nota ? `<p><b>Nota:</b> ${esc(p.nota)}/10</p>` : ""}</div>`;
    html += `<div class="conseguido"><button class="boton oro ancho" id="dar">Dar ${r.c} moneda${r.c > 1 ? "s" : ""}</button>${pedido(id) ? `<button class="boton claro ancho" id="nodar" style="margin-top:8px">Todavía no</button>` : ""}</div>`;
  } else {
    const p = pedido(id), no = rechazado(id), hay = pideRespuesta(r), previa = (p || no)?.resps?.[yo] || "";
    const campo = `<label class="campo" for="resp-${id}">${hay ? "Tu respuesta" : "Cuéntale cómo ha ido (opcional)"}</label><textarea class="campo-in" id="resp-${id}" maxlength="300" placeholder="${hay ? "El organizador la leerá para daros las monedas" : ""}">${esc(b.resp ?? previa)}</textarea>`;
    if (no) html += `<div class="caja aviso"><b>Todavía no.</b> El organizador quiere que lo intentéis otra vez.</div>`;
    if (p) html += `<div class="caja historia"><h3>Monedas pedidas</h3><p>Llegarán cuando el organizador lo valide.</p>${verRespuestas(p)}</div>${r.predicciones ? "" : `${campo}<button class="boton oro ancho" id="hecho" style="margin:10px 0">${previa ? "Cambiar mi respuesta" : "Añadir mi respuesta"}</button>`}<button class="boton claro ancho" id="validarAqui">Validar en este móvil con el PIN</button>`;
    else if (!r.predicciones) html += `${campo}
      <div class="conseguido"><button class="boton oro ancho" id="hecho">Conseguido: pedir ${r.c} moneda${r.c > 1 ? "s" : ""}</button></div>`;
  }
  c.innerHTML = html;

  const vm = c.querySelector("[data-caso]"); if (vm) vm.onclick = () => abrirHoja({ tipo: "mensaje", id: vm.dataset.caso });
  c.querySelectorAll("[data-pista]").forEach(x => x.onclick = () => { desvelado[x.dataset.pista] = 1; pintarHoja(); });
  c.querySelectorAll("[data-nota]").forEach(x => x.onclick = () => { borrador[id] = { ...(borrador[id] || {}), nota: +x.dataset.nota }; pintarHoja(); });
  const ri = c.querySelector(`#resp-${CSS.escape(id)}`); if (ri) ri.oninput = () => { borrador[id] = { ...(borrador[id] || {}), resp: ri.value }; };
  c.querySelectorAll("[data-hablar]").forEach(x => x.onclick = () => hablar(x.dataset.hablar));
  c.querySelectorAll("[data-cam]").forEach(x => x.onclick = () => pedirFoto(id, x.dataset.cam));
  c.querySelectorAll("[data-foto]").forEach(x => x.onclick = () => abrirHoja({ tipo: "foto", id: x.dataset.foto }));
  const bh = c.querySelector("#hecho");
  if (bh) bh.onclick = () => {
    const x = borrador[id] || {}, ya = !!pedido(id), texto = (ri?.value || "").trim().slice(0, 300);
    if (!texto && (ya || pideRespuesta(r))) { toast("Escribe antes tu respuesta"); ri?.focus(); return; }
    if (!ya && !x.nota && r.partes.some(q => q.nota)) { toast("Falta la nota del 1 al 10"); return; }
    document.activeElement?.blur(); delete borrador[id];
    pedir(id, texto, x.nota); vibrar(60); toast(ya ? "Respuesta enviada" : "Monedas pedidas");
  };
  const va = c.querySelector("#validarAqui"); if (va) va.onclick = () => pedirPin(() => conceder(id));
  const da = c.querySelector("#dar"); if (da) da.onclick = () => conceder(id);
  const nd = c.querySelector("#nodar"); if (nd) nd.onclick = () => rechazar(id);
  const dm = c.querySelector("#desmarcar");
  if (dm) dm.onclick = () => confirmar("¿Quitar las monedas de este reto? Las fotos se quedan.", "Quitar", () => store.escribir("hechos", id, null));
}

// ---------- Predicciones secretas ----------
const prediccionesAbiertas = () => cfg().abrirPredicciones || new Date() >= new Date(2027, 0, 1);
function bloquePredicciones() {
  const yo = perfil.quien, P = S.predicciones;
  const estado = q => P[q] ? `<b>${NOMBRES[q]}:</b> guardadas` : `<b>${NOMBRES[q]}:</b> todavía no ha escrito las suyas`;
  let h = `<div class="caja"><p>${estado("irene")}</p><p>${estado("julia")}</p></div>`;
  if (prediccionesAbiertas() && (P.irene || P.julia)) {
    h += `<div class="caja historia"><h3>¡Predicciones abiertas!</h3>${["irene", "julia"].filter(q => P[q]).map(q => `<p><b>${NOMBRES[q]}</b></p>${P[q].items.map((t, i) => `<label class="palabra" style="gap:10px"><input type="checkbox" data-hit="${q}:${i}" ${P[q].hits && P[q].hits[i] ? "checked" : ""} style="width:24px;height:24px"><span style="font-weight:700">${esc(t)}</span></label>`).join("")}`).join("")}<p style="font-size:14px">Marcad las que habéis acertado: salen en el diploma.</p></div>`;
  } else if (yo !== "papa" && !P[yo]) {
    const b = borrador.pred || ["", "", ""];
    h += `<div class="caja"><h3>Tus 3 predicciones secretas</h3>${[0, 1, 2].map(i => `<input class="campo-in" id="pred${i}" style="margin:6px 0" maxlength="120" placeholder="Predicción ${i + 1}" value="${esc(b[i])}">`).join("")}
      <button class="boton oro ancho" id="guardarPred" style="margin-top:8px">Guardar en secreto</button></div>`;
  } else if (!prediccionesAbiertas()) {
    h += `<p>Se abren el 1 de enero (o cuando el organizador lo decida).</p>`;
  }
  setTimeout(() => {
    const g = $("#guardarPred");
    if (g) {
      [0, 1, 2].forEach(i => { const e = $("#pred" + i); e.oninput = () => { borrador.pred = [0, 1, 2].map(j => $("#pred" + j).value); }; });
      g.onclick = () => {
        const items = [0, 1, 2].map(i => $("#pred" + i).value.trim()).filter(Boolean);
        if (items.length < 3) { toast("Escribe las 3 predicciones"); return; }
        store.escribir("predicciones", perfil.quien, { items, at: Date.now() });
        delete borrador.pred; toast("Guardadas en secreto hasta el final del viaje");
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
  if (S.predicciones.irene && S.predicciones.julia && !hecho("vi-predicciones") && !S.solicitudes["vi-predicciones"] && perfil && perfil.quien !== "papa")
    store.escribir("solicitudes", "vi-predicciones", { by: "dos", at: Date.now() });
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
    <div class="fila" style="margin-top:12px"><button class="boton oro" id="hacerCartel">Convertir en cartel</button><a class="boton azul" id="bajar" download="detectives-del-rin-${esc(id)}.jpg" href="${f.thumb}">Guardar en el móvil</a>
    ${x ? `<button class="boton claro" id="irReto">Ver el reto</button>` : ""}</div>
    <p id="notaCalidad" style="font-size:14px;color:var(--gris)"></p>
    <button class="discreto" id="borrarFoto">Borrar esta foto</button>`;
  $("#hacerCartel").onclick = () => abrirHoja({ tipo: "cartel", id });
  const full = await leerFotoLocal(id);
  if (!$("#fotoGrande")) return;
  if (full) { const u = URL.createObjectURL(full); $("#fotoGrande").src = u; $("#bajar").href = u; }
  if (ES_IOS) {
    const b = full || await (await fetch(f.thumb)).blob(), bj = $("#bajar");
    if (bj) bj.onclick = e => { e.preventDefault(); guardarImagen(b, "foto-detectives-del-rin.jpg"); };
  }
  if (!full && $("#notaCalidad")) $("#notaCalidad").textContent = "Esta foto se hizo con el otro móvil: aquí se ve en tamaño pequeño. La original está en ese móvil.";
  const ir = $("#irReto"); if (ir) ir.onclick = () => abrirReto(f.reto);
  $("#borrarFoto").onclick = () => confirmar("¿Borrar esta foto del álbum de las dos?", "Borrar", () => { store.escribir("fotos", id, null); atrasHoja(); });
}

// ---------- Listas: comodines y viaje ----------
function vistaLista(sec) {
  const grupos = sec === "comodines" ? G.comodines : G.viaje;
  $("#view").innerHTML = `<div class="cabeza"><h1>${sec === "comodines" ? "En cualquier sitio" : "Málaga y el vuelo"}</h1>
      <p>${sec === "comodines" ? "Para el hotel, las comidas, el tranvía o la calle." : "Funcionan sin conexión, también en modo avión."}</p>
      ${sec === "comodines" ? `<button class="boton azul" id="azar" style="margin-top:14px">Sacar un reto al azar</button>` : ""}</div>
    <div class="partes2"><a href="#comodines" class="${sec === "comodines" ? "on" : ""}">En Colonia</a><a href="#viaje" class="${sec === "viaje" ? "on" : ""}">Antes de llegar</a></div>
    ${sec === "comodines" && camuflaje() ? `<div class="grupo"><h2>${esc(OP.titulo)}</h2>${filaReto(OP.mision)}</div>` : ""}
    ${grupos.map(g => `<div class="grupo"><h2>${esc(g.grupo)}</h2>${g.retos.map(filaReto).join("")}</div>`).join("")}`;
  $("#view").querySelectorAll("[data-r]").forEach(b => b.onclick = () => abrirReto(b.dataset.r));
  const az = $("#azar"); if (az) az.onclick = () => abrirHoja({ tipo: "azar", id: String(Date.now()) });
}

// ---------- Álbum ----------
function vistaAlbum() {
  const fotos = Object.entries(S.fotos).sort((a, b) => b[1].at - a[1].at);
  const c = monedas(), u = cfg().umbral;
  $("#view").innerHTML = `<div class="cabeza"><h1>Álbum del viaje</h1><p>${fotos.length} foto${fotos.length === 1 ? "" : "s"} · ${(n => `${n} reto${n === 1 ? "" : "s"} conseguido${n === 1 ? "" : "s"}`)(Object.keys(S.hechos).filter(k => RETOS[k]).length)} · ${c} monedas</p>
      <div class="fila" style="margin-top:12px"><button class="boton oro" id="verDiploma">Diploma</button>${c >= u ? `<button class="boton claro" id="verCofre">Caja fuerte</button>` : ""}</div></div>
    ${fotos.length ? `<div class="album">${fotos.map(([id, f]) => `<button data-foto="${id}" aria-label="Ver foto"><img src="${f.thumb}" alt="" loading="lazy"><span class="quien-foto">${f.by && f.by !== "papa" ? av(f.by, 24) : ""}</span></button>`).join("")}</div>`
      : `<p class="vacio">Todavía no hay fotos. Las que hagáis aparecerán aquí y podréis convertirlas en carteles.</p>`}`;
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

// ---------- Monedas recién concedidas: salta la historia en los móviles de ellas ----------
// Espera a que no haya otra ventana abierta ni estén escribiendo (como mucho 20 segundos)
function cuandoLibre(fn, n = 0) {
  const escribe = /INPUT|TEXTAREA/.test(document.activeElement?.tagName || "") && n < 40;
  if (!$("#modal").hidden || !$("#alarma").hidden || escribe) return setTimeout(() => cuandoLibre(fn, n + 1), 500);
  fn();
}
const sinVer = () => Object.keys(S.hechos).filter(id => RETOS[id] && vistos["r-" + id] !== S.hechos[id].at).sort((a, b) => S.hechos[a].at - S.hechos[b].at);
function comprobarPremios() {
  if (!perfil || perfil.quien === "papa" || comprobarPremios.t || !sinVer().length) return;
  comprobarPremios.t = setTimeout(() => cuandoLibre(() => {
    comprobarPremios.t = null;
    const ids = perfil && perfil.quien !== "papa" ? sinVer() : []; if (!ids.length) return;
    // En un móvil que llega tarde con muchos retos hechos solo se enseña el último
    const id = ids.length > 5 ? ids[ids.length - 1] : ids[0];
    (ids.length > 5 ? ids : [id]).forEach(k => vistos["r-" + k] = S.hechos[k].at); lsSet("gym.vistos", vistos);
    const { r, lugar } = RETOS[id], sol = r.partes.filter(p => p.a), msg = lugar && tieneMensaje(lugar.id) && !descifrado(lugar.id);
    // Si con estas monedas se llega a 15, 30 o 40, el aviso va en esta misma ventana
    const ultimo = !sinVer().length, hito = ultimo ? hitoPend : null; if (hito) { hitoPend = null; confeti(); }
    vibrar([60, 60, 120]); lluviaMonedas();
    modal(`<div class="gana"><span class="moneda"></span>+${r.c} moneda${r.c > 1 ? "s" : ""}</div><h2>${esc(r.titulo)}</h2>
      <div style="text-align:left">${sol.length ? `<h3>La respuesta</h3>${sol.map(p => `<p>${sol.length > 1 ? `<b>${esc(p.nivel)}:</b> ` : ""}${esc(nt(p.a))}</p>`).join("")}` : ""}
      ${r.historia ? `<h3>Lo que no sale en el cartel</h3><p>${esc(r.historia)}</p>` : ""}${hito ? `<div class="respondido"><h3>${esc(hito.titulo)}</h3><p>${esc(hito.texto)}</p></div>` : ""}</div>
      ${msg ? `<button class="boton azul ancho" id="premioH" style="margin-bottom:10px">H. ha dejado un mensaje aquí</button>` : ""}<button class="boton oro ancho" id="premioOk">¡Bien!</button>`);
    $("#modalCaja").scrollTop = 0;
    $("#premioOk").onclick = () => { $("#modal").hidden = true; comprobarPremios(); };
    if (msg) $("#premioH").onclick = () => { $("#modal").hidden = true; abrirHoja({ tipo: "mensaje", id: lugar.id }); comprobarPremios(); };
  }), 600);
}

// ---------- Hitos y cofre ----------
let hitoPend = null;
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
  if (k === "cofre") { setTimeout(() => cuandoLibre(() => abrirHoja({ tipo: "cofre", id: "c" })), inicial ? 300 : 900); return; }
  const H = G.hitos[h];
  if (sinVer().length) { hitoPend = H; return; }
  setTimeout(() => cuandoLibre(() => modal(`<div class="big">${h}</div><h2>${esc(H.titulo)}</h2><p>${esc(H.texto)}</p><button class="boton oro ancho" data-ok>¡Seguimos!</button>`) || confeti()), inicial ? 300 : 900);
}
let unMovil = false;
function hojaCofre(c) {
  const k = cfg(), yo = perfil.quien;
  if (yo !== "papa" && !hecho("caja-codigo")) return hojaCaja(c);
  const titulo = k.premioTitulo || "Premio sorpresa";
  const msg = k.premioMensaje || "La caja está abierta. Enseñad esta pantalla y reclamad vuestro premio.";
  c.innerHTML = `<p class="kicker">Caja fuerte abierta</p><div class="premio">${esc(titulo)}</div><p class="mensaje">${esc(msg)}</p>
    <button class="boton oro ancho" id="aDiploma" style="margin-top:14px">Ver el diploma</button>
    <p style="color:var(--gris);font-size:15px">Podéis seguir: todas las monedas cuentan para el diploma.</p>`;
  $("#aDiploma").onclick = () => abrirHoja({ tipo: "diploma", id: "d" });
  if (!hojaCofre.c) { hojaCofre.c = 1; confeti(); }
}
// Irene ve la mitad de arriba de cada cifra y Julia la de abajo: hay que juntar los móviles
const SEG = { 0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg", 6: "acdefg", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
function medioDigito(n, abajo) {
  const F = { a: [10, 0, 40, 9], f: [0, 10, 9, 38], b: [51, 10, 9, 38], g: [10, 49, 40, 9], e: [0, 0, 9, 38], c: [51, 0, 9, 38], d: [10, 39, 40, 9] };
  const on = [...(abajo ? "ecd" : "afbg")].filter(s => SEG[n].includes(s));
  return `<svg viewBox="0 0 60 ${abajo ? 50 : 59}" fill="#ff3b4e">${on.map(s => `<rect x="${F[s][0]}" y="${F[s][1]}" width="${F[s][2]}" height="${F[s][3]}"/>`).join("")}</svg>`;
}
function hojaCaja(c) {
  const yo = perfil.quien, arriba = yo === "irene";
  const media = cl => `<div class="media ${cl}" aria-hidden="true">${[...CASO.caja].map(n => medioDigito(n, cl === "abajo")).join("")}</div>`;
  c.innerHTML = `<p class="kicker">Tenéis las monedas. Falta la clave.</p><h2>La caja fuerte</h2>
    <p style="font-size:18px">Este móvil solo tiene ${arriba ? "la mitad de arriba" : "la mitad de abajo"} de cada cifra. ${NOMBRES[arriba ? "julia" : "irene"]} tiene la otra. ${arriba ? "Pon tu móvil encima del suyo" : "Pon tu móvil debajo del suyo"} y juntad las dos franjas negras.</p>
    ${unMovil ? media("") + media("abajo") : media(arriba ? "" : "abajo")}
    <form id="fcaja"><label class="campo" for="clave">Clave de 4 cifras</label><input class="campo-in" id="clave" inputmode="numeric" maxlength="4" autocomplete="off" style="font:400 32px var(--t);letter-spacing:10px;text-align:center">
    <button class="boton oro ancho" style="margin-top:12px">Abrir</button></form>
    ${unMovil ? "" : `<button class="discreto" id="unMovil">Solo tenemos un móvil a mano</button>`}`;
  $("#fcaja").onsubmit = e => {
    e.preventDefault(); const i = $("#clave");
    if (i.value.trim() !== CASO.caja) { vibrar(200); toast("No se abre. Mirad bien las dos mitades."); i.classList.remove("sacudir"); void i.offsetWidth; i.classList.add("sacudir"); return; }
    i.blur(); vibrar([60, 60, 200]); store.escribir("hechos", "caja-codigo", { by: yo, at: Date.now() });
  };
  const u = $("#unMovil"); if (u) u.onclick = () => { unMovil = true; pintarHoja(); };
}

// ---------- Caso H. ----------
const LUG = id => G.lugares.find(l => l.id === id);
const tieneMensaje = id => perfil.quien === "papa" || LUG(id).retos.some(r => hecho(r.id));
const descifrado = id => hecho("caso-" + id);
const resuelto = () => hecho("caso-palabra");
const sinTilde = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const cesar = (t, n) => sinTilde(t).replace(/[A-Z]/g, x => String.fromCharCode((x.charCodeAt(0) - 65 + n + 26) % 26 + 65));
function avisoCaso(id) {
  if (!tieneMensaje(id)) return "";
  return `<button class="boton azul ancho" data-caso="${id}" style="margin:14px 0 0">${descifrado(id) ? "Releer el mensaje de H." : "H. ha dejado un mensaje aquí"}</button>`;
}
function vistaCaso() {
  const n = G.lugares.filter(l => descifrado(l.id)).length, fin = resuelto(), org = perfil.quien === "papa", ahora = new Date();
  const vis = CASO.senales.filter(x => org || ahora >= new Date(x.desde)), prox = CASO.senales.find(x => ahora < new Date(x.desde));
  $("#view").innerHTML = `<div class="cabeza caso"><span class="firma" aria-hidden="true">H.</span><h1>¿Quién es H.?</h1><p>${esc(CASO.intro)}</p></div>
    <div class="letras" aria-label="Letras descubiertas">${G.lugares.map(l => { const d = fin || descifrado(l.id); return `<span class="${d ? "si" : tieneMensaje(l.id) ? "lista-ya" : ""}">${d ? CASO.mensajes[l.id].letra : l.n}</span>`; }).join("")}</div>
    <div class="grupo">
    ${fin ? `<div class="caja historia"><div class="manus">${esc(CASO.final)}</div></div>${camuflaje() ? `<div class="caja posdata"><div class="manus">${esc(OP.confesion)}</div></div>` : ""}` : n >= 4 ? `<form id="fpal" class="caja"><label class="campo" for="palabra" style="margin-top:0">¿Qué palabra alemana forman las 8 letras?</label><input class="campo-in" id="palabra" autocomplete="off" autocapitalize="characters" maxlength="12"><button class="boton oro ancho" style="margin-top:10px">Resolver el caso</button></form>` : `<p>Con 4 letras ya podéis intentar adivinar la palabra. No hace falta ir a los 8 lugares.</p>`}
    ${camuflaje() ? `<h2>${esc(OP.titulo)}</h2>${(perfil.quien === "julia" ? ["julia", "irene"] : ["irene", "julia"]).map(carne).join("")}${filaReto(OP.mision)}` : ""}
    ${org ? `<div class="caja aviso"><b>${esc(OP.titulo)}</b><p>${operacion() ? "La alarma ya ha saltado." : `La alarma saltará sola en sus móviles cuando tengan ${OP.letras} letras. Llevan ${n}.`}</p><button class="boton claro" id="verAlarma">Ver la alarma</button></div>` : ""}
    <h2>Mensajes</h2>${G.lugares.map(l => { const t = tieneMensaje(l.id), d = descifrado(l.id);
      return `<button class="reto ${d ? "hecho" : ""}" ${t ? `data-caso="${l.id}"` : `data-lug="${l.id}"`}><span class="num">${l.n}</span><span class="txt"><b>${esc(l.nombre)}</b><br><span style="color:var(--gris);font-size:15px">${d ? "Descifrado" : t ? org ? "Ver la solución" : "Mensaje cifrado: toca para abrirlo" : "Haced un reto aquí para conseguirlo"}</span></span></button>`; }).join("")}
    <h2>Señales</h2><p>Mensajes extra de H. que saltan al abrir la app en ciertos momentos del viaje. No hacen falta para resolver el caso.</p>${vis.map(x => `<div class="caja"><p class="kicker">${esc(x.titulo)} · ${esc(x.cuando)}</p><div class="manus">${esc(x.texto)}</div></div>`).join("")}
    ${prox ? `<p>Próxima señal: ${esc(prox.cuando)}.</p>` : ""}
    <p style="color:var(--gris);font-size:14px">H. es un personaje inventado para este juego. No hay nada suyo pintado de verdad en la calle.</p></div>`;
  $("#view").querySelectorAll("[data-caso]").forEach(b => b.onclick = () => abrirHoja({ tipo: "mensaje", id: b.dataset.caso }));
  $("#view").querySelectorAll("[data-lug]").forEach(b => b.onclick = () => abrirLugar(b.dataset.lug));
  $("#view").querySelectorAll("[data-r]").forEach(b => b.onclick = () => abrirReto(b.dataset.r));
  $("#view").querySelectorAll("[data-hablar]").forEach(b => b.onclick = () => hablar(b.dataset.hablar));
  const va = $("#verAlarma"); if (va) va.onclick = () => alarma(true);
  const f = $("#fpal"); if (f) f.onsubmit = e => {
    e.preventDefault(); const i = $("#palabra");
    if (sinTilde(i.value.trim().toUpperCase()) !== CASO.palabra) { vibrar(200); toast("No es esa. Pensad en el apodo de Colonia."); return; }
    i.blur(); vibrar([60, 60, 200]); store.escribir("hechos", "caso-palabra", { by: perfil.quien, at: Date.now() }); window.scrollTo(0, 0); confeti();
  };
}
function hojaMensaje(c, { id }) {
  const m = CASO.mensajes[id], cab = `<p class="kicker">${esc(LUG(id).nombre)}</p>`;
  const org = perfil.quien === "papa";
  if (descifrado(id) || org) {
    c.innerHTML = `${cab}<h2>${org && !descifrado(id) ? "Solución del mensaje" : "Mensaje descifrado"}</h2><div class="caja historia"><div class="manus">${esc(m.texto)}\n\nH.</div></div>
      ${org ? `<p><b>Pista:</b> ${esc(m.pista)}<br><b>Clave:</b> ${m.clave}<br><b>Palabra que tienen que descifrar:</b> ${esc(m.busca)}</p>` : ""}
      <p>${org ? "La letra que consiguen:" : "Vuestra letra:"}</p><div class="big">${m.letra}</div>`;
    return;
  }
  // La palabra que buscan va marcada dentro del mensaje cifrado
  const cif = esc(cesar(m.texto, m.clave)).replace(cesar(m.busca, m.clave), x => `<mark>${x}</mark>`);
  c.innerHTML = `${cab}<h2>Mensaje cifrado</h2><div class="cifra">${cif}</div>
    <div class="caja"><h3>La clave es un número</h3><p style="font-size:18px">${esc(m.pista)}</p></div>
    <p>H. ha adelantado cada letra ese número de puestos en el alfabeto. Contad hacia atrás para recuperar la original. Si la clave fuera 2, una C sería en realidad una A. Al llegar a la A, seguid por la Z.</p>
    <div class="abc" aria-label="Alfabeto sin eñe">${[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map(x => `<span>${x}</span>`).join("")}</div>
    <form id="fmsg"><label class="campo" for="pal-${id}">Descifrad la palabra marcada (${m.busca.length} letras)</label>
    <input class="campo-in" id="pal-${id}" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="14" value="${esc(borrador["m" + id] || "")}">
    <button class="boton oro ancho" style="margin-top:12px">Comprobar</button></form>`;
  const i = c.querySelector("#pal-" + CSS.escape(id));
  i.oninput = () => { borrador["m" + id] = i.value; };
  $("#fmsg").onsubmit = e => {
    e.preventDefault();
    if (sinTilde(i.value.trim().toUpperCase()) !== m.busca) { vibrar(150); toast("No es esa palabra. Repasad la clave y contad hacia atrás."); return; }
    i.blur(); delete borrador["m" + id]; vibrar([60, 60, 60]); store.escribir("hechos", "caso-" + id, { by: perfil.quien, at: Date.now() });
  };
}
// Las señales saltan en pantalla la primera vez que se abre la app a partir de su hora
function comprobarSenales() {
  if (!perfil || perfil.quien === "papa" || !$("#modal").hidden || hojaPila.length) return;
  const nuevas = CASO.senales.map((x, i) => ({ x, k: "s" + i })).filter(({ x, k }) => new Date() >= new Date(x.desde) && !vistos[k]);
  if (!nuevas.length) return;
  const { x, k } = nuevas[0];
  vistos[k] = 1; lsSet("gym.vistos", vistos); vibrar([200, 100, 200]);
  modal(`<p class="kicker">H. os ha enviado una señal</p><div class="manus" style="text-align:left">${esc(x.texto)}\n\nH.</div><button class="boton oro ancho" data-ok style="margin-top:16px">Recibido</button>`);
  if (ruta() === "caso") vistaCaso();
}

// ---------- Operación Monito y Pollito ----------
function carne(q) {
  const o = OP[q];
  return `<div class="carne"><div class="carne-cab">Identidad falsa<span>H.</span></div><div class="carne-cuerpo">${av(q, 116, true)}<div><h3>Detective ${esc(o.clave)}</h3>
    <p><b>Especialidad:</b> ${esc(o.especialidad)}</p><p><b>En alemán:</b> <span lang="de">${esc(o.aleman)}</span></p></div></div>
    <div class="carne-frase"><span><b lang="de">${esc(o.frase)}</b><br>${esc(o.traduccion)}</span><button class="altavoz" data-hablar="${esc(o.frase)}" aria-label="Escuchar">${ICO_ALTAVOZ}</button></div></div>`;
}
function comprobarAlarma() {
  clearTimeout(comprobarAlarma.t);
  if (!operacion() || vistos.operacion) return;
  // Un momento de margen para que vean la letra que acaban de conseguir
  comprobarAlarma.t = setTimeout(() => { if (perfil && perfil.quien !== "papa" && operacion() && !vistos.operacion && $("#alarma").hidden) alarma(false); }, 2500);
}
function alarma(prueba) {
  const a = $("#alarma"), yo = perfil.quien;
  document.activeElement?.blur();
  a.className = "alarma suena"; a.hidden = false; a.scrollTop = 0; vibrar([400, 150, 400, 150, 400]);
  a.innerHTML = `<div><h1>Os han descubierto</h1><div class="manus">${esc(OP.alarma)}</div><button class="boton ancho" id="alSigue">¿Y ahora qué?</button></div>`;
  $("#alSigue").focus();
  $("#alSigue").onclick = () => {
    a.className = "alarma"; a.scrollTop = 0;
    a.innerHTML = `<div><div class="manus">${esc(OP.nombres)}</div>${(prueba ? ["irene", "julia"] : [yo]).map(carne).join("")}<button class="boton ancho" id="alFin">${prueba ? "Cerrar" : "Aceptar mi nueva identidad"}</button></div>`;
    a.querySelectorAll("[data-hablar]").forEach(b => b.onclick = () => hablar(b.dataset.hablar));
    $("#alFin").onclick = () => {
      a.hidden = true; a.innerHTML = "";
      if (prueba) return;
      vistos.operacion = 1; lsSet("gym.vistos", vistos); vibrar(60);
      if (ruta() === "mapa") mapa = null; // para que se repinte también la vista del mapa
      alCambiar(); toast(`Suerte, ${NOMBRES[yo]}. Tenéis una misión nueva en Caso H.`);
    };
  };
}

// ---------- Reto al azar ----------
function hojaAzar(c, top) {
  const d = new Date(), fiesta = d >= new Date(2026, 11, 30);
  const op = G.comodines.filter(g => fiesta || !/Nochevieja/.test(g.grupo)).flatMap(g => g.retos).filter(r => !hecho(r.id));
  if (!op.length) { c.innerHTML = `<h2>No queda ninguno</h2><p>Habéis hecho todos los retos que valen en cualquier sitio.</p>`; return; }
  if (!top.r || hecho(top.r.id)) top.r = op[Math.random() * op.length | 0];
  c.innerHTML = `<div style="text-align:center"><p class="kicker">Os ha tocado</p><div class="ruleta" id="rul"></div>
    <button class="boton oro ancho" id="va">Hacer este</button><button class="boton claro ancho" id="otro" style="margin-top:10px">Sacar otro</button></div>`;
  const e = $("#rul");
  clearInterval(hojaAzar.t);
  if (top.visto || matchMedia("(prefers-reduced-motion: reduce)").matches) e.textContent = top.r.titulo;
  else { let i = 0; hojaAzar.t = setInterval(() => { if (!e.isConnected) return clearInterval(hojaAzar.t); if (++i > 14) { clearInterval(hojaAzar.t); e.textContent = top.r.titulo; e.style.color = "var(--rojo)"; vibrar(60); } else e.textContent = op[Math.random() * op.length | 0].titulo; }, 80); }
  top.visto = true;
  $("#va").onclick = () => { clearInterval(hojaAzar.t); abrirReto(top.r.id); };
  $("#otro").onclick = () => { const resto = op.filter(r => r !== top.r); if (resto.length) top.r = resto[Math.random() * resto.length | 0]; top.visto = false; pintarHoja(); };
}

// ---------- Foto convertida en cartel ----------
const TINTAS = [["Rojo", "#e4002b", "#111111", "#ffffff"], ["Amarillo", "#ffe100", "#111111", "#111111"], ["Negro", "#111111", "#ffffff", "#e4002b"], ["Azul", "#00a0c6", "#111111", "#ffffff"]];
async function hojaCartel(c, top) {
  const f = S.fotos[top.id]; if (!f) { c.innerHTML = `<p>Esta foto ya no está.</p>`; return; }
  if (top.listo && c.querySelector("#lienzo")) return; // no rehacerlo por un cambio que llega del otro móvil
  top.listo = true; top.tinta = top.tinta || 0;
  c.innerHTML = `<h2>Tu cartel</h2><canvas id="lienzo" width="1080" height="1350" style="width:100%;display:block;background:#bbb" role="img" aria-label="Foto convertida en cartel"></canvas>
    <div class="mini" style="margin:12px 0">${TINTAS.map((t, i) => `<button data-tinta="${i}">${t[0]}</button>`).join("")}</div>
    <label class="campo" for="lema">Titular</label><input class="campo-in" id="lema" maxlength="26" value="${esc(top.lema ?? (RETOS[f.reto]?.r.titulo || "Colonia").replace(/ \(.*/, "").slice(0, 26))}">
    <button class="boton oro ancho" id="bajarCartel" style="margin-top:12px">Guardar en el móvil</button>`;
  const lienzo = $("#lienzo"), lema = $("#lema");
  const full = await leerFotoLocal(top.id), url = full ? URL.createObjectURL(full) : f.thumb;
  let img; try { img = await srcAImg(url); await document.fonts.load('80px Anton'); await document.fonts.load('60px "Permanent Marker"'); } catch { toast("No se ha podido leer la foto"); return; } finally { if (full) URL.revokeObjectURL(url); }
  const pinta = () => pintarCartel(lienzo, img, lema.value, TINTAS[top.tinta]);
  pinta();
  lema.oninput = () => { top.lema = lema.value; pinta(); };
  c.querySelectorAll("[data-tinta]").forEach(b => b.onclick = () => { top.tinta = +b.dataset.tinta; pinta(); });
  const bb = c.querySelector("#bajarCartel"); if (bb) bb.onclick = () => descargar(lienzo, "cartel-detectives-del-rin.png", "Cartel guardado en descargas");
}
function pintarCartel(cv, img, lema, [, fondo, tinta, texto]) {
  const x = cv.getContext("2d"), W = 1080, P = 9, cols = 120, filas = 112;
  const m = document.createElement("canvas"); m.width = cols; m.height = filas;
  const q = m.getContext("2d", { willReadFrequently: true });
  const k = Math.max(cols / img.width, filas / img.height), w = img.width * k, h = img.height * k;
  q.drawImage(img, (cols - w) / 2, (filas - h) / 2, w, h);
  const d = q.getImageData(0, 0, cols, filas).data, lum = new Float32Array(cols * filas);
  for (let i = 0; i < lum.length; i++) lum[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
  const ord = Float32Array.from(lum).sort(), lo = ord[ord.length * .04 | 0], hi = Math.max(lo + 1, ord[ord.length * .96 | 0]);
  x.fillStyle = fondo; x.fillRect(0, 0, W, 1350);
  x.fillStyle = tinta; x.beginPath();
  const inv = tinta === "#ffffff"; // sobre negro se imprimen las luces, no las sombras
  for (let j = 0; j < filas; j++) for (let i = 0; i < cols; i++) {
    let v = Math.min(1, Math.max(0, (lum[j * cols + i] - lo) / (hi - lo))); if (!inv) v = 1 - v;
    const r = Math.sqrt(v) * P * .74; if (r < 1) continue;
    const cx = i * P + P / 2 + (j % 2 ? P / 2 : 0), cy = j * P + P / 2; x.moveTo(cx + r, cy); x.arc(cx, cy, r, 0, 7);
  }
  x.fill();
  x.fillStyle = fondo; x.fillRect(0, 1008, W, 342);
  x.fillStyle = texto; x.textAlign = "left"; x.textBaseline = "alphabetic";
  let t = 190; const L = (lema.trim() || "Colonia"); do { x.font = `${t}px Anton, Impact, sans-serif`; t -= 4; } while (x.measureText(L).width > W - 100 && t > 40);
  x.fillText(L, 50, 1218);
  x.font = "700 34px Archivo, sans-serif"; x.fillText("Las Detectives del Rin · Köln", 50, 1296);
  x.save(); x.translate(960, 1310); x.rotate(-.12); x.fillStyle = tinta; x.font = '80px "Permanent Marker", cursive'; x.textAlign = "center"; x.fillText("H.", 0, 0); x.restore();
}
// En la app instalada del iPhone las descargas la dejan bloqueada: se usa el menú Compartir
async function guardarImagen(b, nombre) {
  const f = new File([b], nombre, { type: b.type || "image/jpeg" });
  try {
    if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return; }
  } catch (e) { if (e.name === "AbortError") return; }
  const u = URL.createObjectURL(b);
  modal(`<img src="${u}" alt="Imagen para guardar" style="width:100%;display:block"><p>Mantén el dedo sobre la imagen y elige "Guardar en Fotos".</p><button class="boton oro ancho" data-ok>Cerrar</button>`);
}
function descargar(cv, nombre, aviso) {
  cv.toBlob(b => {
    if (ES_IOS) return guardarImagen(b, nombre);
    const a = document.createElement("a"), u = URL.createObjectURL(b); a.href = u; a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000); toast(aviso);
  }, "image/png");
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
  c.innerHTML = `<div class="diploma"><p class="kicker">Colonia · diciembre 2026 – enero 2027</p><h2>Diploma de las Detectives del Rin</h2>
    <div class="dos"><div>${av("irene", 200)}${NOMBRES.irene}</div><div>${av("julia", 200)}${NOMBRES.julia}</div></div>
    <div class="big">${d.monedas}</div><p style="margin-top:0"><b>Monedas de Colonia</b></p>
    <p>${d.retos} reto${d.retos === 1 ? "" : "s"}, ${d.lugares} lugar${d.lugares === 1 ? "" : "es"} y ${d.aleman} reto${d.aleman === 1 ? "" : "s"} en alemán${d.aciertos ? `, con ${d.aciertos} predicciones acertadas` : ""}.</p>
    ${resuelto() ? `<div class="sello">Caso H. resuelto</div>` : ""}
    ${d.fotos.length ? `<div class="fotos">${d.fotos.slice(-9).map(f => `<img src="${f.thumb}" alt="">`).join("")}</div>` : ""}
    <p lang="de"><b>Et hätt noch immer jot jejange!</b></p></div>
    <button class="boton azul ancho" id="pngDiploma">Guardar el diploma como imagen</button>`;
  $("#pngDiploma").onclick = () => diplomaPNG(d).catch(e => { console.warn(e); toast("No se ha podido crear la imagen"); });
}
async function svgAImg(svg) { const i = new Image(); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); await i.decode(); return i; }
async function srcAImg(src) { const i = new Image(); i.src = src; await i.decode(); return i; }
async function diplomaPNG(d) {
  await Promise.all(['80px Anton', '700 30px Archivo', '60px "Permanent Marker"'].map(f => document.fonts.load(f)));
  const W = 1080, H = 1620, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d"), T = (t, px, py, f, col) => { x.font = f; x.fillStyle = col || "#fff"; x.fillText(t, px, py); };
  x.fillStyle = "#e4002b"; x.fillRect(0, 0, W, H);
  T("Diploma de las", 60, 170, "120px Anton, sans-serif"); T("Detectives del Rin", 60, 310, "120px Anton, sans-serif");
  T("Colonia · diciembre 2026 – enero 2027", 60, 370, "700 32px Archivo, sans-serif");
  x.drawImage(await svgAImg(av("irene", 480)), 60, 410, 480, 480); x.drawImage(await svgAImg(av("julia", 480)), 540, 410, 480, 480);
  x.fillStyle = "#111"; x.fillRect(60, 890, 960, 90);
  T(NOMBRES.irene, 84, 957, "56px Anton, sans-serif"); T(NOMBRES.julia, 564, 957, "56px Anton, sans-serif");
  T(String(d.monedas), 60, 1160, "160px Anton, sans-serif"); const mx = 60 + x.measureText(String(d.monedas)).width + 30;
  T("Monedas de Colonia", mx, 1080, "700 36px Archivo, sans-serif");
  T(`${d.retos} retos · ${d.lugares} lugares · ${d.aleman} en alemán`, mx, 1128, "400 32px Archivo, sans-serif");
  const fs = d.fotos.slice(-4), sz = 231;
  for (let i = 0; i < fs.length; i++) { try { const im = await srcAImg(fs[i].thumb), s = Math.min(im.width, im.height); x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 60 + i * (sz + 12), 1210, sz, sz); } catch {} }
  T("Et hätt noch immer jot jejange!", 60, 1550, "44px Anton, sans-serif");
  if (resuelto()) { x.save(); x.translate(720, 1500); x.rotate(-.08); x.fillStyle = "#ffe100"; x.fillRect(-20, -62, 330, 90); T("Caso H. resuelto", 0, 0, '34px "Permanent Marker", cursive', "#111"); x.restore(); }
  descargar(c, "diploma-detectives-del-rin.png", "Diploma guardado en descargas");
}

// ---------- Ajustes y modo organizador ----------
$("#yo").onclick = () => abrirHoja({ tipo: "ajustes", id: "a" });
let toquesMonedas = 0;
$("#monedas").onclick = () => {
  const c = monedas(), u = cfg().umbral;
  if (c >= u) abrirHoja({ tipo: "cofre", id: "c" });
  else toast(`${c} de ${u} monedas. Faltan ${u - c} para la caja fuerte.`);
};
function hojaAjustes(c) {
  const yo = perfil.quien, k = cfg();
  const est = store.estado(), pen = store.pendientes();
  const txtEstado = { ok: "Sincronizado con el otro móvil", "sin-red": "Sin conexión: todo se guarda en este móvil y se enviará solo", error: "Problema al sincronizar (se reintentará)", local: "Solo en este móvil: falta abrir una vez el enlace del equipo", conectando: "Conectando…" }[est];
  let h = `<div class="ajustes"><h2>Equipo</h2>
    <div class="caja"><div class="fila">${["irene", "julia"].map(q => `<span class="fila" style="flex-wrap:nowrap">${av(q, 56)}<b>${NOMBRES[q]}</b></span>`).join("")}</div>
    <p style="margin-top:8px">Este móvil: <b>${NOMBRES[yo]}</b></p>
    <p class="estado"><span class="sync ${est}"></span>${txtEstado}${pen ? ` · ${pen} cambio${pen > 1 ? "s" : ""} pendiente${pen > 1 ? "s" : ""}` : ""}</p>
    <div class="fila">${yo !== "papa" ? `<button class="boton claro" id="cambiarAv">Cambiar mi cara</button>` : ""}<button class="boton claro" id="cambiarQuien">Cambiar de persona</button>${hayEquipo() ? "" : `<button class="boton claro" id="unirme">Pegar el enlace del equipo</button>`}</div></div>
    <div class="caja"><h3>Cómo funciona</h3><p>Sois un solo equipo. ${est === "local" ? "De momento cada móvil lleva su propia cuenta. " : "Lo que marca una aparece en el móvil de la otra. "}No hay orden ni horario: abrid un lugar cuando estéis allí y haced los retos que queráis. Cuando consigáis un reto, pedid las monedas y el organizador os las dará. Las pistas no restan nada. Con ${k.umbral} monedas llegáis a la caja fuerte, y para abrirla hacen falta los dos móviles.</p></div>`;
  if (yo === "papa") {
    h += `<h2>Organizador</h2>
      <div class="caja"><h3>Premio de la caja fuerte</h3>
      <p style="font-size:14px;color:var(--gris)">Se ve en los dos móviles al llegar a ${k.umbral} monedas. Puedes cambiarlo hasta el último momento.</p>
      <label class="campo" for="pTit">Premio (titular)</label><input class="campo-in" id="pTit" maxlength="80" value="${esc(k.premioTitulo)}" placeholder="Ej.: ¡Cena especial en el Rin!">
      <label class="campo" for="pMsg">Mensaje para ellas</label><textarea class="campo-in" id="pMsg" maxlength="800" placeholder="Un mensaje vuestro…">${esc(k.premioMensaje)}</textarea>
      <label class="campo" for="pUmb">Monedas para llegar a la caja fuerte</label><input class="campo-in" id="pUmb" type="number" min="5" max="${total()}" value="${k.umbral}">
      <label class="campo" for="pPin">PIN del organizador</label><input class="campo-in" id="pPin" inputmode="numeric" maxlength="6" autocomplete="off" value="${esc(k.pin || PIN_INICIAL)}">
      <div class="fila" style="margin-top:10px"><button class="boton oro" id="guardarCfg">Guardar</button><button class="boton claro" id="probarCofre">Ver cómo queda</button></div></div>
      <div class="caja"><h3>Predicciones secretas</h3><p>${k.abrirPredicciones ? "Abiertas." : "Se abren solas el 1 de enero, o ahora con este botón."}</p>
      <button class="boton claro" id="togglePred">${k.abrirPredicciones ? "Volver a cerrarlas" : "Abrirlas ya"}</button></div>
      <div class="caja"><h3>Resumen</h3><p>${monedas()} monedas de ${total()} · ${Object.keys(S.hechos).filter(x => RETOS[x]).length} retos · fotos: ${Object.keys(S.fotos).length}</p>
      <p style="font-size:14px;color:var(--gris)">Aquí ves todas las respuestas y las dos mitades de los retos a dos.</p>
      <button class="discreto" id="borrarTodo">Reiniciar la partida</button></div>`;
  }
  c.innerHTML = h + `<p style="color:var(--gris);font-size:14px">Versión ${VERSION}</p></div>`;
  const ca = $("#cambiarAv"); if (ca) ca.onclick = () => { cerrarHoja(); quienTmp = yo; elegido = avatarDe(yo); perfil = null; lsSet("gym.perfil", null); render(); };
  const un = c.querySelector("#unirme"); if (un) un.onclick = pedirEnlace;
  $("#cambiarQuien").onclick = () => confirmar("¿Cambiar quién lleva este móvil? El progreso del equipo no se pierde.", "Cambiar", () => { perfil = null; lsSet("gym.perfil", null); cerrarHoja(); });
  if (yo === "papa") {
    $("#guardarCfg").onclick = () => {
      const umb = Math.max(5, Math.min(total(), parseInt($("#pUmb").value, 10) || G.umbral));
      const nuevo = { ...(S.config.general || {}), premioTitulo: $("#pTit").value.trim(), premioMensaje: $("#pMsg").value.trim(), umbral: umb };
      const pin = $("#pPin").value.trim(); if (!/^\d{4,6}$/.test(pin)) { toast("El PIN tiene que tener de 4 a 6 cifras"); return; }
      nuevo.pin = pin;
      if (umb === G.umbral) delete nuevo.umbral; // así sigue el valor por defecto si se cambia en el código
      store.escribir("config", "general", nuevo);
      document.activeElement && document.activeElement.blur();
      toast(`${store.estado() === "local" ? "Guardado, pero solo en este móvil" : "Guardado para los dos móviles"}`);
    };
    $("#probarCofre").onclick = () => abrirHoja({ tipo: "cofre", id: "c" });
    $("#togglePred").onclick = () => store.escribir("config", "general", { ...(S.config.general || {}), abrirPredicciones: !k.abrirPredicciones });
    $("#borrarTodo").onclick = () => confirmar("Se borran los retos hechos, las fotos, las predicciones y las caras elegidas. Todos los móviles volverán a elegir personaje. El premio y el PIN se quedan. No se puede deshacer.", "Reiniciar", () => {
      const partida = Date.now(); perfil.at = partida; lsSet("gym.perfil", perfil); // este móvil sigue como organizador
      ["hechos", "solicitudes", "fotos", "predicciones", "jugadoras"].forEach(col => Object.keys(S[col]).forEach(id => store.escribir(col, id, null)));
      store.escribir("config", "general", { ...(S.config.general || {}), partida });
      toast("Partida reiniciada");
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
  const cols = ["#ffe100", "#e4002b", "#111", "#fff", "#00a0c6"];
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
setTimeout(comprobarSenales, 1500); setInterval(comprobarSenales, 30000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(comprobarSenales, 800); });
if (lsGet("gym.gps", false) && perfil) setTimeout(iniciarGPS, 400);
if ("serviceWorker" in navigator) addEventListener("load", async () => {
  try {
    const reg = await navigator.serviceWorker.register("sw.js");
    // La app instalada puede pasar días sin cerrarse: al volver a ella se busca versión nueva
    document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
  } catch {}
});
// Si llega una versión nueva mientras no hay nada abierto, se recarga sola
if ("serviceWorker" in navigator && navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener("controllerchange", () => { if (hojaPila.length || !$("#modal").hidden) hayNueva = true; else location.reload(); });
window.__gym = { store, RETOS, TOTAL, FIREBASE_CONFIG };
