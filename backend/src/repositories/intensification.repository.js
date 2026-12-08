import { pool } from "../config/database.js";
import { updateAutomaticRite } from "./rite.repository.js";
import { recalculateAnnualRite } from "./riteAnnual.repository.js";

export const findIntensificationsByCourseAndQuarter = async (
  courseId,
  quarter,
) => {
  const [rows] = await pool.execute(
    `SELECT
       i.id AS inscripcion_id,
       a.id AS alumno_id,
       a.apellido,
       a.nombre,
       r.estado AS rite,
       r.origen,
       ix.id AS intensificacion_id,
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
       AND (
         r.estado IN ('TEP', 'TED')
         OR ix.id IS NOT NULL
       )
     ORDER BY a.apellido ASC, a.nombre ASC`,
    [quarter, quarter, courseId],
  );

  return rows.map((row) => ({
    ...row,
    inscripcion_id: row.inscripcion_id.toString(),
    alumno_id: row.alumno_id.toString(),
    intensificacion_id: row.intensificacion_id?.toString() ?? null,
  }));
};

export const upsertIntensification = async (
  courseId,
  quarter,
  enrollmentId,
  grade,
) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Bloquear el estado del cuatrimestre.
    const [quarters] = await connection.execute(
      `SELECT estado
       FROM cuatrimestre_estado
       WHERE curso_id = ?
         AND cuatrimestre = ?
       FOR UPDATE`,
      [courseId, quarter],
    );

    if (quarters.length === 0) {
      const error = new Error("Cuatrimestre no encontrado");
      error.statusCode = 404;
      throw error;
    }

    if (quarters[0].estado !== "cerrado") {
      const error = new Error(
        "Solo se pueden cargar intensificaciones después de cerrar el cuatrimestre",
      );
      error.statusCode = 409;
      throw error;
    }

    // 2. Verificar que la inscripción pertenezca al curso.
    const [enrollments] = await connection.execute(
      `SELECT id
       FROM inscripcion
       WHERE id = ?
         AND curso_id = ?
       FOR UPDATE`,
      [enrollmentId, courseId],
    );

    if (enrollments.length === 0) {
      const error = new Error("Inscripción no encontrada en el curso");
      error.statusCode = 404;
      throw error;
    }

    // 3. Comprobar si ya existe una intensificación.
    const [existingIntensifications] = await connection.execute(
      `SELECT id
       FROM intensificacion
       WHERE inscripcion_id = ?
         AND curso_id = ?
         AND cuatrimestre = ?
       FOR UPDATE`,
      [enrollmentId, courseId, quarter],
    );

    const intensificationExists = existingIntensifications.length > 0;

    // 4. Si es una nueva intensificación, exigir RITE TEP o TED.
    if (!intensificationExists) {
      const [rites] = await connection.execute(
        `SELECT estado
         FROM rite
         WHERE inscripcion_id = ?
           AND curso_id = ?
           AND cuatrimestre = ?
         FOR UPDATE`,
        [enrollmentId, courseId, quarter],
      );

      if (rites.length === 0 || !["TEP", "TED"].includes(rites[0].estado)) {
        const error = new Error(
          "Solo pueden intensificar los alumnos con RITE TEP o TED",
        );
        error.statusCode = 409;
        throw error;
      }
    }

    // 5. Crear o modificar la nota de intensificación.
    const [result] = await connection.execute(
      `INSERT INTO intensificacion (
         inscripcion_id,
         curso_id,
         cuatrimestre,
         nota
       )
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         id = LAST_INSERT_ID(id),
         nota = VALUES(nota)`,
      [enrollmentId, courseId, quarter, grade],
    );
    // 6. Actualizar el RITE automático.
    await updateAutomaticRite(connection, courseId, quarter, enrollmentId);

    // 7. Recalcular el RITE anual si corresponde.
    await recalculateAnnualRite(connection, courseId, enrollmentId);

    // 8. Confirmar la operación.
    await connection.commit();

    return {
      id: result.insertId.toString(),
      inscripcion_id: enrollmentId,
      cuatrimestre: quarter,
      nota: grade,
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
