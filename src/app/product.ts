import type { Product } from "#src/core/product.ts";

export const product: Product = {
  name: "product_name",
  navigation: [{ to: "/o/$orgId", label: "product_nav_home" }],
  features: { priority_support: "product_feature_priority_support" },
  privacyPolicyVersion: "2026-11-25",
};
