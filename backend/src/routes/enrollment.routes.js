import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

import {
  createEnrollmentSchema,
  deleteEnrollmentSchema,
  getCoursesByStudentSchema,
  getStudentsByCourseSchema,
} from "../schemas/enrollment.schema.js";

import * as enrollmentController from "../controllers/enrollment.controller.js";

const router = Router();

router.use(authenticate);

router.post(
  "/:studentId/courses/:courseId",
  validate(createEnrollmentSchema),
  enrollmentController.enrollStudent,
);

router.delete(
  "/:studentId/courses/:courseId",
  validate(deleteEnrollmentSchema),
  enrollmentController.unenrollStudent,
);

router.get(
  "/:studentId/courses",
  validate(getCoursesByStudentSchema),
  enrollmentController.getCoursesByStudent,
);

export default router;
