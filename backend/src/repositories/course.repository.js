import { pool } from "../config/database.js";

export const createCourse = async (courseData) => {
  const { usuario_id, escuela, nombre_curso, materia, anio_lectivo } =
    courseData;

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.execute(
      `INSERT INTO curso (
        usuario_id,
        escuela,
        nombre_curso,
        materia,
        anio_lectivo
      ) VALUES (?, ?, ?, ?, ?)`,
      [usuario_id, escuela, nombre_curso, materia, anio_lectivo],
    );

    const courseId = result.insertId;

    await connection.execute(
      `INSERT INTO cuatrimestre_estado (
        curso_id,
        cuatrimestre,
        estado,
        cerrado_en
      ) VALUES
        (?, 1, 'abierto', NULL),
        (?, 2, 'abierto', NULL)`,
      [courseId, courseId],
    );

    await connection.execute(
      `INSERT INTO rite_anual_curso (
        curso_id,
        usuario_id,
        estado,
        cerrado_en
      ) VALUES (?, ?, 'abierto', NULL)`,
      [courseId, usuario_id],
    );

    await connection.commit();

    return String(courseId);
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

export const findCoursesByUser = async (usuario_id) => {
  const [rows] = await pool.execute(
    `SELECT
      id,
      escuela,
      nombre_curso,
      materia,
      anio_lectivo,
      creado_en
    FROM curso
    WHERE usuario_id = ?
    ORDER BY anio_lectivo DESC, escuela ASC, nombre_curso ASC`,
    [usuario_id],
  );

  return rows;
};

export const findCourseById = async (id, usuario_id) => {
  const [rows] = await pool.execute(
    `SELECT
      id,
      escuela,
      nombre_curso,
      materia,
      anio_lectivo,
      creado_en
    FROM curso
    WHERE id = ? AND usuario_id = ?
    LIMIT 1`,
    [id, usuario_id],
  );

  return rows[0] ?? null;
};

export const updateCourse = async (id, usuario_id, courseData) => {
  const { escuela, nombre_curso, materia, anio_lectivo } = courseData;

  const [result] = await pool.execute(
    `UPDATE curso
     SET escuela = ?,
         nombre_curso = ?,
         materia = ?,
         anio_lectivo = ?
     WHERE id = ? AND usuario_id = ?`,
    [escuela, nombre_curso, materia, anio_lectivo, id, usuario_id],
  );

  return result.affectedRows;
};

export const deleteCourse = async (id, usuario_id) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Bloquear los estados cuatrimestrales.
    await connection.execute(
      `SELECT cuatrimestre
       FROM cuatrimestre_estado
       WHERE curso_id = ?
       ORDER BY cuatrimestre
       FOR UPDATE`,
      [id],
    );

    // 2. Bloquear el estado anual.
    await connection.execute(
      `SELECT curso_id
       FROM rite_anual_curso
       WHERE curso_id = ?
       FOR UPDATE`,
      [id],
    );

    // 3. Bloquear y verificar que el curso pertenezca al docente.
    const [courses] = await connection.execute(
      `SELECT id
       FROM curso
       WHERE id = ? AND usuario_id = ?
       FOR UPDATE`,
      [id, usuario_id],
    );

    if (courses.length === 0) {
      await connection.rollback();
      return 0;
    }

    // Desde acá continúa el código de eliminación existente.

    // 1. Eliminar auditorías.
    await connection.execute(
      `DELETE FROM auditoria_actividad WHERE curso_id = ?`,
      [id],
    );

    await connection.execute(
      `DELETE FROM auditoria_cuatrimestre WHERE curso_id = ?`,
      [id],
    );

    await connection.execute(
      `DELETE FROM auditoria_rite_anual WHERE curso_id = ?`,
      [id],
    );

    await connection.execute(
      `DELETE FROM auditoria_rite_anual_curso WHERE curso_id = ?`,
      [id],
    );

    // 2. Eliminar registros académicos dependientes.
    await connection.execute(`DELETE FROM nota WHERE curso_id = ?`, [id]);

    await connection.execute(`DELETE FROM intensificacion WHERE curso_id = ?`, [
      id,
    ]);

    await connection.execute(`DELETE FROM rite WHERE curso_id = ?`, [id]);

    await connection.execute(`DELETE FROM rite_anual WHERE curso_id = ?`, [id]);

    // 3. Eliminar recuperatorios antes de sus evaluaciones originales.
    await connection.execute(
      `DELETE FROM evaluacion
       WHERE curso_id = ? AND tipo = 'recuperatorio'`,
      [id],
    );

    await connection.execute(`DELETE FROM evaluacion WHERE curso_id = ?`, [id]);

    // 4. Eliminar inscripciones.
    await connection.execute(`DELETE FROM inscripcion WHERE curso_id = ?`, [
      id,
    ]);

    // 5. Eliminar estados de los registros anuales y cuatrimestrales.
    await connection.execute(
      `DELETE FROM cuatrimestre_estado WHERE curso_id = ?`,
      [id],
    );

    await connection.execute(
      `DELETE FROM rite_anual_curso WHERE curso_id = ?`,
      [id],
    );

    // 6. Eliminar el curso.
    const [result] = await connection.execute(
      `DELETE FROM curso
       WHERE id = ? AND usuario_id = ?`,
      [id, usuario_id],
    );

    await connection.commit();

    return result.affectedRows;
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
