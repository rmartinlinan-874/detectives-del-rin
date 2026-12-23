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
const RE_EQ = /^#equipo-([a-z0-9]{16,64})$/;
try {
  const m = location.hash.match(RE_EQ);
  if (m) { localStorage.setItem(LS_EQ, m[1]); history.replaceState(null, "", "#mapa"); }
  const eq = localStorage.getItem(LS_EQ);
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

export function crearStore(onChange, onStatus) {
  const state = Object.assign({}, ...COLS.map(c => ({ [c]: {} })), lsGet(LS_STATE, {}));
  COLS.forEach(c => { if (!state[c]) state[c] = {}; });
  let outbox = lsGet(LS_OUT, []);
  let fb = null; // { db, doc, setDoc, deleteDoc }
  let status = COMPARTIR ? "conectando" : "local";
  const emit = () => { lsSet(LS_STATE, state); onChange(state); };
  const setStatus = s => { status = s; onStatus && onStatus(s, outbox.length); };

  function aplicar(op) {
    if (op.del) delete state[op.col][op.id];
    else state[op.col][op.id] = op.data;
  }

  function enviar(op) {
    if (!fb) return;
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
        fs.onSnapshot(fs.collection(db, "equipos", EQUIPO, col), { includeMetadataChanges: false }, snap => {
          const remoto = {};
          snap.forEach(d => { remoto[d.id] = d.data(); });
          // Lo que aún no ha salido de este móvil manda sobre lo remoto.
          const pend = outbox.filter(o => o.col === col);
          state[col] = remoto;
          pend.forEach(aplicar);
          emit();
          setStatus(snap.metadata.fromCache ? "sin-red" : "ok");
        }, e => { console.warn("snap", e); setStatus("error"); });
      });
      // Reenviar lo que quedó pendiente de otras sesiones
      outbox.slice().forEach(enviar);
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
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
export async function guardarFotoLocal(id, blob) {
  try {
    const db = await idb();
    await new Promise((res, rej) => { const t = db.transaction("fotos", "readwrite"); t.objectStore("fotos").put(blob, id); t.oncomplete = res; t.onerror = () => rej(t.error); });
  } catch (e) { console.warn("idb", e); }
}
export async function leerFotoLocal(id) {
  try {
    const db = await idb();
    return await new Promise(res => { const r = db.transaction("fotos").objectStore("fotos").get(id); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); });
  } catch { return null; }
}
