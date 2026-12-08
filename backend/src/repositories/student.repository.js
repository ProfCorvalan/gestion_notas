import { pool } from "../config/database.js";

export const createStudent = async (userId, student) => {
  const [result] = await pool.execute(
    `INSERT INTO alumno (usuario_id, apellido, nombre)
     VALUES (?, ?, ?)`,
    [userId, student.apellido, student.nombre],
  );

  return {
    id: result.insertId.toString(),
    ...student,
  };
};

export const findStudentsByUser = async (userId) => {
  const [rows] = await pool.execute(
    `SELECT id, apellido, nombre, creado_en
     FROM alumno
     WHERE usuario_id = ?
     ORDER BY apellido ASC, nombre ASC, id ASC`,
    [userId],
  );

  return rows.map((student) => ({
    ...student,
    id: student.id.toString(),
  }));
};

export const findStudentById = async (studentId, userId) => {
  const [rows] = await pool.execute(
    `SELECT id, apellido, nombre, creado_en
     FROM alumno
     WHERE id = ? AND usuario_id = ?`,
    [studentId, userId],
  );

  if (rows.length === 0) return null;

  return {
    ...rows[0],
    id: rows[0].id.toString(),
  };
};

export const updateStudent = async (studentId, userId, student) => {
  const [result] = await pool.execute(
    `UPDATE alumno
     SET apellido = ?, nombre = ?
     WHERE id = ? AND usuario_id = ?`,
    [student.apellido, student.nombre, studentId, userId],
  );

  if (result.affectedRows > 0) {
    return true;
  }

  const [rows] = await pool.execute(
    `SELECT id
     FROM alumno
     WHERE id = ? AND usuario_id = ?
     LIMIT 1`,
    [studentId, userId],
  );

  return rows.length > 0;
};

export const deleteStudent = async (studentId, userId) => {
  const [result] = await pool.execute(
    `DELETE FROM alumno
     WHERE id = ? AND usuario_id = ?`,
    [studentId, userId],
  );

  return result.affectedRows > 0;
};

export const createStudentInCourse = async (userId, courseId, student) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Verificar y bloquear el curso.
    const [courses] = await connection.execute(
      `SELECT id
       FROM curso
       WHERE id = ? AND usuario_id = ?
       FOR UPDATE`,
      [courseId, userId],
    );

    if (courses.length === 0) {
      await connection.rollback();
      return null;
    }

    // Crear el alumno.
    const [studentResult] = await connection.execute(
      `INSERT INTO alumno (usuario_id, apellido, nombre)
       VALUES (?, ?, ?)`,
      [userId, student.apellido, student.nombre],
    );

    const studentId = studentResult.insertId;

    // Inscribirlo en el curso.
    await connection.execute(
      `INSERT INTO inscripcion (usuario_id, alumno_id, curso_id)
       VALUES (?, ?, ?)`,
      [userId, studentId, courseId],
    );

    await connection.commit();

    return {
      id: studentId.toString(),
      apellido: student.apellido,
      nombre: student.nombre,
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

export const findStudentEvaluations = async (studentId, userId) => {
  const [rows] = await pool.execute(
    `SELECT
       i.curso_id,
       e.id AS evaluacion_id,
       e.cuatrimestre,
       e.titulo,
       e.fecha,
       e.orden,
       e.tipo,
       e.evaluacion_base_id,
       n.estado AS nota_estado,
       n.valor AS nota_valor
     FROM inscripcion i
     INNER JOIN curso c
       ON c.id = i.curso_id
      AND c.usuario_id = i.usuario_id
     INNER JOIN evaluacion e
       ON e.curso_id = i.curso_id
     LEFT JOIN nota n
       ON n.evaluacion_id = e.id
      AND n.inscripcion_id = i.id
      AND n.curso_id = i.curso_id
     WHERE i.alumno_id = ?
       AND i.usuario_id = ?
     ORDER BY
       i.curso_id,
       e.cuatrimestre,
       e.fecha,
       e.orden,
       e.id`,
    [studentId, userId],
  );

  return rows.map((evaluation) => ({
    ...evaluation,
    curso_id: evaluation.curso_id.toString(),
    evaluacion_id: evaluation.evaluacion_id.toString(),
    evaluacion_base_id: evaluation.evaluacion_base_id?.toString() ?? null,
    nota_valor:
      evaluation.nota_valor === null ? null : Number(evaluation.nota_valor),
  }));
};

export const findStudentRite = async (studentId, userId) => {
  const [rows] = await pool.execute(
    `SELECT
       i.curso_id,
       q.cuatrimestre,
       ce.estado AS cuatrimestre_estado,
       ce.cerrado_en AS cuatrimestre_cerrado_en,
       r.estado AS rite_estado,
       r.origen AS rite_origen
     FROM inscripcion i
     INNER JOIN curso c
       ON c.id = i.curso_id
      AND c.usuario_id = i.usuario_id
     CROSS JOIN (
       SELECT 1 AS cuatrimestre
       UNION ALL
       SELECT 2 AS cuatrimestre
     ) q
     LEFT JOIN cuatrimestre_estado ce
       ON ce.curso_id = i.curso_id
      AND ce.cuatrimestre = q.cuatrimestre
     LEFT JOIN rite r
       ON r.inscripcion_id = i.id
      AND r.curso_id = i.curso_id
      AND r.cuatrimestre = q.cuatrimestre
     WHERE i.alumno_id = ?
       AND i.usuario_id = ?
     ORDER BY i.curso_id, q.cuatrimestre`,
    [studentId, userId],
  );

  return rows.map((item) => ({
    ...item,
    curso_id: item.curso_id.toString(),
    cuatrimestre: Number(item.cuatrimestre),
  }));
};

export const findStudentIntensifications = async (studentId, userId) => {
  const [rows] = await pool.execute(
    `SELECT
       i.curso_id,
       intens.cuatrimestre,
       intens.nota,
       intens.creado_en,
       intens.actualizado_en
     FROM inscripcion i
     INNER JOIN curso c
       ON c.id = i.curso_id
      AND c.usuario_id = i.usuario_id
     LEFT JOIN intensificacion intens
       ON intens.inscripcion_id = i.id
      AND intens.curso_id = i.curso_id
     WHERE i.alumno_id = ?
       AND i.usuario_id = ?
       AND intens.id IS NOT NULL
     ORDER BY i.curso_id, intens.cuatrimestre`,
    [studentId, userId],
  );

  return rows.map((item) => ({
    ...item,
    curso_id: item.curso_id.toString(),
    cuatrimestre: Number(item.cuatrimestre),
    nota: Number(item.nota),
  }));
};

export const findStudentAnnualRite = async (studentId, userId) => {
  const [rows] = await pool.execute(
    `SELECT
       i.curso_id,
       rac.estado AS registro_anual_estado,
       rac.cerrado_en AS registro_anual_cerrado_en,
       ra.estado AS rite_anual_estado,
       ra.origen AS rite_anual_origen,
       ra.actualizado_en AS rite_anual_actualizado_en
     FROM inscripcion i
     INNER JOIN curso c
       ON c.id = i.curso_id
      AND c.usuario_id = i.usuario_id
     LEFT JOIN rite_anual_curso rac
       ON rac.curso_id = i.curso_id
      AND rac.usuario_id = i.usuario_id
     LEFT JOIN rite_anual ra
       ON ra.inscripcion_id = i.id
      AND ra.curso_id = i.curso_id
     WHERE i.alumno_id = ?
       AND i.usuario_id = ?
     ORDER BY i.curso_id`,
    [studentId, userId],
  );

  return rows.map((item) => ({
    ...item,
    curso_id: item.curso_id.toString(),
  }));
};

export const findStudentCourses = async (studentId, userId) => {
  const [rows] = await pool.execute(
    `SELECT
       c.id AS curso_id,
       c.escuela,
       c.nombre_curso,
       c.materia,
       c.anio_lectivo
     FROM inscripcion i
     INNER JOIN curso c
       ON c.id = i.curso_id
      AND c.usuario_id = i.usuario_id
     WHERE i.alumno_id = ?
       AND i.usuario_id = ?
     ORDER BY
       c.anio_lectivo DESC,
       c.escuela,
       c.nombre_curso,
       c.materia`,
    [studentId, userId],
  );

  return rows.map((course) => ({
    ...course,
    curso_id: course.curso_id.toString(),
  }));
};
