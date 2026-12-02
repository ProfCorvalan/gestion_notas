import { z } from "zod";

const emptyObjectSchema = z.object({}).strict();

const studentBodySchema = z
  .object({
    apellido: z
      .string()
      .trim()
      .min(1, "El apellido es obligatorio")
      .max(100, "El apellido no puede superar los 100 caracteres"),

    nombre: z
      .string()
      .trim()
      .min(1, "El nombre es obligatorio")
      .max(100, "El nombre no puede superar los 100 caracteres"),
  })
  .strict();

const studentIdParamsSchema = z
  .object({
    id: z.string().regex(/^[1-9]\d*$/, "ID de alumno inválido"),
  })
  .strict();

export const createStudentSchema = z.object({
  body: studentBodySchema,
  params: emptyObjectSchema,
  query: emptyObjectSchema,
});

export const updateStudentSchema = z.object({
  body: studentBodySchema,
  params: studentIdParamsSchema,
  query: emptyObjectSchema,
});

export const getStudentSchema = z.object({
  body: emptyObjectSchema,
  params: studentIdParamsSchema,
  query: emptyObjectSchema,
});

export const deleteStudentSchema = getStudentSchema;
