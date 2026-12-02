import { pool } from "../config/database.js";

import {
  findUserByEmail,
  createUser,
  findUserByIdForUpdate,
  deleteUserAccount,
} from "../repositories/user.repository.js";

import { hashPassword, verifyPassword } from "./password.service.js";
import { generateAccessToken } from "../config/jwt.js";

export const registerUser = async ({ email, password }) => {
  const existingUser = await findUserByEmail(email);

  if (existingUser) {
    const error = new Error("El email ya está registrado");
    error.statusCode = 409;
    throw error;
  }

  const passwordHash = await hashPassword(password);

  try {
    return await createUser(email, passwordHash);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      const conflict = new Error("El email ya está registrado");
      conflict.statusCode = 409;
      throw conflict;
    }

    throw error;
  }
};

export const loginUser = async ({ email, password }) => {
  const user = await findUserByEmail(email);

  if (!user) {
    return null;
  }

  const passwordIsValid = await verifyPassword(user.password_hash, password);

  if (!passwordIsValid) {
    return null;
  }

  const authenticatedUser = {
    id: user.id.toString(),
    email: user.email,
    emailVerificado: Boolean(user.email_verificado),
    token_version: user.token_version,
  };

  const accessToken = generateAccessToken(authenticatedUser);

  return {
    user: authenticatedUser,
    accessToken,
  };
};

export const deleteAccount = async (userId, password) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const user = await findUserByIdForUpdate(connection, userId);

    if (!user) {
      const error = new Error("La cuenta no existe");
      error.statusCode = 404;
      throw error;
    }

    const passwordIsValid = await verifyPassword(user.password_hash, password);

    if (!passwordIsValid) {
      const error = new Error("La contraseña es incorrecta");
      error.statusCode = 401;
      throw error;
    }

    const deletedRows = await deleteUserAccount(connection, userId);

    if (deletedRows !== 1) {
      throw new Error("No se pudo eliminar la cuenta");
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
