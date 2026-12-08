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
const fixtures = {
  userIds: [],
  courseIds: [],
  enrollmentIds: [],
};

const insertId = (result) => String(result.insertId);

const createTeacherFixture = async (suffix) => {
  const email = `rite-isolation-${suffix}-${randomUUID()}@test.local`;

  const [userResult] = await connection.execute(
    `INSERT INTO usuario (email, password_hash)
     VALUES (?, ?)`,
    [email, "integration-test-password-hash"],
  );

  const userId = insertId(userResult);
  fixtures.userIds.push(userId);

  const [userRows] = await connection.execute(
    `SELECT id, email, token_version
     FROM usuario
     WHERE id = ?`,
    [userId],
  );

  const user = userRows[0];

  const [courseResult] = await connection.execute(
    `INSERT INTO curso (
       usuario_id,
       escuela,
       nombre_curso,
       materia,
       anio_lectivo
     )
     VALUES (?, ?, ?, ?, ?)`,
    [userId, `Escuela ${suffix}`, "6to A", "Matemática", 2026],
  );

  const courseId = insertId(courseResult);
  fixtures.courseIds.push(courseId);

  const [studentResult] = await connection.execute(
    `INSERT INTO alumno (
       usuario_id,
       apellido,
       nombre
     )
     VALUES (?, ?, ?)`,
    [userId, `Apellido ${suffix}`, `Alumno ${suffix}`],
  );

  const studentId = insertId(studentResult);

  const [enrollmentResult] = await connection.execute(
    `INSERT INTO inscripcion (
       usuario_id,
       alumno_id,
       curso_id
     )
     VALUES (?, ?, ?)`,
    [userId, studentId, courseId],
  );

  const enrollmentId = insertId(enrollmentResult);
  fixtures.enrollmentIds.push(enrollmentId);

  await connection.execute(
    `INSERT INTO cuatrimestre_estado (
       curso_id,
       cuatrimestre,
       estado,
       cerrado_en
     )
     VALUES
       (?, 1, 'cerrado', CURRENT_TIMESTAMP),
       (?, 2, 'cerrado', CURRENT_TIMESTAMP)`,
    [courseId, courseId],
  );

  await connection.execute(
    `INSERT INTO rite_anual_curso (
       curso_id,
       usuario_id,
       estado
     )
     VALUES (?, ?, 'abierto')`,
    [courseId, userId],
  );

  await connection.execute(
    `INSERT INTO rite (
       inscripcion_id,
       curso_id,
       cuatrimestre,
       estado,
       origen
     )
     VALUES
       (?, ?, 1, 'TEP', 'automatico'),
       (?, ?, 2, 'TEP', 'automatico')`,
    [enrollmentId, courseId, enrollmentId, courseId],
  );

  await connection.execute(
    `INSERT INTO rite_anual (
       inscripcion_id,
       curso_id,
       estado,
       origen
     )
     VALUES (?, ?, 'TEP', 'automatico')`,
    [enrollmentId, courseId],
  );

  return {
    userId,
    user,
    courseId,
    enrollmentId,
    token: generateAccessToken({
      id: String(user.id),
      email: user.email,
      token_version: user.token_version,
    }),
  };
};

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
  if (!connection || fixtures.courseIds.length === 0) {
    return;
  }

  const placeholders = fixtures.courseIds.map(() => "?").join(", ");
  const courseIds = fixtures.courseIds;

  const tables = [
    "auditoria_rite_anual",
    "auditoria_rite_anual_curso",
    "auditoria_cuatrimestre",
    "rite_anual",
    "rite",
    "intensificacion",
    "nota",
    "evaluacion",
    "inscripcion",
    "alumno",
    "cuatrimestre_estado",
    "rite_anual_curso",
    "curso",
  ];

  for (const table of tables) {
    if (table === "alumno") {
      const userPlaceholders = fixtures.userIds.map(() => "?").join(", ");

      await connection.execute(
        `DELETE FROM alumno
         WHERE usuario_id IN (${userPlaceholders})`,
        fixtures.userIds,
      );

      continue;
    }

    if (table === "curso") {
      await connection.execute(
        `DELETE FROM curso
         WHERE id IN (${placeholders})`,
        courseIds,
      );

      continue;
    }

    await connection.execute(
      `DELETE FROM ${table}
       WHERE curso_id IN (${placeholders})`,
      courseIds,
    );
  }

  if (fixtures.userIds.length > 0) {
    const userPlaceholders = fixtures.userIds.map(() => "?").join(", ");

    await connection.execute(
      `DELETE FROM usuario
       WHERE id IN (${userPlaceholders})`,
      fixtures.userIds,
    );
  }
};

test(
  "RITE y RITE anual respetan el aislamiento entre docentes",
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

      const teacherA = await createTeacherFixture("a");
      const teacherB = await createTeacherFixture("b");

      server = createServer(app);

      await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", resolve);
      });

      const address = server.address();
      baseUrl = `http://127.0.0.1:${address.port}/api`;

      // 10. Una intensificación aprobada no debe sobrescribir un RITE manual.
      await connection.execute(
        `UPDATE rite
         SET origen = 'manual'
         WHERE inscripcion_id = ?
           AND curso_id = ?
           AND cuatrimestre = 2`,
        [teacherA.enrollmentId, teacherA.courseId],
      );

      const intensificationResponse = await request(
        `/cursos/${teacherA.courseId}/cuatrimestres/2/inscripciones/${teacherA.enrollmentId}/intensificacion`,
        teacherA.token,
        {
          method: "PUT",
          body: JSON.stringify({ nota: 7 }),
        },
      );

      assert.equal(intensificationResponse.status, 200);

      const [manualRiteRows] = await connection.execute(
        `SELECT estado, origen
         FROM rite
         WHERE inscripcion_id = ?
           AND curso_id = ?
           AND cuatrimestre = 2`,
        [teacherA.enrollmentId, teacherA.courseId],
      );

      assert.equal(manualRiteRows.length, 1);
      assert.equal(manualRiteRows[0].estado, "TEP");
      assert.equal(manualRiteRows[0].origen, "manual");

      // 1. Un docente puede consultar su propio RITE.
      const ownRiteResponse = await request(
        `/cursos/${teacherA.courseId}/cuatrimestres/1/rite`,
        teacherA.token,
      );

      assert.equal(ownRiteResponse.status, 200);

      // 2. Un docente no puede consultar el RITE de otro curso.
      const foreignRiteResponse = await request(
        `/cursos/${teacherB.courseId}/cuatrimestres/1/rite`,
        teacherA.token,
      );

      assert.equal(foreignRiteResponse.status, 404);

      // 3. No puede modificar una inscripción ajena usando su curso.
      const foreignEnrollmentRiteResponse = await request(
        `/cursos/${teacherA.courseId}/cuatrimestres/1/inscripciones/${teacherB.enrollmentId}/rite`,
        teacherA.token,
        {
          method: "PUT",
          body: JSON.stringify({ estado: "TEA" }),
        },
      );

      assert.equal(foreignEnrollmentRiteResponse.status, 404);

      // 4. Tampoco puede modificar el RITE de un curso ajeno.
      const foreignCourseRiteResponse = await request(
        `/cursos/${teacherB.courseId}/cuatrimestres/1/inscripciones/${teacherB.enrollmentId}/rite`,
        teacherA.token,
        {
          method: "PUT",
          body: JSON.stringify({ estado: "TEA" }),
        },
      );

      assert.equal(foreignCourseRiteResponse.status, 404);

      // 5. Un docente puede consultar su propio RITE anual.
      const ownAnnualResponse = await request(
        `/cursos/${teacherA.courseId}/rite-anual`,
        teacherA.token,
      );

      assert.equal(ownAnnualResponse.status, 200);

      // 6. Convertir un RITE anual automático en manual,
      // aunque se conserve el mismo estado.
      const setSameAnnualRiteResponse = await request(
        `/cursos/${teacherA.courseId}/inscripciones/${teacherA.enrollmentId}/rite-anual`,
        teacherA.token,
        {
          method: "PUT",
          body: JSON.stringify({ estado: "TEP" }),
        },
      );

      assert.equal(setSameAnnualRiteResponse.status, 200);

      const [updatedAnnualRows] = await connection.execute(
        `SELECT estado, origen
         FROM rite_anual
         WHERE inscripcion_id = ?
           AND curso_id = ?`,
        [teacherA.enrollmentId, teacherA.courseId],
      );

      assert.equal(updatedAnnualRows.length, 1);
      assert.equal(updatedAnnualRows[0].estado, "TEP");
      assert.equal(updatedAnnualRows[0].origen, "manual");

      // 6. No puede consultar el RITE anual de otro docente.
      const foreignAnnualResponse = await request(
        `/cursos/${teacherB.courseId}/rite-anual`,
        teacherA.token,
      );

      assert.equal(foreignAnnualResponse.status, 404);

      // 7. No puede modificar una inscripción ajena usando su curso.
      const foreignEnrollmentAnnualResponse = await request(
        `/cursos/${teacherA.courseId}/inscripciones/${teacherB.enrollmentId}/rite-anual`,
        teacherA.token,
        {
          method: "PUT",
          body: JSON.stringify({ estado: "TEA" }),
        },
      );

      assert.equal(foreignEnrollmentAnnualResponse.status, 404);

      // 8. No puede modificar el RITE anual de un curso ajeno.
      const foreignCourseAnnualResponse = await request(
        `/cursos/${teacherB.courseId}/inscripciones/${teacherB.enrollmentId}/rite-anual`,
        teacherA.token,
        {
          method: "PUT",
          body: JSON.stringify({ estado: "TEA" }),
        },
      );

      assert.equal(foreignCourseAnnualResponse.status, 404);

      // 9. Verificar que las peticiones rechazadas no modificaron datos.
      const [riteRows] = await connection.execute(
        `SELECT inscripcion_id, curso_id, cuatrimestre, estado, origen
         FROM rite
         WHERE curso_id IN (?, ?)
         ORDER BY curso_id, cuatrimestre`,
        [teacherA.courseId, teacherB.courseId],
      );

      assert.equal(riteRows.length, 4);

      for (const row of riteRows) {
        assert.equal(row.estado, "TEP");

        const expectedOrigin =
          row.curso_id === teacherA.courseId && row.cuatrimestre === 2
            ? "manual"
            : "automatico";

        assert.equal(row.origen, expectedOrigin);
      }

      const [annualRows] = await connection.execute(
        `SELECT inscripcion_id, curso_id, estado, origen
         FROM rite_anual
         WHERE curso_id IN (?, ?)
         ORDER BY curso_id`,
        [teacherA.courseId, teacherB.courseId],
      );

      assert.equal(annualRows.length, 2);

      for (const row of annualRows) {
        assert.equal(row.estado, "TEP");

        const expectedOrigin =
          row.curso_id === teacherA.courseId ? "manual" : "automatico";

        assert.equal(row.origen, expectedOrigin);
      }

      const [auditRows] = await connection.execute(
        `SELECT COUNT(*) AS total
         FROM auditoria_rite_anual
         WHERE curso_id IN (?, ?)`,
        [teacherA.courseId, teacherB.courseId],
      );

      assert.equal(
        Number(auditRows[0].total),
        1,
        "Convertir un RITE automático en manual debe generar una auditoría",
      );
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
