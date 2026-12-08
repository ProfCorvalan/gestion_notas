import test from "node:test";
import assert from "node:assert/strict";

import { calculateAverage } from "../src/utils/grade-calculation.js";

test("nota_adicional incluye la integradora en el promedio", () => {
  assert.equal(
    calculateAverage({
      modality: "nota_adicional",
      ordinarySum: 14,
      ordinaryCount: 2,
      integrativeGrade: 10,
    }),
    8,
  );
});

test("nota_adicional calcula el promedio ordinario sin integradora", () => {
  assert.equal(
    calculateAverage({
      modality: "nota_adicional",
      ordinarySum: 14,
      ordinaryCount: 2,
      integrativeGrade: null,
    }),
    7,
  );
});

test("ponderacion_50 promedia 50% ordinario y 50% integradora", () => {
  assert.equal(
    calculateAverage({
      modality: "ponderacion_50",
      ordinarySum: 14,
      ordinaryCount: 2,
      integrativeGrade: 9,
    }),
    8,
  );
});

test("ponderacion_50 usa el promedio ordinario sin integradora", () => {
  assert.equal(
    calculateAverage({
      modality: "ponderacion_50",
      ordinarySum: 14,
      ordinaryCount: 2,
      integrativeGrade: null,
    }),
    7,
  );
});

test("ponderacion_50 devuelve null si solo existe la integradora", () => {
  assert.equal(
    calculateAverage({
      modality: "ponderacion_50",
      ordinarySum: null,
      ordinaryCount: 0,
      integrativeGrade: 9,
    }),
    null,
  );
});

test("devuelve null si no hay notas ordinarias ni integradora", () => {
  assert.equal(
    calculateAverage({
      modality: "nota_adicional",
      ordinarySum: null,
      ordinaryCount: 0,
      integrativeGrade: null,
    }),
    null,
  );
});

test("redondea el promedio a dos decimales", () => {
  assert.equal(
    calculateAverage({
      modality: "nota_adicional",
      ordinarySum: 10,
      ordinaryCount: 3,
      integrativeGrade: null,
    }),
    3.33,
  );
});
