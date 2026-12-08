import { pool } from "../config/database.js";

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
