import { randomBytes, createHash } from "node:crypto";
import { pool } from "../config/database.js";
import { sendEmail } from "./email.service.js";
import { deleteSessionsByUserId } from "../repositories/session.repository.js";

import {
  findUserByEmail,
  invalidatePasswordResetTokens,
  createPasswordResetToken,
  findPasswordResetTokenForUpdate,
  consumePasswordResetToken,
  updateUserPassword,
  lockUserForPasswordReset,
} from "../repositories/user.repository.js";

import { hashPassword } from "./password.service.js";

const generateResetToken = () => {
  return randomBytes(32).toString("hex");
};

const hashResetToken = (token) => {
  return createHash("sha256").update(token).digest("hex");
};

export const requestPasswordReset = async (email) => {
  const user = await findUserByEmail(email);

  // No revelar si el correo está registrado.
  if (!user) {
    return;
  }

  const token = generateResetToken();
  const tokenHash = hashResetToken(token);

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const lockedUser = await lockUserForPasswordReset(connection, user.id);

    if (!lockedUser) {
      await connection.rollback();
      return;
    }

    await invalidatePasswordResetTokens(connection, user.id);

    await createPasswordResetToken(connection, user.id, tokenHash);

    await connection.commit();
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

  const resetUrl = new URL("/reset-password", process.env.FRONTEND_URL);
  resetUrl.hash = `token=${token}`;

  try {
    await sendEmail({
      to: user.email,
      subject: "Recuperación de contraseña - Gestión de Notas",
      text: `Para restablecer tu contraseña, ingresá al siguiente enlace: ${resetUrl.toString()}\n\nEl enlace vence en una hora. Si no solicitaste este cambio, ignorá este correo.`,
      html: `
        <h2>Recuperación de contraseña</h2>
        <p>Recibimos una solicitud para restablecer tu contraseña.</p>
        <p><a href="${resetUrl.toString()}">Restablecer contraseña</a></p>
        <p>El enlace vence en una hora.</p>
        <p>Si no solicitaste este cambio, ignorá este correo.</p>
      `,
    });
  } catch (error) {
    console.error("No se pudo enviar el correo de recuperación", {
      name: error.name,
      code: error.code,
    });
  }
};

export const resetPassword = async (token, newPassword) => {
  const tokenHash = hashResetToken(token);
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const resetToken = await findPasswordResetTokenForUpdate(
      connection,
      tokenHash,
    );

    if (!resetToken) {
      const error = new Error("El enlace es inválido o expiró");
      error.statusCode = 400;
      throw error;
    }

    const passwordHash = await hashPassword(newPassword);

    const consumedRows = await consumePasswordResetToken(
      connection,
      resetToken.id,
    );

    if (consumedRows !== 1) {
      const error = new Error("El enlace es inválido o expiró");
      error.statusCode = 400;
      throw error;
    }

    const updatedRows = await updateUserPassword(
      connection,
      resetToken.usuario_id,
      passwordHash,
    );

    if (updatedRows !== 1) {
      throw new Error("No se pudo actualizar la contraseña");
    }
    await deleteSessionsByUserId(connection, resetToken.usuario_id);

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
