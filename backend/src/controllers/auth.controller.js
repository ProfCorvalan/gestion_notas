import {
  registerUser,
  loginUser,
  deleteAccount,
} from "../services/auth.service.js";
import {
  requestPasswordReset,
  resetPassword as resetUserPassword,
} from "../services/password-reset.service.js";
import { JWT_EXPIRES_IN } from "../config/jwt.js";
import {
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_OPTIONS,
  SESSION_DURATION_DAYS,
  CSRF_COOKIE_NAME,
  CSRF_COOKIE_OPTIONS,
} from "../config/session.js";
import {
  refreshUserSession,
  logoutUserSession,
} from "../services/session.service.js";

export const register = async (req, res) => {
  const result = await registerUser(req.validated.body);
  const maxAge = SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000;

  res.cookie(SESSION_COOKIE_NAME, result.refreshToken, {
    ...SESSION_COOKIE_OPTIONS,
    maxAge,
  });

  res.cookie(CSRF_COOKIE_NAME, result.csrfToken, {
    ...CSRF_COOKIE_OPTIONS,
    maxAge,
  });

  return res.status(201).json({
    status: "success",
    message: "Usuario registrado correctamente",
    data: {
      user: result.user,
      accessToken: result.accessToken,
      csrfToken: result.csrfToken,
      tokenType: "Bearer",
      expiresIn: JWT_EXPIRES_IN,
    },
  });
};

export const login = async (req, res) => {
  const result = await loginUser(req.validated.body);

  if (!result) {
    return res.status(401).json({
      status: "error",
      message: "Email o contraseña incorrectos",
    });
  }

  const maxAge = SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000;

  res.cookie(SESSION_COOKIE_NAME, result.refreshToken, {
    ...SESSION_COOKIE_OPTIONS,
    maxAge,
  });

  res.cookie(CSRF_COOKIE_NAME, result.csrfToken, {
    ...CSRF_COOKIE_OPTIONS,
    maxAge,
  });

  return res.status(200).json({
    status: "success",
    message: "Inicio de sesión correcto",
    data: {
      user: result.user,
      accessToken: result.accessToken,
      csrfToken: result.csrfToken,
      tokenType: "Bearer",
      expiresIn: JWT_EXPIRES_IN,
    },
  });
};

// Devuelve el token CSRF de la cookie al frontend autorizado.
// La protección de origen se aplica mediante CORS.
export const getCsrfToken = (req, res) => {
  const csrfToken = req.cookies?.[CSRF_COOKIE_NAME];

  res.set("Cache-Control", "no-store");

  if (!csrfToken) {
    return res.status(401).json({
      status: "error",
      message: "No existe un token CSRF",
    });
  }

  return res.status(200).json({
    status: "success",
    data: {
      csrfToken,
    },
  });
};

export const refreshSession = async (req, res) => {
  const result = await refreshUserSession({
    refreshToken: req.cookies?.[SESSION_COOKIE_NAME],
    csrfCookie: req.cookies?.[CSRF_COOKIE_NAME],
    csrfHeader: req.get("X-CSRF-Token"),
  });

  if (!result) {
    res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS);
    res.clearCookie(CSRF_COOKIE_NAME, CSRF_COOKIE_OPTIONS);

    return res.status(401).json({
      status: "error",
      message: "La sesión expiró o no es válida",
    });
  }

  const maxAge = SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000;

  res.cookie(SESSION_COOKIE_NAME, result.refreshToken, {
    ...SESSION_COOKIE_OPTIONS,
    maxAge,
  });

  res.cookie(CSRF_COOKIE_NAME, result.csrfToken, {
    ...CSRF_COOKIE_OPTIONS,
    maxAge,
  });

  return res.status(200).json({
    status: "success",
    data: {
      user: result.user,
      accessToken: result.accessToken,
      csrfToken: result.csrfToken,
      tokenType: "Bearer",
      expiresIn: JWT_EXPIRES_IN,
    },
  });
};

export const getMe = (req, res) => {
  res.status(200).json({
    status: "success",
    data: {
      user: req.user,
    },
  });
};

export const removeAccount = async (req, res) => {
  await deleteAccount(req.user.id, req.validated.body.password);

  res.status(200).json({
    status: "success",
    message: "La cuenta y todos sus datos fueron eliminados correctamente",
  });
};

export const forgotPassword = async (req, res) => {
  await requestPasswordReset(req.validated.body.email);

  res.status(200).json({
    status: "success",
    message:
      "Si el correo está registrado, recibirás instrucciones para restablecer tu contraseña.",
  });
};

export const resetPassword = async (req, res) => {
  await resetUserPassword(
    req.validated.body.token,
    req.validated.body.newPassword,
  );

  res.status(200).json({
    status: "success",
    message: "La contraseña fue restablecida correctamente",
  });
};

export const logout = async (req, res) => {
  await logoutUserSession({
    refreshToken: req.cookies?.[SESSION_COOKIE_NAME],
    csrfCookie: req.cookies?.[CSRF_COOKIE_NAME],
    csrfHeader: req.get("X-CSRF-Token"),
  });

  res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS);
  res.clearCookie(CSRF_COOKIE_NAME, CSRF_COOKIE_OPTIONS);

  return res.status(204).end();
};
