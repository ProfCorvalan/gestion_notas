import { pool } from "../config/database.js";

export const findRiteByCourseAndQuarter = async (courseId, quarter) => {
  const [rows] = await pool.execute(
    `SELECT
       i.id AS inscripcion_id,
       a.id AS alumno_id,
       a.apellido,
       a.nombre,
       r.estado AS rite,
       r.origen,
       ix.nota AS nota_intensificacion,
       ROUND(
         AVG(
           CASE
             WHEN er.id IS NOT NULL THEN
               CASE
                 WHEN nr.estado = 'calificada' THEN nr.valor
                 ELSE NULL
               END
             WHEN no.estado = 'calificada' THEN no.valor
             ELSE NULL
           END
         ),
         2
       ) AS promedio
     FROM inscripcion i
     INNER JOIN alumno a
       ON a.id = i.alumno_id
      AND a.usuario_id = i.usuario_id
     LEFT JOIN evaluacion e
       ON e.curso_id = i.curso_id
      AND e.cuatrimestre = ?
      AND e.tipo = 'original'
     LEFT JOIN evaluacion er
       ON er.evaluacion_base_id = e.id
     LEFT JOIN nota no
       ON no.inscripcion_id = i.id
      AND no.evaluacion_id = e.id
     LEFT JOIN nota nr
       ON nr.inscripcion_id = i.id
      AND nr.evaluacion_id = er.id
     LEFT JOIN rite r
       ON r.inscripcion_id = i.id
      AND r.cuatrimestre = ?
     LEFT JOIN intensificacion ix
       ON ix.inscripcion_id = i.id
      AND ix.curso_id = i.curso_id
      AND ix.cuatrimestre = ?
     WHERE i.curso_id = ?
     GROUP BY
       i.id,
       a.id,
       a.apellido,
       a.nombre,
       r.estado,
       r.origen,
       ix.nota
     ORDER BY a.apellido ASC, a.nombre ASC`,
    [quarter, quarter, quarter, courseId],
  );

  return rows.map((row) => ({
    ...row,
    inscripcion_id: row.inscripcion_id.toString(),
    alumno_id: row.alumno_id.toString(),
    promedio: row.promedio === null ? null : Number(row.promedio),
  }));
};

export const updateAutomaticRite = async (
  connection,
  courseId,
  quarter,
  enrollmentId,
) => {
  // 1. Consultar la intensificación.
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

  let status = null;

  // 2. Una intensificación aprobada determina TEA.
  if (intensificationPassed) {
    status = "TEA";
  } else {
    // 3. Si no aprobó la intensificación, calcular el promedio habitual.
    const [rows] = await connection.execute(
      `SELECT
         ROUND(
           AVG(
             CASE
               WHEN er.id IS NOT NULL THEN
                 CASE
                   WHEN nr.estado = 'calificada' THEN nr.valor
                   ELSE NULL
                 END
               WHEN no.estado = 'calificada' THEN no.valor
               ELSE NULL
             END
           ),
           2
         ) AS promedio
       FROM evaluacion e
       LEFT JOIN evaluacion er
         ON er.evaluacion_base_id = e.id
        AND er.curso_id = e.curso_id
        AND er.cuatrimestre = e.cuatrimestre
       LEFT JOIN nota no
         ON no.inscripcion_id = ?
        AND no.evaluacion_id = e.id
       LEFT JOIN nota nr
         ON nr.inscripcion_id = ?
        AND nr.evaluacion_id = er.id
       WHERE e.curso_id = ?
         AND e.cuatrimestre = ?
         AND e.tipo = 'original'`,
      [enrollmentId, enrollmentId, courseId, quarter],
    );

    const average = rows[0].promedio === null ? null : Number(rows[0].promedio);

    if (average !== null) {
      status = average > 6.5 ? "TEA" : "TEP";
    }
  }

  // 4. Sin resultado automático, eliminar solamente el RITE automático.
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

  // 5. Actualizar únicamente registros automáticos.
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

    if (states[0].estado !== "abierto") {
      const error = new Error(
        "No se puede modificar el RITE de un cuatrimestre cerrado",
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

    await connection.commit();

    return {
      inscripcion_id: enrollmentId,
      cuatrimestre: quarter,
      estado: status,
      origen: "manual",
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
