import { z } from "zod";

const emptyObjectSchema = z.object({}).strict();

const idSchema = z.string().regex(/^[1-9]\d*$/, "ID inválido");

const evaluationParamsSchema = z
  .object({
    courseId: idSchema,
    evaluationId: idSchema,
  })
  .strict();

const noteParamsSchema = z
  .object({
    courseId: idSchema,
    evaluationId: idSchema,
    enrollmentId: idSchema,
  })
  .strict();

const noteBodySchema = z
  .object({
    estado: z.enum(["calificada", "ausente", "sin_nota"]),

    valor: z
      .number()
      .min(1, "La nota mínima es 1")
      .max(10, "La nota máxima es 10")
      .multipleOf(0.01, "La nota admite como máximo dos decimales")
      .nullable()
      .optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.estado === "calificada" && data.valor == null) {
      ctx.addIssue({
        code: "custom",
        message: "Una nota calificada requiere un valor",
        path: ["valor"],
      });
    }

    if (data.estado !== "calificada" && data.valor != null) {
      ctx.addIssue({
        code: "custom",
        message: "Una nota ausente o sin nota no puede tener valor",
        path: ["valor"],
      });
    }
  });

export const getNotesByEvaluationSchema = z.object({
  body: emptyObjectSchema,
  params: evaluationParamsSchema,
  query: emptyObjectSchema,
});

export const upsertNoteSchema = z.object({
  body: noteBodySchema,
  params: noteParamsSchema,
  query: emptyObjectSchema,
});

export const getNotesByCourseSchema = z.object({
  body: emptyObjectSchema,
  params: z
    .object({
      courseId: idSchema,
    })
    .strict(),
  query: emptyObjectSchema,
});
