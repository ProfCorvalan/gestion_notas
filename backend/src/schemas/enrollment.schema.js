import { z } from "zod";

const emptyObjectSchema = z.object({}).strict();

export const getStudentsByCourseSchema = z.object({
  body: emptyObjectSchema,
  params: z
    .object({
      courseId: z.string().regex(/^[1-9]\d*$/, "ID de curso inválido"),
    })
    .strict(),
  query: emptyObjectSchema,
});
