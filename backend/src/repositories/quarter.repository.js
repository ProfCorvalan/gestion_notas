import { pool } from "../config/database.js";
import { updateAutomaticRite } from "./rite.repository.js";
import { recalculateAnnualRite } from "./riteAnnual.repository.js";

export const findQuartersByCourse = async (courseId) => {
  const [rows] = await pool.execute(
    `SELECT
       cuatrimestre,
       estado,
       cerrado_en,
       modalidad_cuatrimestral
     FROM cuatrimestre_estado
     WHERE curso_id = ?
     ORDER BY cuatrimestre ASC`,
    [courseId],
  );

  return rows;
};

export const updateQuarterModality = async (courseId, quarter, modality) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.execute(
      `SELECT estado
       FROM cuatrimestre_estado
       WHERE curso_id = ? AND cuatrimestre = ?
       FOR UPDATE`,
      [courseId, quarter],
    );

    if (rows.length === 0) {
      const error = new Error("Cuatrimestre no encontrado");
      error.statusCode = 404;
      throw error;
    }

    if (rows[0].estado !== "abierto") {
      const error = new Error(
        "No se puede modificar la modalidad de un cuatrimestre cerrado",
      );
      error.statusCode = 409;
      throw error;
    }

    await connection.execute(
      `UPDATE cuatrimestre_estado
       SET modalidad_cuatrimestral = ?
       WHERE curso_id = ? AND cuatrimestre = ?`,
      [modality, courseId, quarter],
    );

    await connection.commit();

    return {
      cuatrimestre: quarter,
      modalidad_cuatrimestral: modality,
    };
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // Se conserva el error original.
    }

    throw error;
  } finally {
    connection.release();
  }
};

export const updateQuarterStatus = async (
  courseId,
  quarter,
  newStatus,
  userId,
  motivo = null,
) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.execute(
      `SELECT estado
       FROM cuatrimestre_estado
       WHERE curso_id = ? AND cuatrimestre = ?
       FOR UPDATE`,
      [courseId, quarter],
    );

    if (rows.length === 0) {
      const error = new Error("Cuatrimestre no encontrado");
      error.statusCode = 404;
      throw error;
    }

    const currentStatus = rows[0].estado;

    if (currentStatus === newStatus) {
      const error = new Error(
        newStatus === "cerrado"
          ? "El cuatrimestre ya está cerrado"
          : "El cuatrimestre ya está abierto",
      );
      error.statusCode = 409;
      throw error;
    }

    // Al reabrir un cuatrimestre, reabrir también el registro anual
    // si estaba cerrado.
    if (newStatus === "abierto") {
      const [annualRows] = await connection.execute(
        `SELECT estado
     FROM rite_anual_curso
     WHERE curso_id = ? AND usuario_id = ?
     FOR UPDATE`,
        [courseId, userId],
      );

      if (annualRows.length > 0 && annualRows[0].estado === "cerrado") {
        await connection.execute(
          `UPDATE rite_anual_curso
       SET estado = 'abierto',
           cerrado_en = NULL
       WHERE curso_id = ? AND usuario_id = ?`,
          [courseId, userId],
        );

        await connection.execute(
          `INSERT INTO auditoria_rite_anual_curso (
         curso_id,
         usuario_id,
         accion,
         motivo
       ) VALUES (?, ?, 'reapertura', ?)`,
          [courseId, userId, motivo],
        );
      }
    }

    if (newStatus === "cerrado") {
      const [enrollments] = await connection.execute(
        `SELECT id
         FROM inscripcion
         WHERE curso_id = ?`,
        [courseId],
      );

      for (const enrollment of enrollments) {
        await updateAutomaticRite(connection, courseId, quarter, enrollment.id);
      }
    }

    await connection.execute(
      `UPDATE cuatrimestre_estado
   SET estado = ?,
       cerrado_en = CASE
         WHEN ? = 'cerrado' THEN CURRENT_TIMESTAMP
         ELSE NULL
       END
   WHERE curso_id = ? AND cuatrimestre = ?`,
      [newStatus, newStatus, courseId, quarter],
    );

    if (newStatus === "cerrado" && Number(quarter) === 2) {
      await recalculateAnnualRite(connection, courseId);
    }

    await connection.execute(
      `INSERT INTO auditoria_cuatrimestre (
         curso_id,
         usuario_id,
         cuatrimestre,
         accion,
         motivo
       ) VALUES (?, ?, ?, ?, ?)`,
      [
        courseId,
        userId,
        quarter,
        newStatus === "cerrado" ? "cierre" : "reapertura",
        motivo,
      ],
    );

    await connection.commit();

    return {
      cuatrimestre: quarter,
      estado: newStatus,
    };
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // Se conserva el error original.
    }

    throw error;
  } finally {
    connection.release();
  }
};
