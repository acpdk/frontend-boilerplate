export const en = {
  product_name: "Example",
  product_nav_home: "Home",
  product_home_greeting: (name: string) => `Welcome, ${name}`,
  product_feature_priority_support: "Priority support",
  product_priority_support_ready: "Priority support is active. Replies arrive within one business day.",
};

export type ProductMessages = typeof en;
