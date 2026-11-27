import type { LinkProps } from "@tanstack/react-router";
import type { MessageKey } from "./i18n/messages.ts";
import type { IconName } from "./ui/Icon.tsx";

export interface NavigationItem {
  to: NonNullable<LinkProps["to"]>;
  label: MessageKey;
  icon?: IconName;
  permission?: string;
}

export interface Product {
  name: MessageKey;
  seal: string;
  navigation: readonly NavigationItem[];
  features?: Partial<Record<string, MessageKey>>;
  permissions?: Partial<Record<string, MessageKey>>;
  events?: Partial<Record<string, MessageKey>>;
  privacyPolicyVersion: string;
}
