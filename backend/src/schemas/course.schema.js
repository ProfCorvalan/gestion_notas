import { z } from "zod";

const emptyObjectSchema = z.object({}).strict();

const courseBodySchema = z
  .object({
    escuela: z
      .string()
      .trim()
      .min(1, "La escuela es obligatoria")
      .max(150, "La escuela no puede superar los 150 caracteres"),

    nombre_curso: z
      .string()
      .trim()
      .min(1, "El nombre del curso es obligatorio")
      .max(80, "El nombre del curso no puede superar los 80 caracteres"),

    materia: z
      .string()
      .trim()
      .min(1, "La materia es obligatoria")
      .max(120, "La materia no puede superar los 120 caracteres"),

    anio_lectivo: z
      .number()
      .int("El año lectivo debe ser un entero")
      .min(2000)
      .max(2100),
  })
  .strict();

const courseIdParamsSchema = z.object({
  id: z.string().regex(/^[1-9]\d*$/, "ID de curso inválido"),
});

export const createCourseSchema = z.object({
  body: courseBodySchema,
  params: emptyObjectSchema,
  query: emptyObjectSchema,
});

export const updateCourseSchema = z.object({
  body: courseBodySchema,
  params: courseIdParamsSchema,
  query: emptyObjectSchema,
});

export const getCourseSchema = z.object({
  body: emptyObjectSchema,
  params: courseIdParamsSchema,
  query: emptyObjectSchema,
});

export const deleteCourseSchema = getCourseSchema;
