import { pool } from "../config/database.js";

const normalizeEvaluation = (evaluation) => ({
  ...evaluation,
  id: evaluation.id.toString(),
  curso_id: evaluation.curso_id.toString(),
  evaluacion_base_id: evaluation.evaluacion_base_id?.toString() ?? null,
});

const throwNotFound = (message) => {
  const error = new Error(message);
  error.statusCode = 404;
  throw error;
};

const throwConflict = (message) => {
  const error = new Error(message);
  error.statusCode = 409;
  throw error;
};

const rollbackSafely = async (connection) => {
  try {
    await connection.rollback();
  } catch {
    // Preserva el error original de la transacción.
  }
};

const lockOpenQuarter = async (connection, courseId, quarter) => {
  const [states] = await connection.execute(
    `SELECT estado
     FROM cuatrimestre_estado
     WHERE curso_id = ? AND cuatrimestre = ?
     FOR UPDATE`,
    [courseId, quarter],
  );

  if (states.length === 0) {
    throwNotFound("Cuatrimestre no encontrado");
  }

  if (states[0].estado !== "abierto") {
    throwConflict(
      "No se pueden modificar evaluaciones en un cuatrimestre cerrado",
    );
  }
};

const findEvaluationForUpdate = async (connection, evaluationId, courseId) => {
  const [evaluations] = await connection.execute(
    `SELECT id, cuatrimestre
     FROM evaluacion
     WHERE id = ? AND curso_id = ?
     FOR UPDATE`,
    [evaluationId, courseId],
  );

  if (evaluations.length === 0) {
    throwNotFound("Evaluación no encontrada");
  }

  return evaluations[0];
};

const findQuarterBeforeLock = async (connection, evaluationId, courseId) => {
  const [evaluations] = await connection.execute(
    `SELECT cuatrimestre
     FROM evaluacion
     WHERE id = ? AND curso_id = ?
     LIMIT 1`,
    [evaluationId, courseId],
  );

  if (evaluations.length === 0) {
    throwNotFound("Evaluación no encontrada");
  }

  return evaluations[0].cuatrimestre;
};

export const createEvaluation = async (courseId, evaluationData) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    await lockOpenQuarter(connection, courseId, evaluationData.cuatrimestre);

    const [result] = await connection.execute(
      `INSERT INTO evaluacion (
         curso_id,
         cuatrimestre,
         titulo,
         fecha,
         orden,
         tipo,
         evaluacion_base_id
       )
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        courseId,
        evaluationData.cuatrimestre,
        evaluationData.titulo,
        evaluationData.fecha,
        evaluationData.orden,
        evaluationData.tipo,
        evaluationData.evaluacion_base_id ?? null,
      ],
    );

    await connection.commit();

    return result.insertId.toString();
  } catch (error) {
    await rollbackSafely(connection);
    throw error;
  } finally {
    connection.release();
  }
};

export const findEvaluationsByCourse = async (courseId) => {
  const [rows] = await pool.execute(
    `SELECT
       id,
       curso_id,
       cuatrimestre,
       titulo,
       fecha,
       orden,
       tipo,
       evaluacion_base_id,
       creado_en
     FROM evaluacion
     WHERE curso_id = ?
     ORDER BY cuatrimestre ASC, fecha ASC, orden ASC, id ASC`,
    [courseId],
  );

  return rows.map(normalizeEvaluation);
};

export const findEvaluationById = async (evaluationId, courseId) => {
  const [rows] = await pool.execute(
    `SELECT
       id,
       curso_id,
       cuatrimestre,
       titulo,
       fecha,
       orden,
       tipo,
       evaluacion_base_id,
       creado_en
     FROM evaluacion
     WHERE id = ? AND curso_id = ?
     LIMIT 1`,
    [evaluationId, courseId],
  );

  if (rows.length === 0) return null;

  return normalizeEvaluation(rows[0]);
};

export const updateEvaluation = async (
  evaluationId,
  courseId,
  evaluationData,
) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Lectura inicial sin bloqueo para conocer el cuatrimestre.
    const quarter = await findQuarterBeforeLock(
      connection,
      evaluationId,
      courseId,
    );

    // Orden de bloqueo: cuatrimestre primero.
    await lockOpenQuarter(connection, courseId, quarter);

    // Después se bloquea la evaluación.
    const evaluation = await findEvaluationForUpdate(
      connection,
      evaluationId,
      courseId,
    );

    if (evaluation.cuatrimestre !== quarter) {
      throwConflict(
        "El cuatrimestre de la evaluación cambió. Reintentá la operación",
      );
    }

    await connection.execute(
      `UPDATE evaluacion
       SET titulo = ?,
           fecha = ?,
           orden = ?
       WHERE id = ? AND curso_id = ?`,
      [
        evaluationData.titulo,
        evaluationData.fecha,
        evaluationData.orden,
        evaluationId,
        courseId,
      ],
    );

    const [rows] = await connection.execute(
      `SELECT
         id,
         curso_id,
         cuatrimestre,
         titulo,
         fecha,
         orden,
         tipo,
         evaluacion_base_id,
         creado_en
       FROM evaluacion
       WHERE id = ? AND curso_id = ?`,
      [evaluationId, courseId],
    );

    if (rows.length === 0) {
      throwNotFound("Evaluación no encontrada");
    }

    const updatedEvaluation = normalizeEvaluation(rows[0]);

    await connection.commit();

    return updatedEvaluation;
  } catch (error) {
    await rollbackSafely(connection);
    throw error;
  } finally {
    connection.release();
  }
};

export const deleteEvaluation = async (evaluationId, courseId) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Lectura inicial sin bloqueo para conocer el cuatrimestre.
    const quarter = await findQuarterBeforeLock(
      connection,
      evaluationId,
      courseId,
    );

    // Orden de bloqueo: cuatrimestre primero.
    await lockOpenQuarter(connection, courseId, quarter);

    // Después se bloquea la evaluación.
    const evaluation = await findEvaluationForUpdate(
      connection,
      evaluationId,
      courseId,
    );

    if (evaluation.cuatrimestre !== quarter) {
      throwConflict(
        "El cuatrimestre de la evaluación cambió. Reintentá la operación",
      );
    }

    await connection.execute(
      `DELETE FROM evaluacion
       WHERE id = ? AND curso_id = ?`,
      [evaluationId, courseId],
    );

    await connection.commit();

    return true;
  } catch (error) {
    await rollbackSafely(connection);
    throw error;
  } finally {
    connection.release();
  }
};
