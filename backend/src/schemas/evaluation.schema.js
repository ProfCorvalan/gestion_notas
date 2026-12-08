import { z } from "zod";

const emptyObjectSchema = z.object({}).strict();

const idSchema = z.string().regex(/^[1-9]\d*$/, "ID inválido");

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "La fecha debe tener formato YYYY-MM-DD")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    );
  }, "La fecha no es válida");

const courseParamsSchema = z
  .object({
    courseId: idSchema,
  })
  .strict();

const evaluationParamsSchema = z
  .object({
    courseId: idSchema,
    id: idSchema,
  })
  .strict();

const createEvaluationBodySchema = z
  .object({
    cuatrimestre: z.number().int().min(1).max(2),

    titulo: z
      .string()
      .trim()
      .min(1, "El título es obligatorio")
      .max(150, "El título no puede superar los 150 caracteres"),

    fecha: dateSchema,

    orden: z.number().int().min(1).max(65535).default(1),

    tipo: z
      .enum(["original", "recuperatorio", "integradora"])
      .default("original"),

    evaluacion_base_id: idSchema.optional(),
  })
  .strict()
  .refine(
    (data) => {
      if (data.tipo === "recuperatorio") {
        return data.evaluacion_base_id !== undefined;
      }

      return data.evaluacion_base_id === undefined;
    },
    {
      message: "Solo un recuperatorio admite evaluación base y requiere una",
      path: ["evaluacion_base_id"],
    },
  );

const updateEvaluationBodySchema = z
  .object({
    titulo: createEvaluationBodySchema.shape.titulo,
    fecha: dateSchema,
    orden: createEvaluationBodySchema.shape.orden,
  })
  .strict();

export const createEvaluationSchema = z.object({
  body: createEvaluationBodySchema,
  params: courseParamsSchema,
  query: emptyObjectSchema,
});

export const updateEvaluationSchema = z.object({
  body: updateEvaluationBodySchema,
  params: evaluationParamsSchema,
  query: emptyObjectSchema,
});

export const getEvaluationsSchema = z.object({
  body: emptyObjectSchema,
  params: courseParamsSchema,
  query: emptyObjectSchema,
});

export const getEvaluationSchema = z.object({
  body: emptyObjectSchema,
  params: evaluationParamsSchema,
  query: emptyObjectSchema,
});

export const deleteEvaluationSchema = getEvaluationSchema;
