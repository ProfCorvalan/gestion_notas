import { z } from "zod";

const emptyObjectSchema = z.object({}).strict();

const enrollmentParamsSchema = z
  .object({
    studentId: z.string().regex(/^[1-9]\d*$/, "ID de alumno inválido"),
    courseId: z.string().regex(/^[1-9]\d*$/, "ID de curso inválido"),
  })
  .strict();

const studentParamsSchema = z
  .object({
    studentId: z.string().regex(/^[1-9]\d*$/, "ID de alumno inválido"),
  })
  .strict();

const courseParamsSchema = z
  .object({
    courseId: z.string().regex(/^[1-9]\d*$/, "ID de curso inválido"),
  })
  .strict();

export const createEnrollmentSchema = z.object({
  body: emptyObjectSchema,
  params: enrollmentParamsSchema,
  query: emptyObjectSchema,
});

export const deleteEnrollmentSchema = createEnrollmentSchema;

export const getCoursesByStudentSchema = z.object({
  body: emptyObjectSchema,
  params: studentParamsSchema,
  query: emptyObjectSchema,
});

export const getStudentsByCourseSchema = z.object({
  body: emptyObjectSchema,
  params: courseParamsSchema,
  query: emptyObjectSchema,
});
