import { pool } from "../config/database.js";
import {
  calculateStudentAverage,
  calculateCourseAverages,
} from "./grade-calculation.repository.js";
import { recalculateAnnualRite } from "./riteAnnual.repository.js";

export const findRiteByCourseAndQuarter = async (courseId, quarter) => {
  const connection = await pool.getConnection();

  try {
    const [enrollments] = await connection.execute(
      `SELECT
         i.id AS inscripcion_id,
         a.id AS alumno_id,
         a.apellido,
         a.nombre,
         r.estado AS rite,
         r.origen,
         ix.nota AS nota_intensificacion
       FROM inscripcion i
       INNER JOIN alumno a
         ON a.id = i.alumno_id
        AND a.usuario_id = i.usuario_id
       LEFT JOIN rite r
         ON r.inscripcion_id = i.id
        AND r.curso_id = i.curso_id
        AND r.cuatrimestre = ?
       LEFT JOIN intensificacion ix
         ON ix.inscripcion_id = i.id
        AND ix.curso_id = i.curso_id
        AND ix.cuatrimestre = ?
       WHERE i.curso_id = ?
       ORDER BY a.apellido ASC, a.nombre ASC`,
      [quarter, quarter, courseId],
    );

    const rows = await Promise.all(
      enrollments.map(async (enrollment) => {
        const average = await calculateStudentAverage(
          connection,
          courseId,
          quarter,
          enrollment.inscripcion_id,
        );

        return {
          ...enrollment,
          promedio: average,
        };
      }),
    );

    return rows.map((row) => ({
      ...row,
      inscripcion_id: row.inscripcion_id.toString(),
      alumno_id: row.alumno_id.toString(),
      promedio: row.promedio === null ? null : Number(row.promedio),
    }));
  } finally {
    connection.release();
  }
};

export const updateAutomaticRitesForQuarter = async (
  connection,
  courseId,
  quarter,
) => {
  // Obtener todos los promedios con una sola consulta.
  const averages = await calculateCourseAverages(connection, courseId, quarter);

  // Obtener todas las intensificaciones con una sola consulta.
  const [intensifications] = await connection.execute(
    `SELECT inscripcion_id, nota
     FROM intensificacion
     WHERE curso_id = ?
       AND cuatrimestre = ?`,
    [courseId, quarter],
  );

  const intensificationMap = new Map(
    intensifications.map((item) => [
      String(item.inscripcion_id),
      Number(item.nota),
    ]),
  );

  const rites = [];

  for (const [enrollmentId, average] of averages) {
    const intensification = intensificationMap.get(enrollmentId);

    let status = null;

    if (intensification !== undefined && intensification >= 7) {
      status = "TEA";
    } else if (average !== null) {
      status = average >= 7 ? "TEA" : "TEP";
    }

    if (status !== null) {
      rites.push([enrollmentId, courseId, quarter, status]);
    }
  }

  // Eliminar únicamente RITE automáticos que ya no corresponden.
  if (rites.length === 0) {
    await connection.execute(
      `DELETE FROM rite
       WHERE curso_id = ?
         AND cuatrimestre = ?
         AND origen = 'automatico'`,
      [courseId, quarter],
    );
  } else {
    const enrollmentIds = rites.map(([id]) => id);
    const placeholders = enrollmentIds.map(() => "?").join(", ");

    await connection.execute(
      `DELETE FROM rite
       WHERE curso_id = ?
         AND cuatrimestre = ?
         AND origen = 'automatico'
         AND inscripcion_id NOT IN (${placeholders})`,
      [courseId, quarter, ...enrollmentIds],
    );

    // Insertar o actualizar en lotes.
    const batchSize = 250;

    for (let index = 0; index < rites.length; index += batchSize) {
      const batch = rites.slice(index, index + batchSize);

      const values = batch.map(() => "(?, ?, ?, ?, 'automatico')").join(", ");
      const params = batch.flat();

      await connection.execute(
        `INSERT INTO rite (
           inscripcion_id,
           curso_id,
           cuatrimestre,
           estado,
           origen
         )
         VALUES ${values}
         ON DUPLICATE KEY UPDATE
           estado = CASE
             WHEN origen = 'automatico' THEN VALUES(estado)
             ELSE estado
           END`,
        params,
      );
    }
  }
};

export const updateAutomaticRite = async (
  connection,
  courseId,
  quarter,
  enrollmentId,
) => {
  const [intensifications] = await connection.execute(
    `SELECT nota
     FROM intensificacion
     WHERE inscripcion_id = ?
       AND curso_id = ?
       AND cuatrimestre = ?
     LIMIT 1`,
    [enrollmentId, courseId, quarter],
  );

  const intensificationPassed =
    intensifications.length > 0 && intensifications[0].nota >= 7;

  if (intensificationPassed) {
    const [result] = await connection.execute(
      `UPDATE rite
       SET estado = 'TEA'
       WHERE inscripcion_id = ?
         AND curso_id = ?
         AND cuatrimestre = ?
         AND origen = 'automatico'`,
      [enrollmentId, courseId, quarter],
    );

    if (result.affectedRows === 0) {
      const [existing] = await connection.execute(
        `SELECT id
         FROM rite
         WHERE inscripcion_id = ?
           AND curso_id = ?
           AND cuatrimestre = ?
         LIMIT 1`,
        [enrollmentId, courseId, quarter],
      );

      if (existing.length === 0) {
        await connection.execute(
          `INSERT INTO rite (
             inscripcion_id,
             curso_id,
             cuatrimestre,
             estado,
             origen
           )
           VALUES (?, ?, ?, 'TEA', 'automatico')`,
          [enrollmentId, courseId, quarter],
        );
      }
    }

    return;
  }

  let status = null;

  const average = await calculateStudentAverage(
    connection,
    courseId,
    quarter,
    enrollmentId,
  );

  if (average !== null) {
    status = average >= 7 ? "TEA" : "TEP";
  }

  if (status === null) {
    await connection.execute(
      `DELETE FROM rite
       WHERE inscripcion_id = ?
         AND curso_id = ?
         AND cuatrimestre = ?
         AND origen = 'automatico'`,
      [enrollmentId, courseId, quarter],
    );

    return;
  }

  const [result] = await connection.execute(
    `UPDATE rite
     SET estado = ?
     WHERE inscripcion_id = ?
       AND curso_id = ?
       AND cuatrimestre = ?
       AND origen = 'automatico'`,
    [status, enrollmentId, courseId, quarter],
  );

  if (result.affectedRows === 0) {
    const [existing] = await connection.execute(
      `SELECT id
       FROM rite
       WHERE inscripcion_id = ?
         AND curso_id = ?
         AND cuatrimestre = ?
       LIMIT 1`,
      [enrollmentId, courseId, quarter],
    );

    if (existing.length === 0) {
      await connection.execute(
        `INSERT INTO rite (
           inscripcion_id,
           curso_id,
           cuatrimestre,
           estado,
           origen
         )
         VALUES (?, ?, ?, ?, 'automatico')`,
        [enrollmentId, courseId, quarter, status],
      );
    }
  }
};

export const setManualRite = async (
  courseId,
  quarter,
  enrollmentId,
  status,
) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [states] = await connection.execute(
      `SELECT estado
       FROM cuatrimestre_estado
       WHERE curso_id = ? AND cuatrimestre = ?
       FOR UPDATE`,
      [courseId, quarter],
    );

    if (states.length === 0) {
      const error = new Error("Cuatrimestre no encontrado");
      error.statusCode = 404;
      throw error;
    }

    if (states[0].estado !== "cerrado") {
      const error = new Error(
        "Solo se puede modificar el RITE de un cuatrimestre cerrado",
      );
      error.statusCode = 409;
      throw error;
    }

    const [enrollments] = await connection.execute(
      `SELECT id
       FROM inscripcion
       WHERE id = ? AND curso_id = ?
       LIMIT 1`,
      [enrollmentId, courseId],
    );

    if (enrollments.length === 0) {
      const error = new Error("Inscripción no encontrada en el curso");
      error.statusCode = 404;
      throw error;
    }

    await connection.execute(
      `INSERT INTO rite (
         inscripcion_id,
         curso_id,
         cuatrimestre,
         estado,
         origen
       )
       VALUES (?, ?, ?, ?, 'manual')
       ON DUPLICATE KEY UPDATE
         estado = VALUES(estado),
         origen = 'manual'`,
      [enrollmentId, courseId, quarter, status],
    );

    await recalculateAnnualRite(connection, courseId, enrollmentId);

    await connection.commit();

    return {
      inscripcion_id: enrollmentId,
      cuatrimestre: quarter,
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
