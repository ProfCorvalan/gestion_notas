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

export const register = async (req, res) => {
  const user = await registerUser(req.validated.body);

  res.status(201).json({
    status: "success",
    message: "Usuario registrado correctamente",
    data: user,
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

  res.status(200).json({
    status: "success",
    message: "Inicio de sesión correcto",
    data: {
      user: result.user,
      accessToken: result.accessToken,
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
