import { Router } from "express";

import {
  register,
  login,
  getMe,
  removeAccount,
  forgotPassword,
  resetPassword,
} from "../controllers/auth.controller.js";

import { validate } from "../middlewares/validate.middleware.js";

import {
  loginLimiter,
  registerLimiter,
  passwordResetLimiter,
} from "../middlewares/rate-limit.middleware.js";

import {
  registerSchema,
  loginSchema,
  deleteAccountSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../schemas/auth.schema.js";

import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/register", registerLimiter, validate(registerSchema), register);

router.post("/login", loginLimiter, validate(loginSchema), login);

router.post(
  "/forgot-password",
  passwordResetLimiter,
  validate(forgotPasswordSchema),
  forgotPassword,
);

router.post(
  "/reset-password",
  passwordResetLimiter,
  validate(resetPasswordSchema),
  resetPassword,
);

router.get("/me", authenticate, getMe);

router.delete(
  "/me",
  authenticate,
  validate(deleteAccountSchema),
  removeAccount,
);

export default router;
