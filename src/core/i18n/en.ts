export const en = {
  common_loading: "Loading…",
  common_error_title: "Something went wrong",
  common_error_retry: "Try again",
  common_error_reference: (id: string) => `Reference: ${id}`,
  common_not_found_title: "Page not found",
  common_back_home: "Back to home",
  auth_sign_in_title: "Sign in",
  auth_sign_in_email: "Email",
  auth_sign_in_password: "Password",
  auth_sign_in_submit: "Sign in",
  auth_sign_in_failed: "The email or password is incorrect.",
  auth_sign_in_unverified: "Confirm your email address first. We sent you a new link.",
  auth_sign_in_second_factor: "This account uses a second factor, which this version does not support yet.",
  auth_sign_out: "Sign out",
};

export type CoreMessages = typeof en;
