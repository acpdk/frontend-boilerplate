import { m } from "#src/core/i18n/messages.ts";
import { permissionLabels } from "./permissions.ts";

export const permissionOptions = (permissions: readonly string[]) =>
  permissions.map((permission) => {
    const label = permissionLabels[permission];
    return { value: permission, label: label ? m[label] : permission };
  });
