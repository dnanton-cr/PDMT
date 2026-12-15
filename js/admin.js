import { DEMO, init, list, save, remove, newId, getAjustes, saveAjustes, onUser, login, loginGoogle, logout } from "./data.js";
import { SEED } from "./seed.js";
import { $, esc, money, fecha, tel, fotoSegura, calcular, textoTotal } from "./util.js";

const ESTADOS = ["nuevo", "confirmado", "en preparación", "entregado", "cancelado"];
let productos = [], pedidos = [], clientes = [], ajustes = {}, editando = null, foto = "";
const say = t => $("#estado").textContent = t;
const run = fn => async e => {
  if (e?.type === "submit") e.preventDefault(); // solo formularios: no anular otros clics
  try { await fn(e); } catch (err) { console.error(err); say("No se pudo completar la acción: " + (err.code || err.message)); }
};

// Los pedidos los escribe el público: se normalizan antes de mostrarlos.
const limpiar = p => ({ ...p, items: (Array.isArray(p.items) ? p.items : []).filter(i => i && typeof i === "object").map(i => ({
  id: String(i.id ?? ""), nombre: String(i.nombre ?? ""), opcion: String(i.opcion ?? ""),
  precio: typeof i.precio === "number" ? i.precio : null, cantidad: Math.max(0, Math.floor(Number(i.cantidad)) || 0) })) });

async function recargar() {
  [productos, pedidos, clientes, ajustes] = await Promise.all([list("productos"), list("pedidos"), list("clientes"), getAjustes()]);
  productos.sort((a, b) => (a.orden || 0) - (b.orden || 0));
  pedidos = pedidos.map(limpiar);
  pedidos.sort((a, b) => b.creado.localeCompare(a.creado));
  verProductos(); verPedidos(); verClientes(); verCantidades();
  for (const k of ["whatsapp", "envio", "aviso"]) $("#f-ajustes").elements[k].value = ajustes[k] ?? "";
}

/* ---------- Productos ---------- */
function verProductos() {
  $("#sembrar").hidden = productos.length > 0 && !DEMO;
  $("#l-productos").innerHTML = productos.map(p => `<li>${fotoSegura(p.foto) ? `<img class="thumb" src="${esc(p.foto)}" alt="">` : '<span class="thumb"></span>'}
    <span>${esc(p.nombre)}<br><small>${p.precio == null ? "Precio a confirmar" : money(p.precio)} · <b class="${p.activo ? "on" : "off"}">${p.activo ? "Activo" : "Inactivo"}</b></small></span>
    <button class="btn alt" data-toggle="${esc(p.id)}">${p.activo ? "Desactivar" : "Activar"}</button>
    <button class="btn alt" data-editar="${esc(p.id)}">Editar</button></li>`).join("") || "<li>No hay productos todavía.</li>";
}
function vista() { $("#p-vista").hidden = $("#p-quitar").hidden = !foto; if (foto) $("#p-vista").src = foto; }
function editar(p) {
  editando = p; const f = $("#f-producto"); f.reset();
  if (p) {
    for (const k of ["nombre", "categoria", "precio", "descripcion", "alergenos", "orden"]) f.elements[k].value = p[k] ?? "";
    f.elements.opciones.value = (p.opciones || []).join(", ");
    f.elements.activo.checked = p.activo;
  }
  foto = p?.foto || ""; vista();
  $("#t-producto").textContent = p ? "Editar producto" : "Nuevo producto";
}
// Reduce la foto para guardarla dentro de Firestore (sin necesidad de plan de pago).
async function comprimir(file) {
  const img = await createImageBitmap(file);
  for (const [lado, q] of [[900, .8], [700, .75], [500, .7]]) {
    const k = Math.min(1, lado / Math.max(img.width, img.height));
    const c = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    const url = c.toDataURL("image/jpeg", q);
    if (url.length < 300000) return url;
  }
  throw new Error("La foto es demasiado grande.");
}
$("#p-foto").addEventListener("change", run(async e => { if (e.target.files[0]) { foto = await comprimir(e.target.files[0]); vista(); } }));
$("#p-quitar").onclick = () => { foto = ""; $("#p-foto").value = ""; vista(); };
$("#p-nuevo").onclick = () => editar(null);
$("#f-producto").addEventListener("submit", run(async e => {
  const f = e.target.elements, id = editando?.id || newId();
  await save("productos", id, {
    nombre: f.nombre.value.trim(), categoria: f.categoria.value.trim(), descripcion: f.descripcion.value.trim(), alergenos: f.alergenos.value.trim(),
    precio: f.precio.value === "" ? null : Number(f.precio.value), orden: Number(f.orden.value) || 0,
    opciones: f.opciones.value.split(",").map(s => s.trim()).filter(Boolean), activo: f.activo.checked, foto
  });
  editar(null); await recargar(); say("Producto guardado.");
}));
$("#sembrar").onclick = run(async () => {
  const faltan = SEED.filter(s => !productos.some(p => p.id === s.id));
  for (const s of faltan) await save("productos", s.id, s);
  await recargar(); say(faltan.length ? `Se cargaron ${faltan.length} productos.` : "Los productos iniciales ya estaban cargados.");
});

/* ---------- Pedidos ---------- */
const lineas = p => p.items.map(i => `${i.cantidad} × ${esc(i.nombre)}${i.opcion ? ` (${esc(i.opcion)})` : ""}`).join(", ");
// El pedido llega desde el navegador del cliente: comparar precios con el catálogo.
const precioDistinto = p => p.estado === "nuevo" && (p.items.some(i => { const c = productos.find(x => x.id === i.id); return !c || (c.precio ?? null) !== i.precio; })
  || p.total !== calcular(p.items, p.envio).total);
const filtrados = () => {
  const q = $("#buscar").value.toLowerCase(), e = $("#filtro").value;
  return pedidos.filter(p => (!e || p.estado === e) && (p.cliente.nombre + " " + p.cliente.telefono).toLowerCase().includes(q));
};
function verPedidos() {
  const rows = filtrados();
  const ventas = rows.filter(p => p.estado !== "cancelado").reduce((a, p) => a + (Number(p.total) || 0), 0);
  $("#resumen").textContent = `${rows.length} pedidos · ${money(ventas)} sin contar cancelados ni precios por confirmar`;
  $("#l-pedidos").innerHTML = rows.map(p => `<article class="order">
    <header><b>${esc(p.cliente.nombre)}</b> <small>${fecha(p.creado)}</small></header>
    <p>${lineas(p)}</p>
    <p><small>Tel. ${esc(p.cliente.telefono)} ${esc(p.cliente.correo)}<br>${p.entrega === "domicilio" ? "Entregar en: " + esc(p.cliente.direccion) : "Recoge"} · ${esc(p.pago)}${p.notas ? "<br>Notas: " + esc(p.notas) : ""}</small></p>
    <p><b>${textoTotal(p)}</b> ${precioDistinto(p) ? '<b class="off">Revisar: el precio no coincide con el catálogo</b>' : ""}</p>
    <label>Estado<select data-estado="${esc(p.id)}">${ESTADOS.map(s => `<option ${s === p.estado ? "selected" : ""}>${s}</option>`).join("")}</select></label></article>`).join("") || "<p>No hay pedidos.</p>";
}
$("#filtro").innerHTML += ESTADOS.map(s => `<option>${s}</option>`).join("");
$("#buscar").oninput = $("#filtro").onchange = verPedidos;
$("#csv").onclick = () => {
  // El apóstrofo evita que Excel ejecute como fórmula texto escrito por un cliente.
  const c = v => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const rows = [["Fecha", "Estado", "Cliente", "Teléfono", "Dirección", "Productos", "Total", "Por confirmar"],
    ...filtrados().map(p => [p.creado, p.estado, p.cliente.nombre, p.cliente.telefono, p.cliente.direccion, p.items.map(i => `${i.cantidad} x ${i.nombre} ${i.opcion}`).join("; "), p.total, p.porConfirmar ? "sí" : "no"])];
  const a = Object.assign(document.createElement("a"), { download: "pedidos.csv", href: URL.createObjectURL(new Blob(["﻿" + rows.map(r => r.map(c).join(",")).join("\n")], { type: "text/csv" })) });
  a.click();
};
const manuales = () => [...document.querySelectorAll("[data-cant]")].flatMap(i => {
  const p = productos.find(x => x.id === i.dataset.cant), n = Math.floor(Number(i.value));
  return n > 0 ? [{ id: p.id, nombre: p.nombre, opcion: document.querySelector(`[data-op="${CSS.escape(p.id)}"]`)?.value || "", precio: p.precio ?? null, cantidad: n }] : [];
});
const envioManual = () => $("#f-pedido").elements.entrega.value === "domicilio" ? Number(ajustes.envio) || 0 : 0;
const totalManual = () => $("#t-pedido").textContent = "Total: " + textoTotal(calcular(manuales(), envioManual()));
function verCantidades() {
  $("#cantidades").innerHTML = productos.filter(p => p.activo).map(p => `<div class="row"><label>${esc(p.nombre)} (${p.precio == null ? "a confirmar" : money(p.precio)})<input type="number" min="0" data-cant="${esc(p.id)}" value="0"></label>
    ${p.opciones?.length ? `<select data-op="${esc(p.id)}" aria-label="Opción">${p.opciones.map(o => `<option>${esc(o)}</option>`).join("")}</select>` : ""}</div>`).join("");
  totalManual();
}
$("#f-pedido").addEventListener("input", totalManual);
$("#f-pedido").addEventListener("submit", run(async e => {
  const f = e.target.elements, items = manuales();
  if (!items.length) return say("Indique la cantidad de al menos un producto.");
  await save("pedidos", newId(), { creado: new Date().toISOString(), estado: "confirmado",
    cliente: { nombre: f.nombre.value.trim(), telefono: f.telefono.value.trim(), correo: "", direccion: f.direccion.value.trim() },
    entrega: f.entrega.value, pago: f.pago.value, notas: "", items, ...calcular(items, envioManual()) });
  e.target.reset(); await recargar(); say("Pedido registrado.");
}));

/* ---------- Clientes ---------- */
// Une los clientes guardados con los que aparecen en pedidos (se identifican por teléfono).
function todosClientes() {
  const m = new Map();
  for (const p of [...pedidos].reverse()) m.set(tel(p.cliente.telefono), { ...p.cliente, notas: "" });
  for (const c of clientes) m.set(c.id, c);
  return [...m.entries()].map(([id, c]) => ({ ...c, id })).sort((a, b) => a.nombre.localeCompare(b.nombre));
}
function verClientes() {
  const q = $("#buscar-c").value.toLowerCase();
  $("#l-clientes").innerHTML = todosClientes().filter(c => (c.nombre + " " + c.telefono).toLowerCase().includes(q))
    .map(c => `<li><span>${esc(c.nombre)}<br><small>${esc(c.telefono)} · ${pedidos.filter(p => tel(p.cliente.telefono) === c.id).length} pedidos</small></span><button class="btn alt" data-cliente="${esc(c.id)}">Ver</button></li>`).join("") || "<li>No hay clientes todavía.</li>";
}
$("#buscar-c").oninput = verClientes;
$("#f-cliente").addEventListener("submit", run(async e => {
  const f = e.target.elements, id = tel(f.telefono.value);
  if (id.length < 8) return say("Escriba un teléfono de al menos 8 dígitos.");
  await save("clientes", id, Object.fromEntries(["nombre", "telefono", "correo", "direccion", "notas"].map(k => [k, f[k].value.trim()])));
  await recargar(); say("Cliente guardado.");
}));

/* ---------- Ajustes y navegación ---------- */
$("#f-ajustes").addEventListener("submit", run(async e => {
  const f = e.target.elements;
  await saveAjustes({ whatsapp: f.whatsapp.value.replace(/\D/g, ""), envio: Number(f.envio.value) || 0, aviso: f.aviso.value.trim() });
  await recargar(); say("Ajustes guardados.");
}));
document.addEventListener("click", run(async e => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.tab) {
    document.querySelectorAll("[data-tab]").forEach(x => x.setAttribute("aria-current", x === b));
    document.querySelectorAll("[data-panel]").forEach(x => x.hidden = x.dataset.panel !== d.tab);
    say("");
  }
  if (d.editar) editar(productos.find(p => p.id === d.editar));
  if (d.toggle) { const p = productos.find(x => x.id === d.toggle); await save("productos", p.id, { ...p, activo: !p.activo }); await recargar(); }
  if (d.cliente) {
    const c = todosClientes().find(x => x.id === d.cliente), f = $("#f-cliente").elements;
    for (const k of ["nombre", "telefono", "correo", "direccion", "notas"]) f[k].value = c[k] || "";
    $("#c-pedidos").innerHTML = pedidos.filter(p => tel(p.cliente.telefono) === c.id).map(p => `<li><span>${fecha(p.creado)} · ${esc(p.estado)}<br><small>${lineas(p)}</small></span><b>${textoTotal(p)}</b></li>`).join("") || "<li>Sin pedidos.</li>";
  }
}));
document.addEventListener("change", run(async e => {
  const id = e.target.dataset.estado; if (!id) return;
  const p = pedidos.find(x => x.id === id);
  await save("pedidos", id, { ...p, estado: e.target.value }); await recargar(); say("Estado actualizado.");
}));

$("#demo").hidden = !DEMO;
await run(async () => {
  await init();
  onUser(run(async user => {
    $("#login").hidden = !!user; $("#panel").hidden = true; $("#salir").hidden = !user || DEMO;
    if (!user) return;
    try { await recargar(); $("#panel").hidden = false; say(""); }
    catch (err) {
      console.error(err);
      say(err.code === "permission-denied"
        ? `La cuenta ${user.email} aún no es administradora. En Firestore cree la colección «admins» con un documento cuyo ID sea: ${user.uid} — luego recargue esta página.`
        : "No se pudieron cargar los datos: " + (err.code || err.message));
    }
  }));
})();
$("#login").addEventListener("submit", async e => {
  e.preventDefault(); say("Ingresando…");
  try { await login($("#l-correo").value, $("#l-clave").value); } catch { say("Correo o contraseña incorrectos."); }
});
$("#google").onclick = async () => {
  say("Abriendo Google…");
  try { await loginGoogle(); say(""); }
  catch (err) { console.error(err); say("No se pudo ingresar con Google: " + (err.code || err.message)); }
};
$("#salir").onclick = () => logout();
