import test from "node:test";
import assert from "node:assert/strict";

import { createCourseSchema } from "../src/schemas/course.schema.js";
import { getStudentsByCourseSchema } from "../src/schemas/enrollment.schema.js";
import { updateQuarterModalitySchema, reopenQuarterSchema } from "../src/schemas/quarter.schema.js";
import { setManualRiteSchema } from "../src/schemas/rite.schema.js";
import {
  setAnnualRiteSchema,
  reopenAnnualRiteSchema,
} from "../src/schemas/riteAnnual.schema.js";
import { upsertIntensificationSchema } from "../src/schemas/intensification.schema.js";

const empty = {};

test("curso acepta datos válidos", () => {
  const result = createCourseSchema.safeParse({
    body: {
      escuela: "Escuela Técnica",
      nombre_curso: "6to A",
      materia: "Matemática",
      anio_lectivo: 2026,
    },
    params: empty,
    query: empty,
  });

  assert.equal(result.success, true);
});

test("curso rechaza año lectivo fuera del rango", () => {
  const result = createCourseSchema.safeParse({
    body: {
      escuela: "Escuela Técnica",
      nombre_curso: "6to A",
      materia: "Matemática",
      anio_lectivo: 1999,
    },
    params: empty,
    query: empty,
  });

  assert.equal(result.success, false);
});

test("curso rechaza campos adicionales", () => {
  const result = createCourseSchema.safeParse({
    body: {
      escuela: "Escuela Técnica",
      nombre_curso: "6to A",
      materia: "Matemática",
      anio_lectivo: 2026,
      usuario_id: 1,
    },
    params: empty,
    query: empty,
  });

  assert.equal(result.success, false);
});

test("consulta de alumnos acepta un ID válido", () => {
  const result = getStudentsByCourseSchema.safeParse({
    body: empty,
    params: { courseId: "1" },
    query: empty,
  });

  assert.equal(result.success, true);
});

test("consulta de alumnos rechaza un ID cero", () => {
  const result = getStudentsByCourseSchema.safeParse({
    body: empty,
    params: { courseId: "0" },
    query: empty,
  });

  assert.equal(result.success, false);
});

test("modalidad cuatrimestral acepta sus dos opciones", () => {
  for (const modalidad of ["nota_adicional", "ponderacion_50"]) {
    const result = updateQuarterModalitySchema.safeParse({
      body: { modalidad_cuatrimestral: modalidad },
      params: { courseId: "1", cuatrimestre: "1" },
      query: empty,
    });

    assert.equal(result.success, true);
  }
});

test("modalidad cuatrimestral permite desactivar la modalidad", () => {
  const result = updateQuarterModalitySchema.safeParse({
    body: { modalidad_cuatrimestral: null },
    params: { courseId: "1", cuatrimestre: "2" },
    query: empty,
  });

  assert.equal(result.success, true);
});

test("reapertura de cuatrimestre no admite motivo", () => {
  const result = reopenQuarterSchema.safeParse({
    body: { motivo: "Revisión de notas" },
    params: { courseId: "1", cuatrimestre: "1" },
    query: empty,
  });

  assert.equal(result.success, false);
});

test("reapertura de cuatrimestre acepta body vacío", () => {
  const result = reopenQuarterSchema.safeParse({
    body: empty,
    params: { courseId: "1", cuatrimestre: "1" },
    query: empty,
  });

  assert.equal(result.success, true);
});

test("RITE cuatrimestral acepta TEA, TEP y TED", () => {
  for (const estado of ["TEA", "TEP", "TED"]) {
    const result = setManualRiteSchema.safeParse({
      body: { estado },
      params: {
        courseId: "1",
        cuatrimestre: "1",
        enrollmentId: "1",
      },
      query: empty,
    });

    assert.equal(result.success, true);
  }
});

test("RITE cuatrimestral rechaza estados desconocidos", () => {
  const result = setManualRiteSchema.safeParse({
    body: { estado: "APROBADO" },
    params: {
      courseId: "1",
      cuatrimestre: "1",
      enrollmentId: "1",
    },
    query: empty,
  });

  assert.equal(result.success, false);
});

test("RITE anual acepta los tres estados", () => {
  for (const estado of ["TEA", "TEP", "TED"]) {
    const result = setAnnualRiteSchema.safeParse({
      body: { estado },
      params: { courseId: "1", enrollmentId: "1" },
      query: empty,
    });

    assert.equal(result.success, true);
  }
});

test("reapertura anual acepta body vacío", () => {
  const result = reopenAnnualRiteSchema.safeParse({
    body: empty,
    params: { courseId: "1" },
    query: empty,
  });

  assert.equal(result.success, true);
});

test("reapertura anual rechaza campos adicionales", () => {
  const result = reopenAnnualRiteSchema.safeParse({
    body: { motivo: "Revisión" },
    params: { courseId: "1" },
    query: empty,
  });

  assert.equal(result.success, false);
});

test("intensificación acepta notas enteras entre 1 y 10", () => {
  for (const nota of [1, 7, 10]) {
    const result = upsertIntensificationSchema.safeParse({
      body: { nota },
      params: {
        courseId: "1",
        cuatrimestre: "2",
        enrollmentId: "1",
      },
      query: empty,
    });

    assert.equal(result.success, true);
  }
});

test("intensificación rechaza notas fuera del rango", () => {
  for (const nota of [0, 11]) {
    const result = upsertIntensificationSchema.safeParse({
      body: { nota },
      params: {
        courseId: "1",
        cuatrimestre: "2",
        enrollmentId: "1",
      },
      query: empty,
    });

    assert.equal(result.success, false);
  }
});

test("intensificación rechaza notas decimales", () => {
  const result = upsertIntensificationSchema.safeParse({
    body: { nota: 7.5 },
    params: {
      courseId: "1",
      cuatrimestre: "2",
      enrollmentId: "1",
    },
    query: empty,
  });

  assert.equal(result.success, false);
});
