import { pool } from "../config/database.js";
import {
  calculateStudentAverage,
  calculateCourseAverages,
} from "./grade-calculation.repository.js";

// Consultar el RITE anual de todos los alumnos del curso.
export const findAnnualRiteByCourse = async (courseId) => {
  const connection = await pool.getConnection();

  try {
    const [annualRows] = await connection.execute(
      `SELECT estado
       FROM rite_anual_curso
       WHERE curso_id = ?
       LIMIT 1`,
      [courseId],
    );

    const [rows] = await connection.execute(
      `SELECT
         i.id AS inscripcion_id,
         a.id AS alumno_id,
         a.apellido,
         a.nombre,
         ra.estado AS rite,
         ra.origen,
         ra.actualizado_en,
         r1.estado AS rite_cuatrimestre_1,
         r2.estado AS rite_cuatrimestre_2,
         ix1.nota AS intensificacion_1,
         ix2.nota AS intensificacion_2
       FROM inscripcion i
       INNER JOIN alumno a
         ON a.id = i.alumno_id
        AND a.usuario_id = i.usuario_id
       LEFT JOIN rite_anual ra
         ON ra.inscripcion_id = i.id
        AND ra.curso_id = i.curso_id
       LEFT JOIN rite r1
         ON r1.inscripcion_id = i.id
        AND r1.curso_id = i.curso_id
        AND r1.cuatrimestre = 1
       LEFT JOIN rite r2
         ON r2.inscripcion_id = i.id
        AND r2.curso_id = i.curso_id
        AND r2.cuatrimestre = 2
       LEFT JOIN intensificacion ix1
         ON ix1.inscripcion_id = i.id
        AND ix1.curso_id = i.curso_id
        AND ix1.cuatrimestre = 1
       LEFT JOIN intensificacion ix2
         ON ix2.inscripcion_id = i.id
        AND ix2.curso_id = i.curso_id
        AND ix2.cuatrimestre = 2
       WHERE i.curso_id = ?
       ORDER BY a.apellido ASC, a.nombre ASC`,
      [courseId],
    );

    // Obtener los promedios de ambos cuatrimestres en bloque.
    const averages1 = await calculateCourseAverages(connection, courseId, 1);

    const averages2 = await calculateCourseAverages(connection, courseId, 2);

    const students = rows.map((row) => {
      const enrollmentId = String(row.inscripcion_id);

      const average1 = averages1.get(enrollmentId) ?? null;
      const average2 = averages2.get(enrollmentId) ?? null;

      const grade1 =
        row.intensificacion_1 !== null && Number(row.intensificacion_1) >= 7
          ? Number(row.intensificacion_1)
          : average1;

      const grade2 =
        row.intensificacion_2 !== null && Number(row.intensificacion_2) >= 7
          ? Number(row.intensificacion_2)
          : average2;

      const notaFinalAnual =
        grade1 === null || grade2 === null
          ? null
          : Number(((grade1 + grade2) / 2).toFixed(2));

      return {
        inscripcion_id: enrollmentId,
        alumno_id: String(row.alumno_id),
        apellido: row.apellido,
        nombre: row.nombre,
        rite: row.rite,
        origen: row.origen,
        actualizado_en: row.actualizado_en,
        nota_final_anual: notaFinalAnual,
        rite_cuatrimestre_1: row.rite_cuatrimestre_1,
        rite_cuatrimestre_2: row.rite_cuatrimestre_2,
      };
    });

    return {
      estado_registro_anual: annualRows[0]?.estado ?? null,
      alumnos: students,
    };
  } finally {
    connection.release();
  }
};

// Calcular y actualizar el RITE anual automático.
// Si enrollmentId es null, procesa todas las inscripciones del curso.
export const recalculateAnnualRite = async (
  connection,
  courseId,
  enrollmentId = null,
) => {
  // 1. El registro anual debe estar abierto.
  const [annualCourses] = await connection.execute(
    `SELECT estado
     FROM rite_anual_curso
     WHERE curso_id = ?
     FOR UPDATE`,
    [courseId],
  );

  if (annualCourses.length === 0 || annualCourses[0].estado !== "abierto") {
    return [];
  }

  // 2. Ambos cuatrimestres deben estar cerrados.
  const [quarters] = await connection.execute(
    `SELECT cuatrimestre, estado
     FROM cuatrimestre_estado
     WHERE curso_id = ?
       AND cuatrimestre IN (1, 2)`,
    [courseId],
  );

  const closedQuarters = new Set(
    quarters
      .filter((quarter) => quarter.estado === "cerrado")
      .map((quarter) => Number(quarter.cuatrimestre)),
  );

  if (!closedQuarters.has(1) || !closedQuarters.has(2)) {
    return [];
  }

  // 3. Obtener las inscripciones, RITE e intensificaciones.
  const enrollmentFilter = enrollmentId !== null ? "AND i.id = ?" : "";

  const enrollmentParams =
    enrollmentId !== null ? [courseId, enrollmentId] : [courseId];

  const [enrollments] = await connection.execute(
    `SELECT
       i.id AS inscripcion_id,
       r1.estado AS estado_1,
       r2.estado AS estado_2,
       ix1.nota AS intensificacion_1,
       ix2.nota AS intensificacion_2
     FROM inscripcion i
     LEFT JOIN rite r1
       ON r1.inscripcion_id = i.id
      AND r1.curso_id = i.curso_id
      AND r1.cuatrimestre = 1
     LEFT JOIN rite r2
       ON r2.inscripcion_id = i.id
      AND r2.curso_id = i.curso_id
      AND r2.cuatrimestre = 2
     LEFT JOIN intensificacion ix1
       ON ix1.inscripcion_id = i.id
      AND ix1.curso_id = i.curso_id
      AND ix1.cuatrimestre = 1
     LEFT JOIN intensificacion ix2
       ON ix2.inscripcion_id = i.id
      AND ix2.curso_id = i.curso_id
      AND ix2.cuatrimestre = 2
     WHERE i.curso_id = ?
       ${enrollmentFilter}`,
    enrollmentParams,
  );

  // 4. Obtener los promedios.
  let averages1;
  let averages2;

  if (enrollmentId !== null) {
    const average1 = await calculateStudentAverage(
      connection,
      courseId,
      1,
      enrollmentId,
    );

    const average2 = await calculateStudentAverage(
      connection,
      courseId,
      2,
      enrollmentId,
    );

    averages1 = new Map([[String(enrollmentId), average1]]);
    averages2 = new Map([[String(enrollmentId), average2]]);
  } else {
    averages1 = await calculateCourseAverages(connection, courseId, 1);

    averages2 = await calculateCourseAverages(connection, courseId, 2);
  }

  const results = [];
  const ritesToSave = [];

  // 5. Calcular el RITE anual y la nota final de cada inscripción.
  for (const enrollment of enrollments) {
    const rite1 = enrollment.estado_1;
    const rite2 = enrollment.estado_2;

    // No calcular si falta el RITE de alguno de los cuatrimestres.
    if (!rite1 || !rite2) {
      continue;
    }

    let annualStatus;

    if (rite1 === "TED" || rite2 === "TED") {
      annualStatus = "TED";
    } else if (rite1 === "TEP" || rite2 === "TEP") {
      annualStatus = "TEP";
    } else {
      annualStatus = "TEA";
    }

    const currentEnrollmentId = String(enrollment.inscripcion_id);

    const average1 = averages1.get(currentEnrollmentId) ?? null;
    const average2 = averages2.get(currentEnrollmentId) ?? null;

    // La intensificación aprobada reemplaza el promedio
    // únicamente para calcular la nota final anual.
    const grade1 =
      enrollment.intensificacion_1 !== null &&
      Number(enrollment.intensificacion_1) >= 7
        ? Number(enrollment.intensificacion_1)
        : average1;

    const grade2 =
      enrollment.intensificacion_2 !== null &&
      Number(enrollment.intensificacion_2) >= 7
        ? Number(enrollment.intensificacion_2)
        : average2;

    const annualGrade =
      grade1 === null || grade2 === null
        ? null
        : Number(((grade1 + grade2) / 2).toFixed(2));

    ritesToSave.push([currentEnrollmentId, courseId, annualStatus]);

    results.push({
      inscripcion_id: currentEnrollmentId,
      rite: annualStatus,
      nota_final_anual: annualGrade,
    });
  }

  // 6. Insertar o actualizar los RITE anuales por lotes.
  // Los registros manuales se preservan.
  const batchSize = 250;

  for (let index = 0; index < ritesToSave.length; index += batchSize) {
    const batch = ritesToSave.slice(index, index + batchSize);

    const values = batch.map(() => "(?, ?, ?, 'automatico')").join(", ");

    const params = batch.flat();

    await connection.execute(
      `INSERT INTO rite_anual (
         inscripcion_id,
         curso_id,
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

  return results;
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
      `SELECT estado, origen
       FROM rite_anual
       WHERE inscripcion_id = ?
         AND curso_id = ?
       FOR UPDATE`,
      [enrollmentId, courseId],
    );

    const previousStatus = riteRows[0]?.estado ?? null;
    const previousOrigin = riteRows[0]?.origen ?? null;

    // Evitar actualizaciones innecesarias, pero permitir
    // convertir un RITE automático en manual.
    if (previousStatus === status && previousOrigin === "manual") {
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
         SET estado = ?,
             origen = 'manual'
         WHERE inscripcion_id = ?
           AND curso_id = ?`,
        [status, enrollmentId, courseId],
      );
    } else {
      await connection.execute(
        `INSERT INTO rite_anual (
           inscripcion_id,
           curso_id,
           estado,
           origen
         )
         VALUES (?, ?, ?, 'manual')`,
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

    // Bloquear ambos cuatrimestres para evitar reaperturas concurrentes.
    const [quarters] = await connection.execute(
      `SELECT cuatrimestre, estado
       FROM cuatrimestre_estado
       WHERE curso_id = ?
         AND cuatrimestre IN (1, 2)
       ORDER BY cuatrimestre
       FOR UPDATE`,
      [courseId],
    );

    if (
      newStatus === "cerrado" &&
      ![1, 2].every((quarter) =>
        quarters.some(
          (item) =>
            Number(item.cuatrimestre) === quarter && item.estado === "cerrado",
        ),
      )
    ) {
      const error = new Error(
        "El RITE anual requiere que ambos cuatrimestres estén cerrados",
      );
      error.statusCode = 409;
      throw error;
    }

    // Bloquear el registro anual.
    const [rows] = await connection.execute(
      `SELECT estado
       FROM rite_anual_curso
       WHERE curso_id = ?
         AND usuario_id = ?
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
       WHERE curso_id = ?
         AND usuario_id = ?`,
      [newStatus, newStatus, courseId, userId],
    );

    // Auditar el cierre o la reapertura.
    await connection.execute(
      `INSERT INTO auditoria_rite_anual_curso (
         curso_id,
         usuario_id,
         accion,
         motivo
       )
       VALUES (?, ?, ?, ?)`,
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
