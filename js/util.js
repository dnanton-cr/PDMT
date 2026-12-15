export const $ = s => document.querySelector(s);
export const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const money = v => "₡" + Number(v || 0).toLocaleString("es-CR");
export const fecha = iso => new Date(iso).toLocaleString("es-CR", { dateStyle: "medium", timeStyle: "short" });
export const tel = v => String(v || "").replace(/\D/g, "").replace(/^506(?=\d{8}$)/, "");
export const fotoSegura = f => /^(img\/|data:image\/|https:\/\/)/.test(f || "") ? f : "";

// Único lugar donde se calcula un pedido (tienda y panel usan lo mismo).
export function calcular(items, envio = 0) {
  const subtotal = items.reduce((a, i) => a + (i.precio || 0) * i.cantidad, 0);
  const porConfirmar = items.some(i => i.precio == null);
  return { subtotal, envio, total: subtotal + envio, porConfirmar };
}
export const textoTotal = t => t.porConfirmar ? `${money(t.total)} + productos por confirmar` : money(t.total);
