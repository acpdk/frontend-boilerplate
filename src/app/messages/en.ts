export const en = {
  product_name: "Example",
  product_nav_home: "Home",
  product_home_greeting: (name: string) => `Welcome, ${name}`,
  product_feature_priority_support: "Priority support",
  product_priority_support_ready: "Priority support is active. Replies arrive within one business day.",
  product_nav_notes: "Notes",
  product_notes_title: "Notes",
  product_notes_new: "New note",
  product_notes_add: "Add note",
  product_notes_empty: "No notes yet.",
  product_permission_notes_read: "View notes",
  product_permission_notes_write: "Write notes",
  product_event_note_created: "Note created",
  product_event_note_deleted: "Note deleted",
};

export type ProductMessages = typeof en;
