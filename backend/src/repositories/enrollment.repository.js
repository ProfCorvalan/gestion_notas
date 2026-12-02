import { pool } from "../config/database.js";

export const createEnrollment = async (userId, studentId, courseId) => {
  const [result] = await pool.execute(
    `INSERT INTO inscripcion (usuario_id, alumno_id, curso_id)
     VALUES (?, ?, ?)`,
    [userId, studentId, courseId],
  );

  return result.insertId.toString();
};

export const findCoursesByStudent = async (studentId, userId) => {
  const [rows] = await pool.execute(
    `SELECT
       c.id,
       c.escuela,
       c.nombre_curso,
       c.materia,
       c.anio_lectivo,
       i.creado_en AS fecha_inscripcion
     FROM inscripcion i
     INNER JOIN curso c
       ON c.id = i.curso_id
      AND c.usuario_id = i.usuario_id
     WHERE i.alumno_id = ?
       AND i.usuario_id = ?
     ORDER BY c.anio_lectivo DESC, c.nombre_curso ASC`,
    [studentId, userId],
  );

  return rows.map((course) => ({
    ...course,
    id: course.id.toString(),
  }));
};

export const findStudentsByCourse = async (courseId, userId) => {
  const [rows] = await pool.execute(
    `SELECT
       i.id AS inscripcion_id,
       a.id AS id,
       a.apellido,
       a.nombre,
       i.creado_en AS fecha_inscripcion
     FROM inscripcion i
     INNER JOIN alumno a
       ON a.id = i.alumno_id
      AND a.usuario_id = i.usuario_id
     WHERE i.curso_id = ?
       AND i.usuario_id = ?
     ORDER BY a.apellido ASC, a.nombre ASC`,
    [courseId, userId],
  );

  return rows.map((student) => ({
    ...student,
    id: student.id.toString(),
    inscripcion_id: student.inscripcion_id.toString(),
  }));
};

export const findEnrollment = async (userId, studentId, courseId) => {
  const [rows] = await pool.execute(
    `SELECT id
     FROM inscripcion
     WHERE usuario_id = ?
       AND alumno_id = ?
       AND curso_id = ?
     LIMIT 1`,
    [userId, studentId, courseId],
  );

  return rows[0] ?? null;
};

export const deleteEnrollment = async (userId, studentId, courseId) => {
  const [result] = await pool.execute(
    `DELETE FROM inscripcion
     WHERE usuario_id = ?
       AND alumno_id = ?
       AND curso_id = ?`,
    [userId, studentId, courseId],
  );

  return result.affectedRows > 0;
};
