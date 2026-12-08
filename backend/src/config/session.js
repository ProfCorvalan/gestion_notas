const NODE_ENV = process.env.NODE_ENV || "development";

export const SESSION_DURATION_DAYS = 7;

export const SESSION_COOKIE_NAME = "refresh_token";
export const CSRF_COOKIE_NAME = "csrf_token";

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/auth",
};

export const CSRF_COOKIE_OPTIONS = {
  httpOnly: false,
  secure: NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};
