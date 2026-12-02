import { pool } from "../config/database.js";

// Consultar el RITE anual de todos los alumnos del curso.
export const findAnnualRiteByCourse = async (courseId) => {
  const [rows] = await pool.execute(
    `SELECT
       i.id AS inscripcion_id,
       a.id AS alumno_id,
       a.apellido,
       a.nombre,
       ra.estado AS rite,
       ra.origen,
       ra.actualizado_en
     FROM inscripcion i
     INNER JOIN alumno a
       ON a.id = i.alumno_id
     LEFT JOIN rite_anual ra
       ON ra.inscripcion_id = i.id
      AND ra.curso_id = i.curso_id
     WHERE i.curso_id = ?
     ORDER BY a.apellido ASC, a.nombre ASC`,
    [courseId],
  );

  return rows.map((row) => ({
    ...row,
    inscripcion_id: String(row.inscripcion_id),
    alumno_id: String(row.alumno_id),
  }));
};

// Asignar o modificar el RITE anual de una inscripción.
export const setAnnualRite = async (courseId, enrollmentId, status) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Bloquear el registro anual para evitar modificaciones concurrentes.
    const [annualRows] = await connection.execute(
      `SELECT estado
       FROM rite_anual_curso
       WHERE curso_id = ?
       FOR UPDATE`,
      [courseId],
    );

    if (annualRows.length === 0) {
      const error = new Error("Registro anual no encontrado");
      error.statusCode = 404;
      throw error;
    }

    if (annualRows[0].estado !== "abierto") {
      const error = new Error("El registro anual está cerrado");
      error.statusCode = 409;
      throw error;
    }

    // Verificar que la inscripción pertenezca al curso.
    const [enrollmentRows] = await connection.execute(
      `SELECT id
       FROM inscripcion
       WHERE id = ? AND curso_id = ?
       LIMIT 1`,
      [enrollmentId, courseId],
    );

    if (enrollmentRows.length === 0) {
      const error = new Error("Inscripción no encontrada");
      error.statusCode = 404;
      throw error;
    }

    // Obtener el estado anterior.
    const [riteRows] = await connection.execute(
      `SELECT estado
       FROM rite_anual
       WHERE inscripcion_id = ? AND curso_id = ?
       FOR UPDATE`,
      [enrollmentId, courseId],
    );

    const previousStatus = riteRows[0]?.estado ?? null;

    // Evitar actualizaciones y auditorías innecesarias.
    if (previousStatus === status) {
      await connection.commit();

      return {
        inscripcion_id: String(enrollmentId),
        estado: status,
        origen: "manual",
      };
    }

    // Insertar o actualizar el estado manual.
    if (riteRows.length > 0) {
      await connection.execute(
        `UPDATE rite_anual
         SET estado = ?, origen = 'manual'
         WHERE inscripcion_id = ? AND curso_id = ?`,
        [status, enrollmentId, courseId],
      );
    } else {
      await connection.execute(
        `INSERT INTO rite_anual (
           inscripcion_id,
           curso_id,
           estado,
           origen
         ) VALUES (?, ?, ?, 'manual')`,
        [enrollmentId, courseId, status],
      );
    }

    // Registrar la modificación.
    await connection.execute(
      `INSERT INTO auditoria_rite_anual (
         inscripcion_id,
         curso_id,
         usuario_id,
         estado_anterior,
         estado_nuevo
       ) VALUES (?, ?, (
         SELECT usuario_id
         FROM inscripcion
         WHERE id = ? AND curso_id = ?
       ), ?, ?)`,
      [enrollmentId, courseId, enrollmentId, courseId, previousStatus, status],
    );

    await connection.commit();

    return {
      inscripcion_id: String(enrollmentId),
      estado: status,
      origen: "manual",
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

// Cerrar o reabrir el registro anual.
export const updateAnnualRiteStatus = async (
  courseId,
  userId,
  newStatus,
  motivo = null,
) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Bloquear el registro anual.
    const [rows] = await connection.execute(
      `SELECT estado
       FROM rite_anual_curso
       WHERE curso_id = ? AND usuario_id = ?
       FOR UPDATE`,
      [courseId, userId],
    );

    if (rows.length === 0) {
      const error = new Error("Registro anual no encontrado");
      error.statusCode = 404;
      throw error;
    }

    const currentStatus = rows[0].estado;

    if (currentStatus === newStatus) {
      const error = new Error(
        newStatus === "cerrado"
          ? "El registro anual ya está cerrado"
          : "El registro anual ya está abierto",
      );
      error.statusCode = 409;
      throw error;
    }

    const action = newStatus === "cerrado" ? "cierre" : "reapertura";

    // Usar el reloj de MySQL para mantener consistencia temporal.
    await connection.execute(
      `UPDATE rite_anual_curso
       SET estado = ?,
           cerrado_en = CASE
             WHEN ? = 'cerrado' THEN CURRENT_TIMESTAMP
             ELSE NULL
           END
       WHERE curso_id = ? AND usuario_id = ?`,
      [newStatus, newStatus, courseId, userId],
    );

    // Auditar el cierre o la reapertura.
    await connection.execute(
      `INSERT INTO auditoria_rite_anual_curso (
         curso_id,
         usuario_id,
         accion,
         motivo
       ) VALUES (?, ?, ?, ?)`,
      [courseId, userId, action, motivo],
    );

    await connection.commit();

    return {
      curso_id: String(courseId),
      estado: newStatus,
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
