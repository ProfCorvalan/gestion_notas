import { pool } from "../config/database.js";
import { calculateStudentAverage } from "./grade-calculation.repository.js";

export const findNotesByEvaluation = async (courseId, evaluationId) => {
  const [rows] = await pool.execute(
    `SELECT
       i.id AS inscripcion_id,
       a.id AS alumno_id,
       a.apellido,
       a.nombre,
       COALESCE(n.estado, 'sin_nota') AS estado,
       n.valor,
       n.id AS nota_id
     FROM inscripcion i
     INNER JOIN alumno a
       ON a.id = i.alumno_id
      AND a.usuario_id = i.usuario_id
     LEFT JOIN nota n
       ON n.inscripcion_id = i.id
      AND n.evaluacion_id = ?
      AND n.curso_id = i.curso_id
     WHERE i.curso_id = ?
     ORDER BY a.apellido ASC, a.nombre ASC`,
    [evaluationId, courseId],
  );

  return rows.map((row) => ({
    ...row,
    inscripcion_id: row.inscripcion_id.toString(),
    alumno_id: row.alumno_id.toString(),
    nota_id: row.nota_id?.toString() ?? null,
  }));
};

export const findNotesByCourse = async (courseId) => {
  const [rows] = await pool.execute(
    `SELECT
       i.id AS inscripcion_id,
       a.id AS alumno_id,
       e.id AS evaluacion_id,
       COALESCE(n.estado, 'sin_nota') AS estado,
       n.valor,
       n.id AS nota_id
     FROM inscripcion i
     INNER JOIN alumno a
       ON a.id = i.alumno_id
      AND a.usuario_id = i.usuario_id
     INNER JOIN evaluacion e
       ON e.curso_id = i.curso_id
     LEFT JOIN nota n
       ON n.inscripcion_id = i.id
      AND n.evaluacion_id = e.id
      AND n.curso_id = i.curso_id
     WHERE i.curso_id = ?
     ORDER BY
       i.id ASC,
       e.cuatrimestre ASC,
       e.fecha ASC,
       e.orden ASC,
       e.id ASC`,
    [courseId],
  );

  return rows.map((row) => ({
    ...row,
    inscripcion_id: String(row.inscripcion_id),
    alumno_id: String(row.alumno_id),
    evaluacion_id: String(row.evaluacion_id),
    nota_id: row.nota_id?.toString() ?? null,
  }));
};

export const upsertNote = async (
  courseId,
  evaluationId,
  enrollmentId,
  noteData,
) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Obtener el cuatrimestre de la evaluación.
    const [evaluations] = await connection.execute(
      `SELECT cuatrimestre
       FROM evaluacion
       WHERE id = ? AND curso_id = ?
       LIMIT 1`,
      [evaluationId, courseId],
    );

    if (evaluations.length === 0) {
      const error = new Error("Evaluación no encontrada");
      error.statusCode = 404;
      throw error;
    }

    const { cuatrimestre } = evaluations[0];

    // 2. Bloquear el estado del cuatrimestre.
    const [states] = await connection.execute(
      `SELECT estado
       FROM cuatrimestre_estado
       WHERE curso_id = ? AND cuatrimestre = ?
       FOR UPDATE`,
      [courseId, cuatrimestre],
    );

    if (states.length === 0) {
      const error = new Error("Cuatrimestre no encontrado");
      error.statusCode = 404;
      throw error;
    }

    if (states[0].estado !== "abierto") {
      const error = new Error(
        "No se pueden modificar notas de un cuatrimestre cerrado",
      );
      error.statusCode = 409;
      throw error;
    }

    // 3. Bloquear y verificar que la evaluación siga existiendo.
    const [lockedEvaluations] = await connection.execute(
      `SELECT id
       FROM evaluacion
       WHERE id = ? AND curso_id = ?
       FOR UPDATE`,
      [evaluationId, courseId],
    );

    if (lockedEvaluations.length === 0) {
      const error = new Error("Evaluación no encontrada");
      error.statusCode = 404;
      throw error;
    }

    // 4. Verificar que la inscripción pertenezca al curso.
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

    // 5. Crear o actualizar la nota.
    const [result] = await connection.execute(
      `INSERT INTO nota (
         curso_id,
         inscripcion_id,
         evaluacion_id,
         estado,
         valor
       )
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         id = LAST_INSERT_ID(id),
         estado = VALUES(estado),
         valor = VALUES(valor)`,
      [
        courseId,
        enrollmentId,
        evaluationId,
        noteData.estado,
        noteData.valor ?? null,
      ],
    );

    // 6. Calcular el promedio actualizado antes de confirmar.
    const promedio = await calculateStudentAverage(
      connection,
      courseId,
      cuatrimestre,
      enrollmentId,
    );

    await connection.commit();

    return {
      id: result.insertId.toString(),
      affectedRows: result.affectedRows,
      inscripcion_id: String(enrollmentId),
      evaluacion_id: String(evaluationId),
      cuatrimestre: Number(cuatrimestre),
      estado: noteData.estado,
      valor: noteData.valor ?? null,
      promedio,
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
