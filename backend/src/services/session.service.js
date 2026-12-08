import { timingSafeEqual } from "node:crypto";

import { pool } from "../config/database.js";
import {
  findSessionByRefreshHash,
  rotateSession,
  deleteSession,
} from "../repositories/session.repository.js";
import {
  generateSessionToken,
  hashSessionToken,
} from "./session-token.service.js";
import { generateAccessToken } from "../config/jwt.js";

const safeEqual = (a, b) => {
  if (typeof a !== "string" || typeof b !== "string") {
    return false;
  }

  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);

  return bufferA.length === bufferB.length && timingSafeEqual(bufferA, bufferB);
};

export const refreshUserSession = async ({
  refreshToken,
  csrfCookie,
  csrfHeader,
}) => {
  if (!refreshToken) {
    return null;
  }

  if (!safeEqual(csrfCookie, csrfHeader)) {
    const error = new Error("Token CSRF inválido");
    error.statusCode = 403;
    throw error;
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const session = await findSessionByRefreshHash(
      connection,
      hashSessionToken(refreshToken),
    );

    if (!session) {
      await connection.rollback();
      return null;
    }

    if (!safeEqual(session.csrf_hash, hashSessionToken(csrfHeader))) {
      const error = new Error("Token CSRF inválido");
      error.statusCode = 403;
      throw error;
    }

    const user = {
      id: session.usuario_id.toString(),
      email: session.email,
      emailVerificado: Boolean(session.email_verificado),
      token_version: session.token_version,
    };

    const newRefreshToken = generateSessionToken();
    const newCsrfToken = generateSessionToken();

    const affectedRows = await rotateSession(connection, {
      sessionId: session.id,
      refreshHash: hashSessionToken(newRefreshToken),
      csrfHash: hashSessionToken(newCsrfToken),
    });

    if (affectedRows !== 1) {
      throw new Error("No se pudo renovar la sesión");
    }

    const accessToken = generateAccessToken(user);

    await connection.commit();

    return {
      user,
      accessToken,
      refreshToken: newRefreshToken,
      csrfToken: newCsrfToken,
    };
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // Conservar el error original.
    }

    throw error;
  } finally {
    connection.release();
  }
};

export const logoutUserSession = async ({
  refreshToken,
  csrfCookie,
  csrfHeader,
}) => {
  if (!safeEqual(csrfCookie, csrfHeader)) {
    const error = new Error("Token CSRF inválido");
    error.statusCode = 403;
    throw error;
  }

  if (!refreshToken) {
    return false;
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const session = await findSessionByRefreshHash(
      connection,
      hashSessionToken(refreshToken),
    );

    if (!session) {
      await connection.rollback();
      return false;
    }

    if (!safeEqual(session.csrf_hash, hashSessionToken(csrfHeader))) {
      const error = new Error("Token CSRF inválido");
      error.statusCode = 403;
      throw error;
    }

    const affectedRows = await deleteSession(connection, session.id);

    if (affectedRows !== 1) {
      throw new Error("No se pudo cerrar la sesión");
    }

    await connection.commit();
    return true;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // Conservar el error original.
    }

    throw error;
  } finally {
    connection.release();
  }
};
