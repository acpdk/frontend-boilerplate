import type { LinkProps } from "@tanstack/react-router";
import type { MessageKey } from "./i18n/messages.ts";

export interface NavigationItem {
  to: NonNullable<LinkProps["to"]>;
  label: MessageKey;
}

export interface Product {
  name: MessageKey;
  navigation: readonly NavigationItem[];
  features?: Partial<Record<string, MessageKey>>;
  privacyPolicyVersion: string;
}
