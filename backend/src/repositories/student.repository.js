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

  return result.affectedRows > 0;
};

export const deleteStudent = async (studentId, userId) => {
  const [result] = await pool.execute(
    `DELETE FROM alumno
     WHERE id = ? AND usuario_id = ?`,
    [studentId, userId],
  );

  return result.affectedRows > 0;
};
