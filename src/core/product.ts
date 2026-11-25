import type { LinkProps } from "@tanstack/react-router";
import type { MessageKey } from "./i18n/messages.ts";

export interface NavigationItem {
  to: NonNullable<LinkProps["to"]>;
  label: MessageKey;
  permission?: string;
}

export interface Product {
  name: MessageKey;
  navigation: readonly NavigationItem[];
  features?: Partial<Record<string, MessageKey>>;
  permissions?: Partial<Record<string, MessageKey>>;
  events?: Partial<Record<string, MessageKey>>;
  privacyPolicyVersion: string;
}
