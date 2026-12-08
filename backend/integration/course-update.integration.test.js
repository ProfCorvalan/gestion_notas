import { after, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";

import app from "../src/app.js";
import { pool } from "../src/config/database.js";
import { generateAccessToken } from "../src/config/jwt.js";

let server;
let baseUrl;
let connection;

let userId;
let courseId;

const request = async (path, token, options = {}) => {
  return fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
};

const cleanup = async () => {
  if (!connection) return;

  if (courseId) {
    await connection.execute("DELETE FROM curso WHERE id = ?", [courseId]);
  }

  if (userId) {
    await connection.execute("DELETE FROM usuario WHERE id = ?", [userId]);
  }
};

test(
  "actualizar un curso funciona con datos nuevos, iguales y con ID inexistente",
  { timeout: 15000 },
  async () => {
    try {
      connection = await pool.getConnection();

      const [databaseRows] = await connection.execute(
        `SELECT
           DATABASE() AS database_name,
           CURRENT_USER() AS db_user`,
      );

      assert.equal(
        databaseRows[0].database_name,
        "gestion_notas_test",
        "El test debe ejecutarse exclusivamente en gestion_notas_test",
      );

      assert.equal(
        databaseRows[0].db_user,
        "gestion_notas_test@localhost",
        "El test debe usar el usuario MySQL exclusivo de testing",
      );

      const email = `course-update-${randomUUID()}@test.local`;

      const [userResult] = await connection.execute(
        `INSERT INTO usuario (email, password_hash)
         VALUES (?, ?)`,
        [email, "integration-test-password-hash"],
      );

      userId = String(userResult.insertId);

      const [userRows] = await connection.execute(
        `SELECT id, email, token_version
         FROM usuario
         WHERE id = ?`,
        [userId],
      );

      const user = userRows[0];

      const initialCourse = {
        escuela: "Escuela inicial",
        nombre_curso: "6to A",
        materia: "Matemática",
        anio_lectivo: 2026,
      };

      const [courseResult] = await connection.execute(
        `INSERT INTO curso (
           usuario_id,
           escuela,
           nombre_curso,
           materia,
           anio_lectivo
         )
         VALUES (?, ?, ?, ?, ?)`,
        [
          userId,
          initialCourse.escuela,
          initialCourse.nombre_curso,
          initialCourse.materia,
          initialCourse.anio_lectivo,
        ],
      );

      courseId = String(courseResult.insertId);

      const token = generateAccessToken({
        id: String(user.id),
        email: user.email,
        token_version: user.token_version,
      });

      server = createServer(app);

      await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", resolve);
      });

      const address = server.address();
      baseUrl = `http://127.0.0.1:${address.port}/api`;

      const updatedCourse = {
        escuela: "Escuela actualizada",
        nombre_curso: "6to B",
        materia: "Álgebra",
        anio_lectivo: 2027,
      };

      // 1. Actualizar con datos diferentes.
      const updateResponse = await request(`/cursos/${courseId}`, token, {
        method: "PUT",
        body: JSON.stringify(updatedCourse),
      });

      assert.equal(updateResponse.status, 200);

      const [updatedRows] = await connection.execute(
        `SELECT escuela, nombre_curso, materia, anio_lectivo
         FROM curso
         WHERE id = ?`,
        [courseId],
      );

      assert.equal(updatedRows.length, 1);
      assert.equal(updatedRows[0].escuela, updatedCourse.escuela);
      assert.equal(updatedRows[0].nombre_curso, updatedCourse.nombre_curso);
      assert.equal(updatedRows[0].materia, updatedCourse.materia);
      assert.equal(updatedRows[0].anio_lectivo, updatedCourse.anio_lectivo);

      // 2. Actualizar con los mismos datos no debe devolver 404.
      const sameDataResponse = await request(`/cursos/${courseId}`, token, {
        method: "PUT",
        body: JSON.stringify(updatedCourse),
      });

      assert.equal(
        sameDataResponse.status,
        200,
        "Actualizar un curso sin cambios debe responder 200",
      );

      // 3. Actualizar un curso inexistente debe devolver 404.
      const [missingRows] = await connection.execute(
        `SELECT COALESCE(MAX(id), 0) + 1 AS missing_id
         FROM curso`,
      );

      const missingCourseId = String(missingRows[0].missing_id);

      const missingResponse = await request(
        `/cursos/${missingCourseId}`,
        token,
        {
          method: "PUT",
          body: JSON.stringify(updatedCourse),
        },
      );

      assert.equal(missingResponse.status, 404);
    } finally {
      if (server?.listening) {
        await new Promise((resolve, reject) => {
          server.close((error) => {
            if (error) reject(error);
            else resolve();
          });
        });
      }

      try {
        await cleanup();
      } finally {
        connection?.release();
        connection = null;
      }
    }
  },
);

after(async () => {
  await pool.end();
});
