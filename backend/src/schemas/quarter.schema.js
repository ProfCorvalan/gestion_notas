import { z } from "zod";

const emptyObjectSchema = z.object({}).strict();

const idSchema = z.string().regex(/^[1-9]\d*$/, "ID inválido");

const quarterParamsSchema = z
  .object({
    courseId: idSchema,
  })
  .strict();

const quarterStatusParamsSchema = z
  .object({
    courseId: idSchema,
    cuatrimestre: z.string().regex(/^[12]$/, "El cuatrimestre debe ser 1 o 2"),
  })
  .strict();

export const getQuartersSchema = z.object({
  body: emptyObjectSchema,
  params: quarterParamsSchema,
  query: emptyObjectSchema,
});

export const closeQuarterSchema = z.object({
  body: emptyObjectSchema,
  params: quarterStatusParamsSchema,
  query: emptyObjectSchema,
});

export const reopenQuarterSchema = z.object({
  body: z
    .object({
      motivo: z
        .string()
        .trim()
        .min(5, "El motivo debe tener al menos 5 caracteres")
        .max(500, "El motivo no puede superar los 500 caracteres"),
    })
    .strict(),
  params: quarterStatusParamsSchema,
  query: emptyObjectSchema,
});
