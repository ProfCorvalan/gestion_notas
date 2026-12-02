import { z } from "zod";

const idSchema = z.string().regex(/^[1-9]\d*$/, "ID inválido");

const statusSchema = z.enum(["TEA", "TEP", "TED"]);

const paramsSchema = z.object({
  courseId: idSchema,
});

const enrollmentParamsSchema = z.object({
  courseId: idSchema,
  enrollmentId: idSchema,
});

const reopenBodySchema = z
  .object({
    motivo: z
      .string()
      .trim()
      .min(5, "El motivo debe tener al menos 5 caracteres")
      .max(500, "El motivo no puede superar los 500 caracteres"),
  })
  .strict();

const emptyBodySchema = z.object({}).strict();

// Consultar RITE anual del curso.
export const getAnnualRiteSchema = z.object({
  body: emptyBodySchema,
  params: paramsSchema,
  query: emptyBodySchema,
});

// Asignar o modificar el estado anual de una inscripción.
export const setAnnualRiteSchema = z.object({
  body: z
    .object({
      estado: statusSchema,
    })
    .strict(),
  params: enrollmentParamsSchema,
  query: emptyBodySchema,
});

// Cerrar el registro anual.
export const closeAnnualRiteSchema = z.object({
  body: emptyBodySchema,
  params: paramsSchema,
  query: emptyBodySchema,
});

// Reabrir el registro anual.
export const reopenAnnualRiteSchema = z.object({
  body: reopenBodySchema,
  params: paramsSchema,
  query: emptyBodySchema,
});
