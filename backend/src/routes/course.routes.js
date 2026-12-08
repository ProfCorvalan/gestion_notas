import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

import {
  createCourseSchema,
  updateCourseSchema,
  getCourseSchema,
  deleteCourseSchema,
} from "../schemas/course.schema.js";

import * as courseController from "../controllers/course.controller.js";

import * as enrollmentController from "../controllers/enrollment.controller.js";
import {
  getNotesByEvaluationSchema,
  getNotesByCourseSchema,
  upsertNoteSchema,
} from "../schemas/note.schema.js";
import { getStudentsByCourseSchema } from "../schemas/enrollment.schema.js";

import * as evaluationController from "../controllers/evaluation.controller.js";
import {
  createEvaluationSchema,
  updateEvaluationSchema,
  getEvaluationsSchema,
  getEvaluationSchema,
  deleteEvaluationSchema,
} from "../schemas/evaluation.schema.js";

import * as noteController from "../controllers/note.controller.js";

import * as quarterController from "../controllers/quarter.controller.js";
import {
  getQuartersSchema,
  closeQuarterSchema,
  reopenQuarterSchema,
  updateQuarterModalitySchema,
} from "../schemas/quarter.schema.js";
import * as riteController from "../controllers/rite.controller.js";
import { getRiteSchema, setManualRiteSchema } from "../schemas/rite.schema.js";
import * as riteAnnualController from "../controllers/riteAnnual.controller.js";
import {
  getAnnualRiteSchema,
  setAnnualRiteSchema,
  closeAnnualRiteSchema,
  reopenAnnualRiteSchema,
} from "../schemas/riteAnnual.schema.js";
import * as intensificationController from "../controllers/intensification.controller.js";
import {
  getIntensificationsSchema,
  upsertIntensificationSchema,
} from "../schemas/intensification.schema.js";

const router = Router();

router.use(authenticate);

// Cursos
router.post("/", validate(createCourseSchema), courseController.createCourse);
router.get("/", courseController.getCourses);
router.get("/:id", validate(getCourseSchema), courseController.getCourseById);
router.put("/:id", validate(updateCourseSchema), courseController.updateCourse);

router.delete(
  "/:id",
  validate(deleteCourseSchema),
  courseController.deleteCourse,
);

// Alumnos del Curso
router.get(
  "/:courseId/students",
  validate(getStudentsByCourseSchema),
  enrollmentController.getStudentsByCourse,
);

router.get(
  "/:courseId/notas",
  validate(getNotesByCourseSchema),
  noteController.getNotesByCourse,
);

// Evaluaciones
router.post(
  "/:courseId/evaluaciones",
  validate(createEvaluationSchema),
  evaluationController.createEvaluation,
);

router.get(
  "/:courseId/evaluaciones",
  validate(getEvaluationsSchema),
  evaluationController.getEvaluations,
);

router.get(
  "/:courseId/evaluaciones/:id",
  validate(getEvaluationSchema),
  evaluationController.getEvaluationById,
);

router.put(
  "/:courseId/evaluaciones/:id",
  validate(updateEvaluationSchema),
  evaluationController.updateEvaluation,
);

router.delete(
  "/:courseId/evaluaciones/:id",
  validate(deleteEvaluationSchema),
  evaluationController.deleteEvaluation,
);

// Notas
router.get(
  "/:courseId/evaluaciones/:evaluationId/notas",
  validate(getNotesByEvaluationSchema),
  noteController.getNotesByEvaluation,
);

router.put(
  "/:courseId/evaluaciones/:evaluationId/inscripciones/:enrollmentId/nota",
  validate(upsertNoteSchema),
  noteController.upsertNote,
);

// Cuatrimestres
router.get(
  "/:courseId/cuatrimestres",
  validate(getQuartersSchema),
  quarterController.getQuartersByCourse,
);

router.patch(
  "/:courseId/cuatrimestres/:cuatrimestre/modalidad",
  validate(updateQuarterModalitySchema),
  quarterController.updateQuarterModality,
);

router.patch(
  "/:courseId/cuatrimestres/:cuatrimestre/cerrar",
  validate(closeQuarterSchema),
  quarterController.closeQuarter,
);

router.patch(
  "/:courseId/cuatrimestres/:cuatrimestre/reabrir",
  validate(reopenQuarterSchema),
  quarterController.reopenQuarter,
);

// RITE
router.get(
  "/:courseId/cuatrimestres/:cuatrimestre/rite",
  validate(getRiteSchema),
  riteController.getRiteByCourseAndQuarter,
);

router.put(
  "/:courseId/cuatrimestres/:cuatrimestre/inscripciones/:enrollmentId/rite",
  validate(setManualRiteSchema),
  riteController.setManualRite,
);

// RITE anual
router.get(
  "/:courseId/rite-anual",
  validate(getAnnualRiteSchema),
  riteAnnualController.getAnnualRite,
);

router.put(
  "/:courseId/inscripciones/:enrollmentId/rite-anual",
  validate(setAnnualRiteSchema),
  riteAnnualController.setAnnualRite,
);

router.patch(
  "/:courseId/rite-anual/cerrar",
  validate(closeAnnualRiteSchema),
  riteAnnualController.closeAnnualRite,
);

router.patch(
  "/:courseId/rite-anual/reabrir",
  validate(reopenAnnualRiteSchema),
  riteAnnualController.reopenAnnualRite,
);

// Intensificaciones
router.get(
  "/:courseId/cuatrimestres/:cuatrimestre/intensificaciones",
  validate(getIntensificationsSchema),
  intensificationController.getIntensificationsByCourseAndQuarter,
);

router.put(
  "/:courseId/cuatrimestres/:cuatrimestre/inscripciones/:enrollmentId/intensificacion",
  validate(upsertIntensificationSchema),
  intensificationController.upsertIntensification,
);

export default router;
