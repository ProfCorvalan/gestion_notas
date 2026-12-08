import { pool } from "../config/database.js";

export const createSession = async (
  connection,
  { id, refreshHash, csrfHash, userId },
) => {
  await connection.execute(
    `INSERT INTO sesion (
       id,
       refresh_hash,
       usuario_id,
       csrf_hash,
       expira_en
     ) VALUES (
       ?, ?, ?, ?,
       DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 7 DAY)
     )`,
    [id, refreshHash, userId, csrfHash],
  );
};

export const findSessionByRefreshHash = async (connection, refreshHash) => {
  const [rows] = await connection.execute(
    `SELECT
       s.id,
       s.usuario_id,
       s.csrf_hash,
       s.expira_en,
       u.email,
       u.email_verificado,
       u.token_version
     FROM sesion s
     INNER JOIN usuario u ON u.id = s.usuario_id
     WHERE s.refresh_hash = ?
       AND s.expira_en > CURRENT_TIMESTAMP
     LIMIT 1
     FOR UPDATE`,
    [refreshHash],
  );

  return rows[0] ?? null;
};

export const rotateSession = async (
  connection,
  { sessionId, refreshHash, csrfHash },
) => {
  const [result] = await connection.execute(
    `UPDATE sesion
     SET refresh_hash = ?,
         csrf_hash = ?,
         ultimo_uso = CURRENT_TIMESTAMP,
         expira_en = DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 7 DAY)
     WHERE id = ?`,
    [refreshHash, csrfHash, sessionId],
  );

  return result.affectedRows;
};

export const deleteSession = async (connection, sessionId) => {
  const [result] = await connection.execute(`DELETE FROM sesion WHERE id = ?`, [
    sessionId,
  ]);

  return result.affectedRows;
};

export const deleteSessionByRefreshHash = async (refreshHash) => {
  const [result] = await pool.execute(
    `DELETE FROM sesion WHERE refresh_hash = ?`,
    [refreshHash],
  );

  return result.affectedRows;
};

export const deleteSessionsByUserId = async (connection, userId) => {
  const [result] = await connection.execute(
    `DELETE FROM sesion WHERE usuario_id = ?`,
    [userId],
  );

  return result.affectedRows;
};
