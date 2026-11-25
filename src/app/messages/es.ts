import type { ProductMessages } from "./en.ts";

export const es: ProductMessages = {
  product_name: "Ejemplo",
  product_nav_home: "Inicio",
  product_home_greeting: (name: string) => `Hola, ${name}`,
  product_feature_priority_support: "Soporte prioritario",
  product_priority_support_ready: "El soporte prioritario está activo. Las respuestas llegan en un día laborable.",
  product_nav_notes: "Notas",
  product_notes_title: "Notas",
  product_notes_new: "Nueva nota",
  product_notes_add: "Añadir nota",
  product_notes_empty: "Todavía no hay notas.",
  product_permission_notes_read: "Ver notas",
  product_permission_notes_write: "Escribir notas",
  product_event_note_created: "Nota creada",
  product_event_note_deleted: "Nota eliminada",
};
