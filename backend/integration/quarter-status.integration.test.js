import { after, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";

import { calculateStudentAverage } from "../src/repositories/grade-calculation.repository.js";
import { findAnnualRiteByCourse } from "../src/repositories/riteAnnual.repository.js";

import app from "../src/app.js";
import { pool } from "../src/config/database.js";
import { generateAccessToken } from "../src/config/jwt.js";

let server;
let baseUrl;
let connection;

const fixtures = {
  userIds: [],
  courseIds: [],
};

const insertId = (result) => String(result.insertId);

const createTeacherFixture = async (suffix, students = []) => {
  const email = `quarter-status-${suffix}-${randomUUID()}@test.local`;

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

  await connection.execute(
    `INSERT INTO cuatrimestre_estado (
       curso_id,
       cuatrimestre,
       estado
     )
     VALUES
       (?, 1, 'abierto'),
       (?, 2, 'abierto')`,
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

  const enrollments = [];

  for (const [index, studentData] of students.entries()) {
    const [studentResult] = await connection.execute(
      `INSERT INTO alumno (
         usuario_id,
         apellido,
         nombre
       )
       VALUES (?, ?, ?)`,
      [userId, `Apellido ${index}`, studentData.name],
    );

    const [enrollmentResult] = await connection.execute(
      `INSERT INTO inscripcion (
         usuario_id,
         alumno_id,
         curso_id
       )
       VALUES (?, ?, ?)`,
      [userId, insertId(studentResult), courseId],
    );

    enrollments.push({
      id: insertId(enrollmentResult),
      name: studentData.name,
    });
  }

  const token = generateAccessToken({
    id: String(user.id),
    email: user.email,
    token_version: user.token_version,
  });

  return { userId, courseId, enrollments, token };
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

const createEvaluationWithGrade = async (
  courseId,
  enrollmentId,
  value,
  quarter = 1,
) => {
  const [evaluationResult] = await connection.execute(
    `INSERT INTO evaluacion (
       curso_id,
       cuatrimestre,
       titulo,
       fecha,
       orden,
       tipo
     )
     VALUES (?, ?, 'Evaluación de integración', CURRENT_DATE, 1, 'original')`,
    [courseId, quarter],
  );

  await connection.execute(
    `INSERT INTO nota (
       curso_id,
       inscripcion_id,
       evaluacion_id,
       estado,
       valor
     )
     VALUES (?, ?, ?, 'calificada', ?)`,
    [courseId, enrollmentId, insertId(evaluationResult), value],
  );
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
    "cuatrimestre_estado",
    "rite_anual_curso",
  ];

  for (const table of tables) {
    await connection.execute(
      `DELETE FROM ${table}
       WHERE curso_id IN (${placeholders})`,
      courseIds,
    );
  }

  const userPlaceholders = fixtures.userIds.map(() => "?").join(", ");

  await connection.execute(
    `DELETE FROM alumno
     WHERE usuario_id IN (${userPlaceholders})`,
    fixtures.userIds,
  );

  await connection.execute(
    `DELETE FROM curso
     WHERE id IN (${placeholders})`,
    courseIds,
  );

  await connection.execute(
    `DELETE FROM usuario
     WHERE id IN (${userPlaceholders})`,
    fixtures.userIds,
  );
};

test(
  "el cierre y la reapertura del cuatrimestre calculan RITE y respetan el aislamiento",
  { timeout: 20000 },
  async () => {
    try {
      connection = await pool.getConnection();

      const [databaseRows] = await connection.execute(
        `SELECT DATABASE() AS database_name,
                CURRENT_USER() AS db_user`,
      );

      assert.equal(databaseRows[0].database_name, "gestion_notas_test");
      assert.equal(databaseRows[0].db_user, "gestion_notas_test@localhost");

      const teacherA = await createTeacherFixture("a", [
        { name: "Alumno TEA" },
        { name: "Alumno TEP" },
        { name: "Alumno sin nota" },
      ]);

      const teacherB = await createTeacherFixture("b");

      const [teaEnrollment, tepEnrollment, emptyEnrollment] =
        teacherA.enrollments;

      await createEvaluationWithGrade(teacherA.courseId, teaEnrollment.id, 8);

      await createEvaluationWithGrade(teacherA.courseId, tepEnrollment.id, 5);

      server = createServer(app);

      await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", resolve);
      });

      baseUrl = `http://127.0.0.1:${server.address().port}/api`;

      const closePath = `/cursos/${teacherA.courseId}/cuatrimestres/1/cerrar`;
      const reopenPath = `/cursos/${teacherA.courseId}/cuatrimestres/1/reabrir`;

      // 1. Un docente no puede cerrar el cuatrimestre de otro.
      const foreignClose = await request(
        `/cursos/${teacherB.courseId}/cuatrimestres/1/cerrar`,
        teacherA.token,
        { method: "PATCH", body: "{}" },
      );

      assert.equal(foreignClose.status, 404);

      // 2. Cerrar el cuatrimestre propio.
      const closeResponse = await request(closePath, teacherA.token, {
        method: "PATCH",
        body: "{}",
      });

      assert.equal(closeResponse.status, 200);

      const [quarterRows] = await connection.execute(
        `SELECT estado, cerrado_en
         FROM cuatrimestre_estado
         WHERE curso_id = ? AND cuatrimestre = 1`,
        [teacherA.courseId],
      );

      assert.equal(quarterRows[0].estado, "cerrado");
      assert.ok(quarterRows[0].cerrado_en);

      // 3. El cierre calcula el RITE automático según el promedio.
      const [riteRows] = await connection.execute(
        `SELECT inscripcion_id, estado, origen
         FROM rite
         WHERE curso_id = ? AND cuatrimestre = 1`,
        [teacherA.courseId],
      );

      const riteByEnrollment = new Map(
        riteRows.map((row) => [String(row.inscripcion_id), row]),
      );

      assert.equal(riteByEnrollment.get(teaEnrollment.id)?.estado, "TEA");
      assert.equal(
        riteByEnrollment.get(teaEnrollment.id)?.origen,
        "automatico",
      );

      assert.equal(riteByEnrollment.get(tepEnrollment.id)?.estado, "TEP");
      assert.equal(
        riteByEnrollment.get(tepEnrollment.id)?.origen,
        "automatico",
      );

      assert.equal(riteByEnrollment.has(emptyEnrollment.id), false);

      // 4. El RITE anual no debe generarse mientras el segundo
      // cuatrimestre permanezca abierto.
      const [secondQuarterRows] = await connection.execute(
        `SELECT estado
         FROM cuatrimestre_estado
         WHERE curso_id = ? AND cuatrimestre = 2`,
        [teacherA.courseId],
      );

      assert.equal(secondQuarterRows[0].estado, "abierto");

      const [annualRiteRows] = await connection.execute(
        `SELECT inscripcion_id
         FROM rite_anual
         WHERE curso_id = ?`,
        [teacherA.courseId],
      );

      assert.equal(
        annualRiteRows.length,
        0,
        "No debe generarse RITE anual antes de cerrar ambos cuatrimestres",
      );

      // 5. Un segundo cierre debe rechazarse sin duplicar auditoría.
      const duplicateClose = await request(closePath, teacherA.token, {
        method: "PATCH",
        body: "{}",
      });

      assert.equal(duplicateClose.status, 409);

      // 6. Modificar manualmente el RITE con el cuatrimestre cerrado.
      const manualRiteResponse = await request(
        `/cursos/${teacherA.courseId}/cuatrimestres/1/inscripciones/${teaEnrollment.id}/rite`,
        teacherA.token,
        {
          method: "PUT",
          body: JSON.stringify({ estado: "TED" }),
        },
      );

      assert.equal(manualRiteResponse.status, 200);

      // 7. Reabrir el cuatrimestre.
      const reopenResponse = await request(reopenPath, teacherA.token, {
        method: "PATCH",
        body: "{}",
      });

      assert.equal(reopenResponse.status, 200);

      const [reopenedRows] = await connection.execute(
        `SELECT estado, cerrado_en
         FROM cuatrimestre_estado
         WHERE curso_id = ? AND cuatrimestre = 1`,
        [teacherA.courseId],
      );

      assert.equal(reopenedRows[0].estado, "abierto");
      assert.equal(reopenedRows[0].cerrado_en, null);

      // 8. No se puede reabrir un cuatrimestre ya abierto.
      const duplicateReopen = await request(reopenPath, teacherA.token, {
        method: "PATCH",
        body: "{}",
      });

      assert.equal(duplicateReopen.status, 409);

      // 9. Cerrar nuevamente debe preservar el RITE manual.
      const secondClose = await request(closePath, teacherA.token, {
        method: "PATCH",
        body: "{}",
      });

      assert.equal(secondClose.status, 200);

      const [manualRows] = await connection.execute(
        `SELECT estado, origen
         FROM rite
         WHERE curso_id = ?
           AND cuatrimestre = 1
           AND inscripcion_id = ?`,
        [teacherA.courseId, teaEnrollment.id],
      );

      assert.equal(manualRows.length, 1);
      assert.equal(manualRows[0].estado, "TED");
      assert.equal(manualRows[0].origen, "manual");

      // 10. Verificar auditoría de los dos cierres y una reapertura.
      const [auditRows] = await connection.execute(
        `SELECT accion, COUNT(*) AS cantidad
         FROM auditoria_cuatrimestre
         WHERE curso_id = ? AND cuatrimestre = 1
         GROUP BY accion`,
        [teacherA.courseId],
      );

      const auditByAction = new Map(
        auditRows.map((row) => [row.accion, Number(row.cantidad)]),
      );

      assert.equal(auditByAction.get("cierre"), 2);
      assert.equal(auditByAction.get("reapertura"), 1);

      // 11. Preparar las notas del segundo cuatrimestre.
      await createEvaluationWithGrade(
        teacherA.courseId,
        teaEnrollment.id,
        9,
        2,
      );

      await createEvaluationWithGrade(
        teacherA.courseId,
        tepEnrollment.id,
        6,
        2,
      );

      // 12. Cerrar el segundo cuatrimestre.
      const secondQuarterClose = await request(
        `/cursos/${teacherA.courseId}/cuatrimestres/2/cerrar`,
        teacherA.token,
        {
          method: "PATCH",
          body: "{}",
        },
      );

      assert.equal(secondQuarterClose.status, 200);

      // 13. El cierre debe generar el RITE anual.
      const [generatedAnnualRows] = await connection.execute(
        `SELECT inscripcion_id, estado, origen
         FROM rite_anual
         WHERE curso_id = ?
         ORDER BY inscripcion_id`,
        [teacherA.courseId],
      );

      const annualByEnrollment = new Map(
        generatedAnnualRows.map((row) => [String(row.inscripcion_id), row]),
      );

      assert.equal(
        annualByEnrollment.get(teaEnrollment.id)?.estado,
        "TED",
        "Debe prevalecer el TED del primer cuatrimestre",
      );

      assert.equal(
        annualByEnrollment.get(tepEnrollment.id)?.estado,
        "TEP",
        "Debe prevalecer el TEP cuando ambos cuatrimestres son TEP",
      );

      assert.equal(
        annualByEnrollment.has(emptyEnrollment.id),
        false,
        "No debe generarse RITE anual si falta el RITE de un cuatrimestre",
      );

      for (const row of generatedAnnualRows) {
        assert.equal(row.origen, "automatico");
      }

      // 14. Verificar el cálculo anual antes de intensificar.
      const annualBefore = await findAnnualRiteByCourse(teacherA.courseId);

      assert.equal(annualBefore.estado_registro_anual, "abierto");

      const tepAnnualBefore = annualBefore.alumnos.find(
        (student) => student.inscripcion_id === tepEnrollment.id,
      );

      assert.equal(tepAnnualBefore.rite, "TEP");
      assert.equal(tepAnnualBefore.nota_final_anual, 5.5);

      // 15. Convertir el RITE anual automático en manual.
      const manualAnnualResponse = await request(
        `/cursos/${teacherA.courseId}/inscripciones/${tepEnrollment.id}/rite-anual`,
        teacherA.token,
        {
          method: "PUT",
          body: JSON.stringify({ estado: "TEP" }),
        },
      );

      assert.equal(manualAnnualResponse.status, 200);

      // 16. Cerrar el registro anual.
      const annualCloseResponse = await request(
        `/cursos/${teacherA.courseId}/rite-anual/cerrar`,
        teacherA.token,
        {
          method: "PATCH",
          body: "{}",
        },
      );

      assert.equal(annualCloseResponse.status, 200);

      // 17. Reabrir el segundo cuatrimestre.
      const secondQuarterReopen = await request(
        `/cursos/${teacherA.courseId}/cuatrimestres/2/reabrir`,
        teacherA.token,
        {
          method: "PATCH",
          body: "{}",
        },
      );

      assert.equal(secondQuarterReopen.status, 200);

      // 18. El registro anual debe reabrirse automáticamente.
      const [annualCourseRows] = await connection.execute(
        `SELECT estado, cerrado_en
         FROM rite_anual_curso
         WHERE curso_id = ?`,
        [teacherA.courseId],
      );

      assert.equal(annualCourseRows[0].estado, "abierto");
      assert.equal(annualCourseRows[0].cerrado_en, null);

      // 19. La reapertura debe conservar el RITE anual manual.
      const [preservedAnnualRows] = await connection.execute(
        `SELECT estado, origen
         FROM rite_anual
         WHERE curso_id = ?
           AND inscripcion_id = ?`,
        [teacherA.courseId, tepEnrollment.id],
      );

      assert.equal(preservedAnnualRows.length, 1);
      assert.equal(preservedAnnualRows[0].estado, "TEP");
      assert.equal(preservedAnnualRows[0].origen, "manual");

      // 20. La reapertura automática debe quedar auditada.
      const [annualAuditRows] = await connection.execute(
        `SELECT accion, COUNT(*) AS cantidad
         FROM auditoria_rite_anual_curso
         WHERE curso_id = ?
         GROUP BY accion`,
        [teacherA.courseId],
      );

      const annualAuditByAction = new Map(
        annualAuditRows.map((row) => [row.accion, Number(row.cantidad)]),
      );

      assert.equal(annualAuditByAction.get("cierre"), 1);
      assert.equal(annualAuditByAction.get("reapertura"), 1);

      // 21. Cerrar nuevamente el segundo cuatrimestre.
      const secondQuarterReclose = await request(
        `/cursos/${teacherA.courseId}/cuatrimestres/2/cerrar`,
        teacherA.token,
        {
          method: "PATCH",
          body: "{}",
        },
      );

      assert.equal(secondQuarterReclose.status, 200);

      const [annualAfterRecloseRows] = await connection.execute(
        `SELECT estado, origen
         FROM rite_anual
         WHERE curso_id = ?
           AND inscripcion_id = ?`,
        [teacherA.courseId, tepEnrollment.id],
      );

      assert.equal(annualAfterRecloseRows[0].estado, "TEP");
      assert.equal(annualAfterRecloseRows[0].origen, "manual");

      const originalAverageBefore = await calculateStudentAverage(
        connection,
        teacherA.courseId,
        2,
        tepEnrollment.id,
      );

      assert.equal(originalAverageBefore, 6);

      // 15. Registrar intensificación aprobada mediante HTTP.
      const intensificationResponse = await request(
        `/cursos/${teacherA.courseId}/cuatrimestres/2/inscripciones/${tepEnrollment.id}/intensificacion`,
        teacherA.token,
        {
          method: "PUT",
          body: JSON.stringify({ nota: 8 }),
        },
      );

      assert.equal(intensificationResponse.status, 200);

      // 16. La intensificación debe actualizar el RITE del cuatrimestre.
      const [intensifiedRiteRows] = await connection.execute(
        `SELECT estado, origen
         FROM rite
         WHERE curso_id = ?
           AND cuatrimestre = 2
           AND inscripcion_id = ?`,
        [teacherA.courseId, tepEnrollment.id],
      );

      assert.equal(intensifiedRiteRows.length, 1);
      assert.equal(intensifiedRiteRows[0].estado, "TEA");
      assert.equal(intensifiedRiteRows[0].origen, "automatico");

      // 17. El RITE anual automático debe conservar su estado TEP,
      // porque el primer cuatrimestre continúa en TEP.
      const annualAfter = await findAnnualRiteByCourse(teacherA.courseId);

      const tepAnnualAfter = annualAfter.alumnos.find(
        (student) => student.inscripcion_id === tepEnrollment.id,
      );

      assert.equal(tepAnnualAfter.rite, "TEP");
      assert.equal(tepAnnualAfter.origen, "manual");
      assert.equal(tepAnnualAfter.rite_cuatrimestre_2, "TEA");

      // 18. La nota final anual debe reemplazar el promedio 6 por la
      // intensificación 8: (5 + 8) / 2 = 6.5.
      assert.equal(tepAnnualAfter.nota_final_anual, 6.5);

      // 19. La intensificación no debe modificar el promedio original.
      const originalAverageAfter = await calculateStudentAverage(
        connection,
        teacherA.courseId,
        2,
        tepEnrollment.id,
      );

      assert.equal(originalAverageAfter, 6);
    } finally {
      if (server) {
        await new Promise((resolve) => server.close(resolve));
        server = null;
      }

      try {
        await cleanup();
      } finally {
        if (connection) {
          connection.release();
          connection = null;
        }
      }
    }
  },
);

after(async () => {
  await pool.end();
});
