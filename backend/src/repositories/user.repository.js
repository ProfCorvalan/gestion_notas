import { pool } from "../config/database.js";

export const findUserByEmail = async (email) => {
  const [rows] = await pool.execute(
    `SELECT id, email, password_hash, email_verificado, token_version, creado_en
     FROM usuario
     WHERE email = ?
     LIMIT 1`,
    [email],
  );

  return rows[0] ?? null;
};

export const createUser = async (connection, email, passwordHash) => {
  const [result] = await connection.execute(
    `INSERT INTO usuario (email, password_hash)
     VALUES (?, ?)`,
    [email, passwordHash],
  );

  const [rows] = await connection.execute(
    `SELECT id, email, email_verificado, token_version
     FROM usuario
     WHERE id = ?`,
    [result.insertId],
  );

  const user = rows[0];

  return {
    id: user.id.toString(),
    email: user.email,
    emailVerificado: Boolean(user.email_verificado),
    token_version: user.token_version,
  };
};

export const findUserById = async (id) => {
  const [rows] = await pool.execute(
    `SELECT id, email, token_version
     FROM usuario
     WHERE id = ?
     LIMIT 1`,
    [id],
  );

  return rows[0] ?? null;
};

export const findUserByIdForUpdate = async (connection, id) => {
  const [rows] = await connection.execute(
    `SELECT id, email, password_hash
     FROM usuario
     WHERE id = ?
     FOR UPDATE`,
    [id],
  );

  return rows[0] ?? null;
};

export const lockUserForPasswordReset = async (connection, userId) => {
  const [rows] = await connection.execute(
    `SELECT id
     FROM usuario
     WHERE id = ?
     FOR UPDATE`,
    [userId],
  );

  return rows[0] ?? null;
};

export const deleteUserAccount = async (connection, userId) => {
  // 1. Eliminar auditorías.
  await connection.execute(
    `DELETE FROM auditoria_actividad WHERE usuario_id = ?`,
    [userId],
  );

  await connection.execute(
    `DELETE FROM auditoria_cuatrimestre WHERE usuario_id = ?`,
    [userId],
  );

  await connection.execute(
    `DELETE FROM auditoria_rite_anual WHERE usuario_id = ?`,
    [userId],
  );

  await connection.execute(
    `DELETE FROM auditoria_rite_anual_curso WHERE usuario_id = ?`,
    [userId],
  );

  // 2. Eliminar notas e intensificaciones.
  await connection.execute(
    `DELETE n FROM nota n
     INNER JOIN curso c ON c.id = n.curso_id
     WHERE c.usuario_id = ?`,
    [userId],
  );

  await connection.execute(
    `DELETE i FROM intensificacion i
     INNER JOIN curso c ON c.id = i.curso_id
     WHERE c.usuario_id = ?`,
    [userId],
  );

  // 3. Eliminar RITE.
  await connection.execute(
    `DELETE r FROM rite r
     INNER JOIN curso c ON c.id = r.curso_id
     WHERE c.usuario_id = ?`,
    [userId],
  );

  await connection.execute(
    `DELETE r FROM rite_anual r
     INNER JOIN curso c ON c.id = r.curso_id
     WHERE c.usuario_id = ?`,
    [userId],
  );

  // 4. Eliminar recuperatorios antes de las evaluaciones originales.
  await connection.execute(
    `DELETE e FROM evaluacion e
     INNER JOIN curso c ON c.id = e.curso_id
     WHERE c.usuario_id = ?
       AND e.tipo = 'recuperatorio'`,
    [userId],
  );

  await connection.execute(
    `DELETE e FROM evaluacion e
     INNER JOIN curso c ON c.id = e.curso_id
     WHERE c.usuario_id = ?`,
    [userId],
  );

  // 5. Eliminar inscripciones.
  await connection.execute(`DELETE FROM inscripcion WHERE usuario_id = ?`, [
    userId,
  ]);

  // 6. Eliminar estados.
  await connection.execute(
    `DELETE ce FROM cuatrimestre_estado ce
     INNER JOIN curso c ON c.id = ce.curso_id
     WHERE c.usuario_id = ?`,
    [userId],
  );

  await connection.execute(
    `DELETE rac FROM rite_anual_curso rac
     INNER JOIN curso c ON c.id = rac.curso_id
     WHERE c.usuario_id = ?`,
    [userId],
  );

  // 7. Eliminar cursos y alumnos.
  await connection.execute(`DELETE FROM curso WHERE usuario_id = ?`, [userId]);

  await connection.execute(`DELETE FROM alumno WHERE usuario_id = ?`, [userId]);

  // 8. Eliminar usuario.
  const [result] = await connection.execute(
    `DELETE FROM usuario WHERE id = ?`,
    [userId],
  );

  return result.affectedRows;
};

export const invalidatePasswordResetTokens = async (connection, userId) => {
  await connection.execute(
    `UPDATE token_email
     SET usado_en = CURRENT_TIMESTAMP
     WHERE usuario_id = ?
       AND tipo = 'reset_password'
       AND usado_en IS NULL`,
    [userId],
  );
};

export const createPasswordResetToken = async (
  connection,
  userId,
  tokenHash,
) => {
  await connection.execute(
    `INSERT INTO token_email (
       usuario_id,
       token_hash,
       tipo,
       expira_en
     ) VALUES (?, ?, 'reset_password', DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 1 HOUR))`,
    [userId, tokenHash],
  );
};

export const findPasswordResetTokenForUpdate = async (
  connection,
  tokenHash,
) => {
  const [rows] = await connection.execute(
    `SELECT id, usuario_id
     FROM token_email
     WHERE token_hash = ?
       AND tipo = 'reset_password'
       AND usado_en IS NULL
       AND expira_en > CURRENT_TIMESTAMP
     LIMIT 1
     FOR UPDATE`,
    [tokenHash],
  );

  return rows[0] ?? null;
};

export const consumePasswordResetToken = async (connection, tokenId) => {
  const [result] = await connection.execute(
    `UPDATE token_email
     SET usado_en = CURRENT_TIMESTAMP
     WHERE id = ?
       AND usado_en IS NULL`,
    [tokenId],
  );

  return result.affectedRows;
};

export const updateUserPassword = async (connection, userId, passwordHash) => {
  const [result] = await connection.execute(
    `UPDATE usuario
     SET password_hash = ?,
         token_version = token_version + 1
     WHERE id = ?`,
    [passwordHash, userId],
  );

  return result.affectedRows;
};
