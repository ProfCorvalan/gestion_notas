import { z } from "zod";

const emptyObjectSchema = z.object({}).strict();

const credentialsSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("El email no es válido")
      .max(254, "El email es demasiado largo"),

    password: z
      .string()
      .min(1, "La contraseña es obligatoria")
      .max(128, "La contraseña no puede superar los 128 caracteres"),
  })
  .strict();

const registerBodySchema = credentialsSchema.extend({
  password: z
    .string()
    .min(12, "La contraseña debe tener al menos 12 caracteres")
    .max(128, "La contraseña no puede superar los 128 caracteres"),
});

export const registerSchema = z.object({
  body: registerBodySchema,
  params: emptyObjectSchema,
  query: emptyObjectSchema,
});

export const loginSchema = z.object({
  body: credentialsSchema,
  params: emptyObjectSchema,
  query: emptyObjectSchema,
});

export const deleteAccountSchema = z.object({
  body: z
    .object({
      password: credentialsSchema.shape.password,
    })
    .strict(),
  params: emptyObjectSchema,
  query: emptyObjectSchema,
});

export const forgotPasswordSchema = z.object({
  body: z
    .object({
      email: credentialsSchema.shape.email,
    })
    .strict(),
  params: emptyObjectSchema,
  query: emptyObjectSchema,
});

export const resetPasswordSchema = z.object({
  body: z
    .object({
      token: z.string().regex(/^[a-f0-9]{64}$/, "El token no es válido"),

      newPassword: z
        .string()
        .min(12, "La contraseña debe tener al menos 12 caracteres")
        .max(128, "La contraseña no puede superar los 128 caracteres"),
    })
    .strict(),
  params: emptyObjectSchema,
  query: emptyObjectSchema,
});
