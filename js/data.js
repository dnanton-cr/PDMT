// Capa de datos: Firebase si hay configuración; si no, el navegador (demostración).
import { firebaseConfig } from "./config.js";
import { SEED } from "./seed.js";

export const DEMO = !firebaseConfig.apiKey;
const V = "https://www.gstatic.com/firebasejs/12.19.0";
let fs, au, db, auth;

export async function init() {
  if (DEMO) return;
  const [app, f, a] = await Promise.all([
    import(`${V}/firebase-app.js`), import(`${V}/firebase-firestore.js`), import(`${V}/firebase-auth.js`)]);
  fs = f; au = a;
  const instance = app.initializeApp(firebaseConfig);
  db = fs.getFirestore(instance);
  auth = au.getAuth(instance);
}

const read = (k, d) => { try { return JSON.parse(localStorage.getItem("pdmt:" + k)) ?? d; } catch { return d; } };
const write = (k, v) => localStorage.setItem("pdmt:" + k, JSON.stringify(v));
export const newId = () => crypto.randomUUID();

export async function list(col, { soloActivos = false } = {}) {
  if (DEMO) {
    const rows = read(col, col === "productos" ? SEED : col === "ajustes" ? [] : []);
    return soloActivos ? rows.filter(r => r.activo) : rows;
  }
  let q = fs.collection(db, col);
  // Las reglas solo permiten al público leer productos activos: la consulta debe filtrar.
  if (soloActivos) q = fs.query(q, fs.where("activo", "==", true));
  return (await fs.getDocs(q)).docs.map(d => ({ ...d.data(), id: d.id }));
}

export async function save(col, id, data) {
  const { id: _, ...body } = data;
  if (DEMO) {
    const rows = read(col, col === "productos" ? SEED : []);
    const i = rows.findIndex(r => r.id === id);
    if (i < 0) rows.push({ ...body, id }); else rows[i] = { ...body, id };
    return write(col, rows);
  }
  await fs.setDoc(fs.doc(db, col, id), body);
}

export async function remove(col, id) {
  if (DEMO) return write(col, read(col, col === "productos" ? SEED : []).filter(r => r.id !== id));
  await fs.deleteDoc(fs.doc(db, col, id));
}

export async function getAjustes() {
  const def = { whatsapp: "", envio: 0, aviso: "" };
  if (DEMO) return { ...def, ...read("ajustesGenerales", {}) };
  const s = await fs.getDoc(fs.doc(db, "ajustes", "general"));
  return { ...def, ...(s.exists() ? s.data() : {}) };
}
export async function saveAjustes(a) {
  if (DEMO) return write("ajustesGenerales", a);
  await fs.setDoc(fs.doc(db, "ajustes", "general"), a);
}

export const onUser = cb => DEMO ? cb({ email: "demostración" }) : au.onAuthStateChanged(auth, cb);
export const login = (e, p) => au.signInWithEmailAndPassword(auth, e, p);
export const loginGoogle = () => au.signInWithPopup(auth, new au.GoogleAuthProvider());
export const logout = () => au.signOut(auth);
