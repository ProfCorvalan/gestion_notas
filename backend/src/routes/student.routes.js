import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

import {
  createStudentSchema,
  updateStudentSchema,
  getStudentSchema,
  deleteStudentSchema,
  createStudentInCourseSchema,
} from "../schemas/student.schema.js";

import * as studentController from "../controllers/student.controller.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  validate(createStudentSchema),
  studentController.createStudent,
);

router.post(
  "/courses/:courseId",
  validate(createStudentInCourseSchema),
  studentController.createStudentInCourse,
);

router.get("/", studentController.getStudents);

router.get(
  "/:id/history",
  validate(getStudentSchema),
  studentController.getStudentHistory,
);

router.get(
  "/:id",
  validate(getStudentSchema),
  studentController.getStudentById,
);

router.put(
  "/:id",
  validate(updateStudentSchema),
  studentController.updateStudent,
);

router.delete(
  "/:id",
  validate(deleteStudentSchema),
  studentController.deleteStudent,
);

export default router;
