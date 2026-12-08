import test, { after } from "node:test";
import assert from "node:assert/strict";

import { pool } from "../src/config/database.js";
import { calculateStudentAverage } from "../src/repositories/grade-calculation.repository.js";

test("calcula promedios correctamente mediante la consulta SQL real", async () => {
  const connection = await pool.getConnection();
  let transactionStarted = false;

  try {
    // Protección: nunca ejecutar fixtures fuera de la base de testing.
    const [[databaseInfo]] = await connection.execute(
      "SELECT DATABASE() AS database_name, CURRENT_USER() AS db_user",
    );

    assert.equal(
      databaseInfo.database_name,
      "gestion_notas_test",
      "La conexión no apunta a gestion_notas_test",
    );

    assert.equal(
      databaseInfo.db_user,
      "gestion_notas_test@localhost",
      "La conexión utiliza un usuario MySQL no autorizado",
    );

    await connection.beginTransaction();
    transactionStarted = true;

    // Docente.
    const [userResult] = await connection.execute(
      `INSERT INTO usuario (email, password_hash)
       VALUES (?, ?)`,
      ["integration-test@example.invalid", "test-hash"],
    );

    const userId = userResult.insertId;

    // Curso.
    const [courseResult] = await connection.execute(
      `INSERT INTO curso (
         usuario_id, escuela, nombre_curso, materia, anio_lectivo
       )
       VALUES (?, ?, ?, ?, ?)`,
      [userId, "Escuela Test", "6to A", "Matemática", 2099],
    );

    const courseId = courseResult.insertId;

    // Cuatrimestre.
    await connection.execute(
      `INSERT INTO cuatrimestre_estado (
         curso_id, cuatrimestre, modalidad_cuatrimestral
       )
       VALUES (?, 1, ?)`,
      [courseId, "nota_adicional"],
    );

    // Primer alumno.
    const [studentResult] = await connection.execute(
      `INSERT INTO alumno (usuario_id, apellido, nombre)
       VALUES (?, ?, ?)`,
      [userId, "Alumno", "Prueba"],
    );

    const [enrollmentResult] = await connection.execute(
      `INSERT INTO inscripcion (usuario_id, alumno_id, curso_id)
       VALUES (?, ?, ?)`,
      [userId, studentResult.insertId, courseId],
    );

    const enrollmentId = enrollmentResult.insertId;

    // Segundo alumno: sin notas.
    const [studentWithoutGrades] = await connection.execute(
      `INSERT INTO alumno (usuario_id, apellido, nombre)
       VALUES (?, ?, ?)`,
      [userId, "Sin", "Notas"],
    );

    const [enrollmentWithoutGrades] = await connection.execute(
      `INSERT INTO inscripcion (usuario_id, alumno_id, curso_id)
       VALUES (?, ?, ?)`,
      [userId, studentWithoutGrades.insertId, courseId],
    );

    const emptyAverage = await calculateStudentAverage(
      connection,
      courseId,
      1,
      enrollmentWithoutGrades.insertId,
    );

    assert.equal(
      emptyAverage,
      null,
      "Un alumno sin notas debe tener promedio null",
    );

    // Dos evaluaciones originales.
    const evaluationIds = [];

    for (const [index, title] of ["Prueba 1", "Prueba 2"].entries()) {
      const [result] = await connection.execute(
        `INSERT INTO evaluacion (
           curso_id, cuatrimestre, titulo, fecha, orden, tipo
         )
         VALUES (?, 1, ?, '2099-03-01', ?, 'original')`,
        [courseId, title, index + 1],
      );

      evaluationIds.push(result.insertId);
    }

    // Recuperatorios asociados.
    const recoveryIds = [];

    for (const [index, baseId] of evaluationIds.entries()) {
      const [result] = await connection.execute(
        `INSERT INTO evaluacion (
           curso_id, cuatrimestre, titulo, fecha, orden,
           tipo, evaluacion_base_id
         )
         VALUES (?, 1, ?, '2099-03-10', ?, 'recuperatorio', ?)`,
        [courseId, `Recuperatorio ${index + 1}`, index + 1, baseId],
      );

      recoveryIds.push(result.insertId);
    }

    // Notas originales: 4 y 6.
    for (const [index, evaluationId] of evaluationIds.entries()) {
      await connection.execute(
        `INSERT INTO nota (
           curso_id, inscripcion_id, evaluacion_id, estado, valor
         )
         VALUES (?, ?, ?, 'calificada', ?)`,
        [courseId, enrollmentId, evaluationId, index === 0 ? 4 : 6],
      );
    }

    // Primer recuperatorio aprobado con 8.
    await connection.execute(
      `INSERT INTO nota (
         curso_id, inscripcion_id, evaluacion_id, estado, valor
       )
       VALUES (?, ?, ?, 'calificada', 8)`,
      [courseId, enrollmentId, recoveryIds[0]],
    );

    // Segundo recuperatorio sin nota.
    await connection.execute(
      `INSERT INTO nota (
         curso_id, inscripcion_id, evaluacion_id, estado, valor
       )
       VALUES (?, ?, ?, 'sin_nota', NULL)`,
      [courseId, enrollmentId, recoveryIds[1]],
    );

    // Promedio: (8 + 6) / 2 = 7.
    let average = await calculateStudentAverage(
      connection,
      courseId,
      1,
      enrollmentId,
    );

    assert.equal(average, 7);

    // Recuperatorio ausente: conserva la nota original.
    await connection.execute(
      `UPDATE nota
       SET estado = 'ausente', valor = NULL
       WHERE inscripcion_id = ? AND evaluacion_id = ?`,
      [enrollmentId, recoveryIds[1]],
    );

    average = await calculateStudentAverage(
      connection,
      courseId,
      1,
      enrollmentId,
    );

    assert.equal(average, 7);

    // Integradora con nota 10.
    const [integrativeResult] = await connection.execute(
      `INSERT INTO evaluacion (
         curso_id, cuatrimestre, titulo, fecha, orden, tipo
       )
       VALUES (?, 1, 'Integradora', '2099-06-01', 3, 'integradora')`,
      [courseId],
    );

    await connection.execute(
      `INSERT INTO nota (
         curso_id, inscripcion_id, evaluacion_id, estado, valor
       )
       VALUES (?, ?, ?, 'calificada', 10)`,
      [courseId, enrollmentId, integrativeResult.insertId],
    );

    // nota_adicional: (8 + 6 + 10) / 3 = 8.
    average = await calculateStudentAverage(
      connection,
      courseId,
      1,
      enrollmentId,
    );

    assert.equal(average, 8);

    // Integradora sin calificar: no modifica el promedio.
    await connection.execute(
      `UPDATE nota
       SET estado = 'sin_nota', valor = NULL
       WHERE inscripcion_id = ? AND evaluacion_id = ?`,
      [enrollmentId, integrativeResult.insertId],
    );

    average = await calculateStudentAverage(
      connection,
      courseId,
      1,
      enrollmentId,
    );

    assert.equal(average, 7);

    // Cambiar a ponderación 50/50.
    await connection.execute(
      `UPDATE cuatrimestre_estado
       SET modalidad_cuatrimestral = 'ponderacion_50'
       WHERE curso_id = ? AND cuatrimestre = 1`,
      [courseId],
    );

    // Sin integradora calificada: conserva el promedio ordinario.
    average = await calculateStudentAverage(
      connection,
      courseId,
      1,
      enrollmentId,
    );

    assert.equal(average, 7);

    // Integradora calificada nuevamente con 10.
    await connection.execute(
      `UPDATE nota
       SET estado = 'calificada', valor = 10
       WHERE inscripcion_id = ? AND evaluacion_id = ?`,
      [enrollmentId, integrativeResult.insertId],
    );

    // ponderacion_50: (7 * 0.5) + (10 * 0.5) = 8.5.
    average = await calculateStudentAverage(
      connection,
      courseId,
      1,
      enrollmentId,
    );

    assert.equal(average, 8.5);

    // Segundo docente, con su propio curso y alumno.
    const [secondUserResult] = await connection.execute(
      `INSERT INTO usuario (email, password_hash)
       VALUES (?, ?)`,
      ["integration-test-2@example.invalid", "test-hash"],
    );

    const secondUserId = secondUserResult.insertId;

    const [secondCourseResult] = await connection.execute(
      `INSERT INTO curso (
         usuario_id, escuela, nombre_curso, materia, anio_lectivo
       )
       VALUES (?, ?, ?, ?, ?)`,
      [secondUserId, "Escuela Test", "6to A", "Matemática", 2099],
    );

    const secondCourseId = secondCourseResult.insertId;

    await connection.execute(
      `INSERT INTO cuatrimestre_estado (
         curso_id, cuatrimestre, modalidad_cuatrimestral
       )
       VALUES (?, 1, ?)`,
      [secondCourseId, "nota_adicional"],
    );

    const [secondStudentResult] = await connection.execute(
      `INSERT INTO alumno (usuario_id, apellido, nombre)
       VALUES (?, ?, ?)`,
      [secondUserId, "Segundo", "Docente"],
    );

    const [secondEnrollmentResult] = await connection.execute(
      `INSERT INTO inscripcion (usuario_id, alumno_id, curso_id)
       VALUES (?, ?, ?)`,
      [secondUserId, secondStudentResult.insertId, secondCourseId],
    );

    // Una inscripción de otro curso no debe producir un promedio.
    const foreignAverage = await calculateStudentAverage(
      connection,
      courseId,
      1,
      secondEnrollmentResult.insertId,
    );

    assert.equal(
      foreignAverage,
      null,
      "No debe calcular promedios usando una inscripción de otro curso",
    );

    // La inscripción correcta del segundo docente sí debe funcionar.
    const secondAverage = await calculateStudentAverage(
      connection,
      secondCourseId,
      1,
      secondEnrollmentResult.insertId,
    );

    assert.equal(
      secondAverage,
      null,
      "El alumno del segundo docente no tiene notas",
    );
  } catch (error) {
    console.error("ERROR REAL DEL TEST:", error);
    throw error;
  } finally {
    if (transactionStarted) {
      await connection.rollback();
    }

    connection.release();
  }
});

after(async () => {
  await pool.end();
});
