import { DEMO, init, list, save, newId, getAjustes } from "./data.js";
import { $, esc, money, fecha, fotoSegura, calcular, textoTotal } from "./util.js";

let productos = [], ajustes = {}, cart = {}, hist = [], cliente = {};
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
cart = load("pdmt-carrito", {}); hist = load("pdmt-misPedidos", []); cliente = load("pdmt-misDatos", {});

const items = () => Object.entries(cart).flatMap(([k, cantidad]) => {
  const [id, opcion = ""] = k.split("|");
  const p = productos.find(x => x.id === id);
  return p ? [{ k, id, nombre: p.nombre, opcion, precio: p.precio ?? null, cantidad }] : [];
});
const totales = () => calcular(items(), $("#entrega").value === "domicilio" ? Number(ajustes.envio) || 0 : 0);

function draw() {
  const it = items(), t = totales();
  $("#count").textContent = it.reduce((a, i) => a + i.cantidad, 0);
  $("#cart").innerHTML = it.length ? it.map(i => `<li><span>${esc(i.nombre)} ${i.opcion ? `(${esc(i.opcion)})` : ""}<br><small>${i.precio == null ? "Precio a confirmar" : money(i.precio * i.cantidad)}</small></span>
    <button type="button" class="q" data-k="${esc(i.k)}" data-d="-1" aria-label="Quitar uno">−</button><b>${i.cantidad}</b><button type="button" class="q" data-k="${esc(i.k)}" data-d="1" aria-label="Agregar uno">+</button></li>`).join("")
    : '<li>Todavía no hay productos en su pedido.</li>';
  $("#totales").innerHTML = it.length ? `<div>Subtotal <b>${money(t.subtotal)}</b></div><div>Envío <b>${money(t.envio)}</b></div><div class="big">Total <b>${textoTotal(t)}</b></div>` : "";
  $("#previos").hidden = !hist.length;
  $("#hist").innerHTML = hist.map((h, n) => `<li><span>${fecha(h.creado)}<br><small>${h.items.map(i => `${i.cantidad} × ${esc(i.nombre)}`).join(", ")}</small></span><button type="button" class="btn alt" data-repetir="${n}">Repetir</button></li>`).join("");
  store("pdmt-carrito", cart);
}

function catalogo() {
  $("#grid").innerHTML = productos.length ? productos.map(p => `<article class="card">
    ${fotoSegura(p.foto) ? `<img src="${esc(p.foto)}" alt="${esc(p.nombre)}" loading="lazy">` : '<div class="nofoto">Foto próximamente</div>'}
    <div class="info"><small>${esc(p.categoria)}</small><h3>${esc(p.nombre)}</h3><p>${esc(p.descripcion)}</p><small>${esc(p.alergenos)}</small>
    <p class="price">${p.precio == null ? "Precio a confirmar" : money(p.precio)}</p>
    ${p.opciones?.length ? `<select id="op-${esc(p.id)}" aria-label="Opción de ${esc(p.nombre)}">${p.opciones.map(o => `<option>${esc(o)}</option>`).join("")}</select>` : ""}
    <button class="btn" type="button" data-add="${esc(p.id)}">Agregar</button></div></article>`).join("")
    : "Por ahora no hay productos disponibles.";
}

document.addEventListener("click", e => {
  const a = e.target.closest("[data-add]"), q = e.target.closest("[data-k]"), r = e.target.closest("[data-repetir]");
  if (a) {
    const op = document.getElementById("op-" + a.dataset.add);
    const k = a.dataset.add + (op ? "|" + op.value : "");
    cart[k] = (cart[k] || 0) + 1;
  } else if (q) {
    const k = q.dataset.k; cart[k] += Number(q.dataset.d); if (cart[k] <= 0) delete cart[k];
  } else if (r) {
    cart = {}; hist[r.dataset.repetir].items.forEach(i => cart[i.id + (i.opcion ? "|" + i.opcion : "")] = i.cantidad);
  } else return;
  $("#wa").hidden = true; $("#msg").textContent = ""; draw();
});
$("#entrega").addEventListener("change", draw);

$("#form").addEventListener("submit", async e => {
  e.preventDefault();
  const msg = $("#msg"), it = items().map(({ k, ...i }) => i);
  const v = id => $("#" + id).value.trim();
  if (!it.length) return msg.textContent = "Agregue al menos un producto.";
  if (v("entrega") === "domicilio" && !v("direccion")) { $("#direccion").focus(); return msg.textContent = "Escriba la dirección de entrega."; }
  const pedido = {
    creado: new Date().toISOString(), estado: "nuevo",
    cliente: { nombre: v("nombre"), telefono: v("telefono"), correo: v("correo"), direccion: v("direccion") },
    entrega: v("entrega"), pago: v("pago"), notas: v("notas"), items: it, ...totales()
  };
  $("#enviar").disabled = true; msg.textContent = "Enviando…";
  try {
    await save("pedidos", newId(), pedido);
  } catch (err) {
    console.error(err); $("#enviar").disabled = false;
    return msg.textContent = "No se pudo guardar el pedido. Revise su conexión e intente de nuevo.";
  }
  hist = [{ creado: pedido.creado, items: it }, ...hist].slice(0, 10); store("pdmt-misPedidos", hist);
  store("pdmt-misDatos", pedido.cliente);
  const texto = [`Hola, envié un pedido a El Pan de mi Tata:`, ...it.map(i => `• ${i.cantidad} x ${i.nombre}${i.opcion ? ` (${i.opcion})` : ""}`),
    `Total: ${textoTotal(pedido)}`, `Nombre: ${pedido.cliente.nombre}`, pedido.entrega === "domicilio" ? `Entregar en: ${pedido.cliente.direccion}` : "Recojo en Sabana Norte", `Pago: ${pedido.pago}`].join("\n");
  cart = {}; draw(); $("#enviar").disabled = false;
  msg.textContent = DEMO ? "Pedido guardado (demostración)." : "¡Pedido recibido! Le contactaremos para confirmarlo.";
  const num = String(ajustes.whatsapp || "").replace(/\D/g, "");
  if (num) { $("#wa").href = `https://wa.me/${num}?text=${encodeURIComponent(texto)}`; $("#wa").hidden = false; }
});

for (const k of ["nombre", "telefono", "correo", "direccion"]) $("#" + k).value = cliente[k] || "";
$("#demo").hidden = !DEMO;
try {
  await init();
  [productos, ajustes] = await Promise.all([list("productos", { soloActivos: true }), getAjustes()]);
  productos.sort((a, b) => (a.orden || 0) - (b.orden || 0));
  $("#aviso").textContent = ajustes.aviso || "";
  catalogo(); draw();
} catch (err) {
  console.error(err);
  $("#grid").textContent = "No se pudieron cargar los productos. Intente de nuevo más tarde.";
}
