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

const quarterModalityBodySchema = z
  .object({
    modalidad_cuatrimestral: z
      .enum(["nota_adicional", "ponderacion_50"])
      .nullable(),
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
  body: emptyObjectSchema,
  params: quarterStatusParamsSchema,
  query: emptyObjectSchema,
});

export const updateQuarterModalitySchema = z.object({
  body: quarterModalityBodySchema,
  params: quarterStatusParamsSchema,
  query: emptyObjectSchema,
});
