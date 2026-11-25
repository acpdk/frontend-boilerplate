import type { Product } from "#src/core/product.ts";

export const product: Product = {
  name: "product_name",
  navigation: [
    { to: "/o/$orgId", label: "product_nav_home" },
    { to: "/o/$orgId/notes", label: "product_nav_notes", permission: "notes.read" },
  ],
  features: { priority_support: "product_feature_priority_support" },
  permissions: { "notes.read": "product_permission_notes_read", "notes.write": "product_permission_notes_write" },
  events: { "notes.created": "product_event_note_created", "notes.deleted": "product_event_note_deleted" },
  privacyPolicyVersion: "2026-11-25",
};
