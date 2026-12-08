import { pool } from "../config/database.js";
import { calculateStudentAverage } from "./grade-calculation.repository.js";

// Consultar el RITE anual de todos los alumnos del curso.

export const findAnnualRiteByCourse = async (courseId) => {
  const connection = await pool.getConnection();

  try {
    // Obtener el estado general del registro anual.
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

    const students = await Promise.all(
      rows.map(async (row) => {
        const average1 = await calculateStudentAverage(
          connection,
          courseId,
          1,
          row.inscripcion_id,
        );

        const average2 = await calculateStudentAverage(
          connection,
          courseId,
          2,
          row.inscripcion_id,
        );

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
          inscripcion_id: String(row.inscripcion_id),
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
      }),
    );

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

  // 3. Obtener las inscripciones que se deben procesar.
  const enrollmentQuery = enrollmentId
    ? `SELECT id
       FROM inscripcion
       WHERE curso_id = ? AND id = ?`
    : `SELECT id
       FROM inscripcion
       WHERE curso_id = ?`;

  const enrollmentParams = enrollmentId ? [courseId, enrollmentId] : [courseId];

  const [enrollments] = await connection.execute(
    enrollmentQuery,
    enrollmentParams,
  );

  const results = [];

  for (const enrollment of enrollments) {
    const currentEnrollmentId = enrollment.id;

    // 4. Obtener los dos RITE cuatrimestrales y sus intensificaciones.
    const [rites] = await connection.execute(
      `SELECT
         r.cuatrimestre,
         r.estado,
         ix.nota AS nota_intensificacion
       FROM rite r
       LEFT JOIN intensificacion ix
         ON ix.inscripcion_id = r.inscripcion_id
        AND ix.curso_id = r.curso_id
        AND ix.cuatrimestre = r.cuatrimestre
       WHERE r.inscripcion_id = ?
         AND r.curso_id = ?
         AND r.cuatrimestre IN (1, 2)`,
      [currentEnrollmentId, courseId],
    );

    const riteByQuarter = new Map(
      rites.map((rite) => [Number(rite.cuatrimestre), rite]),
    );

    const rite1 = riteByQuarter.get(1);
    const rite2 = riteByQuarter.get(2);

    // No calcular si falta el RITE de alguno de los cuatrimestres.
    if (!rite1 || !rite2) {
      continue;
    }

    // 5. Determinar el estado anual.
    const quarterStatuses = [rite1.estado, rite2.estado];

    let annualStatus;

    if (quarterStatuses.includes("TED")) {
      annualStatus = "TED";
    } else if (quarterStatuses.includes("TEP")) {
      annualStatus = "TEP";
    } else {
      annualStatus = "TEA";
    }

    // 6. Calcular los promedios cuatrimestrales originales.
    const average1 = await calculateStudentAverage(
      connection,
      courseId,
      1,
      currentEnrollmentId,
    );

    const average2 = await calculateStudentAverage(
      connection,
      courseId,
      2,
      currentEnrollmentId,
    );

    // Una intensificación aprobada reemplaza el promedio
    // únicamente para el cálculo de la nota final anual.
    const grade1 =
      rite1.nota_intensificacion !== null &&
      Number(rite1.nota_intensificacion) >= 7
        ? Number(rite1.nota_intensificacion)
        : average1;

    const grade2 =
      rite2.nota_intensificacion !== null &&
      Number(rite2.nota_intensificacion) >= 7
        ? Number(rite2.nota_intensificacion)
        : average2;

    const annualGrade =
      grade1 === null || grade2 === null
        ? null
        : Number(((grade1 + grade2) / 2).toFixed(2));

    // 7. Consultar el RITE anual existente.
    const [existingRites] = await connection.execute(
      `SELECT origen
       FROM rite_anual
       WHERE inscripcion_id = ?
         AND curso_id = ?
       FOR UPDATE`,
      [currentEnrollmentId, courseId],
    );

    if (existingRites.length === 0) {
      // Crear un registro automático si todavía no existe.
      await connection.execute(
        `INSERT INTO rite_anual (
           inscripcion_id,
           curso_id,
           estado,
           origen
         ) VALUES (?, ?, ?, 'automatico')`,
        [currentEnrollmentId, courseId, annualStatus],
      );
    } else if (existingRites[0].origen === "automatico") {
      // Actualizar únicamente los registros automáticos.
      await connection.execute(
        `UPDATE rite_anual
         SET estado = ?
         WHERE inscripcion_id = ?
           AND curso_id = ?
           AND origen = 'automatico'`,
        [annualStatus, currentEnrollmentId, courseId],
      );
    }

    results.push({
      inscripcion_id: String(currentEnrollmentId),
      rite: annualStatus,
      nota_final_anual: annualGrade,
    });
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
        WHERE inscripcion_id = ? AND curso_id = ?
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
