import { verifyAccessToken } from "../config/jwt.js";
import { findUserById } from "../repositories/user.repository.js";

export const authenticate = async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      status: "error",
      message: "Token de autenticación requerido",
    });
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    return res.status(401).json({
      status: "error",
      message: "Token de autenticación requerido",
    });
  }

  let payload;

  try {
    payload = verifyAccessToken(token);
  } catch {
    return res.status(401).json({
      status: "error",
      message: "Token inválido o expirado",
    });
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    typeof payload.sub !== "string" ||
    !/^[1-9]\d*$/.test(payload.sub) ||
    typeof payload.email !== "string" ||
    payload.email.length === 0 ||
    !Number.isInteger(payload.tokenVersion) ||
    payload.tokenVersion < 0
  ) {
    return res.status(401).json({
      status: "error",
      message: "Token inválido o expirado",
    });
  }

  const user = await findUserById(payload.sub);

  if (!user || user.token_version !== payload.tokenVersion) {
    return res.status(401).json({
      status: "error",
      message: "Token inválido o expirado",
    });
  }

  req.user = {
    id: user.id.toString(),
    email: user.email,
  };

  return next();
};
