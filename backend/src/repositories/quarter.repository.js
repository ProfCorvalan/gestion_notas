import { pool } from "../config/database.js";

export const findQuartersByCourse = async (courseId) => {
  const [rows] = await pool.execute(
    `SELECT
       cuatrimestre,
       estado,
       cerrado_en
     FROM cuatrimestre_estado
     WHERE curso_id = ?
     ORDER BY cuatrimestre ASC`,
    [courseId],
  );

  return rows;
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

    await connection.execute(
      `UPDATE cuatrimestre_estado
       SET estado = ?,
           cerrado_en = ?
       WHERE curso_id = ? AND cuatrimestre = ?`,
      [
        newStatus,
        newStatus === "cerrado" ? new Date() : null,
        courseId,
        quarter,
      ],
    );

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
