import type { CoreMessages } from "./en.ts";

export const es: CoreMessages = {
  common_loading: "Cargando…",
  common_error_title: "Algo ha salido mal",
  common_error_retry: "Reintentar",
  common_error_reference: (id: string) => `Referencia: ${id}`,
  common_not_found_title: "Página no encontrada",
  common_back_home: "Volver al inicio",
  auth_sign_in_title: "Iniciar sesión",
  auth_sign_in_email: "Correo electrónico",
  auth_sign_in_password: "Contraseña",
  auth_sign_in_submit: "Iniciar sesión",
  auth_sign_in_failed: "El correo o la contraseña no son correctos.",
  auth_sign_in_unverified: "Confirma primero tu dirección de correo. Te hemos enviado un enlace nuevo.",
  auth_sign_in_second_factor: "Esta cuenta usa un segundo factor, que esta versión aún no admite.",
  auth_sign_out: "Cerrar sesión",
};
