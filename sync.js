// Guardado y sincronización.
// Todo se guarda primero en el propio móvil (funciona sin cobertura) y, si hay
// configuración de Firebase, se comparte con los demás móviles en cuanto hay conexión.

// Configuración pública de Firebase (proyecto "Gymkana Colonia"). No es un secreto: lo que
// protege los datos son las reglas de Firestore, que solo dejan pasar con la clave del equipo.
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCdlX97K8VCxvb9qfUzFRwTEqU7_x4ygEs",
  authDomain: "gymkana-colonia.firebaseapp.com",
  projectId: "gymkana-colonia",
  storageBucket: "gymkana-colonia.firebasestorage.app",
  messagingSenderId: "436278996987",
  appId: "1:436278996987:web:e82957b7e1d0616604255e"
};
// La clave del equipo NO va en el código (es público). Llega una sola vez abriendo
// el enlace privado  .../detectives-del-rin/#equipo-CLAVE  y se queda en el móvil.
const LS_EQ = "gym.equipo";
const LS_STATE = "gym.state.v1";
const LS_OUT = "gym.outbox.v1";
export const ES_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const INSTALADA = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
const RE_EQ = /^#equipo-([a-z0-9]{16,64})$/;
try {
  const m = location.hash.match(RE_EQ);
  if (m) { localStorage.setItem(LS_EQ, m[1]);
    // En Safari se deja el enlace en la dirección: es lo que se guarda al añadir el icono
    if (!ES_IOS || INSTALADA) history.replaceState(null, "", "#mapa");
  }
  const eq = localStorage.getItem(LS_EQ);
  // Si una versión antigua quitó el enlace de la dirección, se repone para poder instalar bien
  if (eq && ES_IOS && !INSTALADA && !m && !localStorage.getItem("gym.sinInstalar")) history.replaceState(null, "", "#equipo-" + eq);
  if (eq && localStorage.getItem("gym.unido") !== eq) {
    // Al entrar en el equipo, lo que se probó antes en este móvil no se mezcla con el juego
    // de verdad. Solo se conservan los ajustes del organizador (premio, PIN) y las caras.
    // Va aparte del enlace porque una versión antigua de la web pudo guardar ya la clave.
    const vale = lsGet(LS_OUT, []).filter(o => o.col === "config" || o.col === "jugadoras");
    const st = lsGet(LS_STATE, {});
    lsSet(LS_OUT, vale);
    lsSet(LS_STATE, { config: st.config || {}, jugadoras: st.jugadoras || {} });
    localStorage.removeItem("gym.vistos");
    localStorage.setItem("gym.unido", eq);
  }
} catch {}
addEventListener("hashchange", () => { if (RE_EQ.test(location.hash)) location.reload(); });
const EQUIPO = (() => { try { return localStorage.getItem(LS_EQ); } catch { return null; } })();
const COMPARTIR = !!(FIREBASE_CONFIG && EQUIPO);

const COLS = ["hechos", "solicitudes", "fotos", "jugadoras", "config", "predicciones"];
function lsGet(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }

export const hayEquipo = () => !!EQUIPO;
export const enlaceEquipo = () => RE_EQ.test(location.hash);
// Pegar a mano el enlace o la clave, por si la app instalada arranca sin ella
export function unirse(texto) {
  const m = texto.trim().match(/(?:^|#equipo-)([a-z0-9]{16,64})$/);
  if (!m) return false;
  localStorage.setItem(LS_EQ, m[1]); location.reload(); return true;
}

export function crearStore(onChange, onStatus) {
  const state = Object.assign({}, ...COLS.map(c => ({ [c]: {} })), lsGet(LS_STATE, {}));
  COLS.forEach(c => { if (!state[c]) state[c] = {}; });
  let outbox = lsGet(LS_OUT, []);
  let listo = false; // hasta saber si se ha reiniciado la partida no se envía nada
  let fb = null; // { db, doc, setDoc, deleteDoc }
  let status = COMPARTIR ? "conectando" : "local";
  const emit = () => { lsSet(LS_STATE, state); onChange(state); };
  const setStatus = s => { status = s; onStatus && onStatus(s, outbox.length); };

  function aplicar(op) {
    if (op.del) delete state[op.col][op.id];
    else state[op.col][op.id] = op.data;
  }

  function enviar(op) {
    if (!fb || !listo) return;
    const ref = fb.doc(fb.db, "equipos", EQUIPO, op.col, op.id);
    const p = op.del ? fb.deleteDoc(ref) : fb.setDoc(ref, op.data);
    p.then(() => {
      outbox = outbox.filter(o => o.k !== op.k);
      lsSet(LS_OUT, outbox);
      setStatus(navigator.onLine ? "ok" : "sin-red");
    }).catch(e => { console.warn("sync", e); setStatus("error"); });
  }

  function escribir(col, id, data) {
    const op = { k: Date.now() + "-" + Math.random().toString(36).slice(2, 7), col, id, data: data || null, del: data == null };
    aplicar(op);
    outbox.push(op);
    lsSet(LS_OUT, outbox);
    emit();
    enviar(op);
    setStatus(status);
  }

  async function conectar() {
    if (!COMPARTIR) { setStatus("local"); return; }
    try {
      const fs = await import("./firebase.js");
      const fapp = fs.initializeApp(FIREBASE_CONFIG);
      let db;
      try {
        db = fs.initializeFirestore(fapp, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) });
      } catch { db = fs.getFirestore(fapp); }
      fb = { db, doc: fs.doc, setDoc: fs.setDoc, deleteDoc: fs.deleteDoc };
      COLS.forEach(col => {
        fs.onSnapshot(fs.collection(db, "equipos", EQUIPO, col), { includeMetadataChanges: col === "config" }, snap => {
          const remoto = {};
          snap.forEach(d => { remoto[d.id] = d.data(); });
          if (col === "config" && !listo && !snap.metadata.fromCache) {
            // Lo que quedó sin enviar de antes de un reinicio ya no vale
            const partida = remoto.general?.partida || 0;
            outbox = outbox.filter(o => o.col === "config" || parseInt(o.k, 10) >= partida);
            lsSet(LS_OUT, outbox);
            listo = true;
            setTimeout(() => outbox.slice().forEach(enviar));
          }
          // Lo que aún no ha salido de este móvil manda sobre lo remoto.
          const pend = outbox.filter(o => o.col === col);
          state[col] = remoto;
          pend.forEach(aplicar);
          emit();
          setStatus(snap.metadata.fromCache ? "sin-red" : "ok");
        }, e => { console.warn("snap", e); setStatus("error"); });
      });
    } catch (e) {
      console.warn("firebase no disponible", e);
      setStatus("sin-red");
      setTimeout(conectar, 20000);
    }
  }

  addEventListener("online", () => { if (!fb) conectar(); else setStatus("ok"); });
  addEventListener("offline", () => setStatus(COMPARTIR ? "sin-red" : "local"));

  emit();
  conectar();
  return { state, escribir, pendientes: () => outbox.length, estado: () => status };
}

// ---------- Fotos a tamaño completo: solo en este móvil (IndexedDB) ----------
let dbp = null;
function idb() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open("gym-fotos", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("fotos");
    // El iPhone puede cerrar la base de datos con la app en segundo plano: se vuelve a abrir
    r.onsuccess = () => { r.result.onclose = () => { dbp = null; }; res(r.result); };
    r.onerror = () => { dbp = null; rej(r.error); };
  });
  return dbp;
}
async function conBase(fn) {
  try { return await fn(await idb()); } catch { dbp = null; return fn(await idb()); }
}
export async function guardarFotoLocal(id, blob) {
  try {
    await conBase(db => new Promise((res, rej) => { const t = db.transaction("fotos", "readwrite"); t.objectStore("fotos").put(blob, id); t.oncomplete = res; t.onerror = () => rej(t.error); }));
  } catch (e) { console.warn("idb", e); }
}
export async function leerFotoLocal(id) {
  try {
    return await conBase(db => new Promise((res, rej) => { const r = db.transaction("fotos").objectStore("fotos").get(id); r.onsuccess = () => res(r.result || null); r.onerror = () => rej(r.error); }));
  } catch { return null; }
}
