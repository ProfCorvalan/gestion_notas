import test from "node:test";
import assert from "node:assert/strict";

import {
  registerSchema,
  loginSchema,
  resetPasswordSchema,
} from "../src/schemas/auth.schema.js";

import { upsertNoteSchema } from "../src/schemas/note.schema.js";
import { createEvaluationSchema } from "../src/schemas/evaluation.schema.js";
import { createStudentInCourseSchema } from "../src/schemas/student.schema.js";

const empty = {};

test("registro acepta contraseña de 12 caracteres", () => {
  const result = registerSchema.safeParse({
    body: { email: " DOCENTE@MAIL.COM ", password: "123456789012" },
    params: empty,
    query: empty,
  });

  assert.equal(result.success, true);
  assert.equal(result.data.body.email, "docente@mail.com");
});

test("registro rechaza contraseña menor a 12 caracteres", () => {
  const result = registerSchema.safeParse({
    body: { email: "docente@mail.com", password: "123456" },
    params: empty,
    query: empty,
  });

  assert.equal(result.success, false);
});

test("login admite contraseñas anteriores de menos de 12 caracteres", () => {
  const result = loginSchema.safeParse({
    body: { email: "docente@mail.com", password: "123456" },
    params: empty,
    query: empty,
  });

  assert.equal(result.success, true);
});

test("recuperación rechaza contraseña menor a 12 caracteres", () => {
  const result = resetPasswordSchema.safeParse({
    body: { token: "a".repeat(64), newPassword: "123456" },
    params: empty,
    query: empty,
  });

  assert.equal(result.success, false);
});

test("nota calificada requiere un valor", () => {
  const result = upsertNoteSchema.safeParse({
    body: { estado: "calificada" },
    params: {
      courseId: "1",
      evaluationId: "1",
      enrollmentId: "1",
    },
    query: empty,
  });

  assert.equal(result.success, false);
});

test("nota calificada acepta valores entre 1 y 10", () => {
  const result = upsertNoteSchema.safeParse({
    body: { estado: "calificada", valor: 7.5 },
    params: {
      courseId: "1",
      evaluationId: "1",
      enrollmentId: "1",
    },
    query: empty,
  });

  assert.equal(result.success, true);
});

test("nota rechaza valores fuera del rango", () => {
  for (const valor of [0, 10.1]) {
    const result = upsertNoteSchema.safeParse({
      body: { estado: "calificada", valor },
      params: {
        courseId: "1",
        evaluationId: "1",
        enrollmentId: "1",
      },
      query: empty,
    });

    assert.equal(result.success, false);
  }
});

test("nota rechaza más de dos decimales", () => {
  const result = upsertNoteSchema.safeParse({
    body: { estado: "calificada", valor: 7.555 },
    params: {
      courseId: "1",
      evaluationId: "1",
      enrollmentId: "1",
    },
    query: empty,
  });

  assert.equal(result.success, false);
});

test("ausente y sin_nota aceptan valor omitido", () => {
  for (const estado of ["ausente", "sin_nota"]) {
    const result = upsertNoteSchema.safeParse({
      body: { estado },
      params: {
        courseId: "1",
        evaluationId: "1",
        enrollmentId: "1",
      },
      query: empty,
    });

    assert.equal(result.success, true);
  }
});

test("ausente y sin_nota rechazan un valor numérico", () => {
  for (const estado of ["ausente", "sin_nota"]) {
    const result = upsertNoteSchema.safeParse({
      body: { estado, valor: 7 },
      params: {
        courseId: "1",
        evaluationId: "1",
        enrollmentId: "1",
      },
      query: empty,
    });

    assert.equal(result.success, false);
  }
});

test("evaluación original aplica valores predeterminados", () => {
  const result = createEvaluationSchema.safeParse({
    body: {
      cuatrimestre: 1,
      titulo: "Prueba 1",
      fecha: "2026-05-20",
    },
    params: { courseId: "1" },
    query: empty,
  });

  assert.equal(result.success, true);
  assert.equal(result.data.body.orden, 1);
  assert.equal(result.data.body.tipo, "original");
});

test("evaluación rechaza fechas inexistentes", () => {
  const result = createEvaluationSchema.safeParse({
    body: {
      cuatrimestre: 1,
      titulo: "Prueba 1",
      fecha: "2026-02-30",
    },
    params: { courseId: "1" },
    query: empty,
  });

  assert.equal(result.success, false);
});

test("recuperatorio requiere evaluación base", () => {
  const result = createEvaluationSchema.safeParse({
    body: {
      cuatrimestre: 1,
      titulo: "Recuperatorio",
      fecha: "2026-05-20",
      tipo: "recuperatorio",
    },
    params: { courseId: "1" },
    query: empty,
  });

  assert.equal(result.success, false);
});

test("alumno acepta nombres y apellidos con acentos", () => {
  const result = createStudentInCourseSchema.safeParse({
    body: { nombre: "María José", apellido: "Pérez-Gómez" },
    params: { courseId: "1" },
    query: empty,
  });

  assert.equal(result.success, true);
});

test("alumno rechaza nombres con números", () => {
  const result = createStudentInCourseSchema.safeParse({
    body: { nombre: "Juan2", apellido: "Pérez" },
    params: { courseId: "1" },
    query: empty,
  });

  assert.equal(result.success, false);
});
