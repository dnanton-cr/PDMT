// Productos iniciales, tomados del documento de 2020. Precio null = "a confirmar".
const p = (id, orden, nombre, categoria, descripcion, alergenos, foto, opciones = [], activo = true) =>
  ({ id, orden, nombre, categoria, descripcion, alergenos, foto, opciones, activo, precio: null });
export const SEED = [
  p("masa-madre", 1, "Pan de masa madre", "Panes", "Harina integral y enriquecida, avena en hojuelas, aceite de oliva, sal y agua.", "Contiene gluten.", "img/masa-madre.jpg", ["Trigo", "Integral", "Multigrano"]),
  p("frances", 2, "Pan estilo francés", "Panes", "Pan blanco con aceite de oliva y sal, reforzado con avena.", "Contiene gluten.", "img/frances.jpg"),
  p("brioche", 3, "Brioche con avena", "Panes", "Con mantequilla y azúcar, reforzado con avena.", "Contiene gluten y lácteos.", ""),
  p("banano", 4, "Pan de banano", "Repostería", "Banano, avena, linaza, coco, nueces, pasas, yogurt casero, huevos de pastoreo y chispas de chocolate.", "Contiene gluten, huevo, lácteos y nueces.", "img/banano.jpg", ["Muffins", "Queque grande"]),
  p("biscotti", 5, "Biscotti", "Repostería", "Galletas crujientes para acompañar el café.", "Consulte los ingredientes.", "img/biscotti.jpg", [], false),
  p("curcuma", 6, "Pan con cúrcuma", "Panes", "Pan artesanal de color dorado.", "Contiene gluten.", "img/curcuma.jpg", [], false)
];
