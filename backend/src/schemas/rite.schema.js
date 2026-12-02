import { z } from "zod";

const idSchema = z.string().regex(/^[1-9]\d*$/, "Debe ser un ID válido");

const quarterSchema = z
  .string()
  .regex(/^[12]$/, "El cuatrimestre debe ser 1 o 2");

const emptyObjectSchema = z.object({}).strict();

const paramsSchema = z.object({
  courseId: idSchema,
  cuatrimestre: quarterSchema,
});

export const getRiteSchema = z.object({
  body: emptyObjectSchema,
  params: paramsSchema,
  query: emptyObjectSchema,
});

export const setManualRiteSchema = z.object({
  body: z
    .object({
      estado: z.enum(["TEA", "TEP", "TED"]),
    })
    .strict(),
  params: paramsSchema.extend({
    enrollmentId: idSchema,
  }),
  query: emptyObjectSchema,
});
