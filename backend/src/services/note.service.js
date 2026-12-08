import * as noteRepository from "../repositories/note.repository.js";
import * as courseRepository from "../repositories/course.repository.js";
import * as evaluationRepository from "../repositories/evaluation.repository.js";

export const getNotesByEvaluation = async (courseId, evaluationId, userId) => {
  // Verificar que el curso pertenezca al docente.
  const course = await courseRepository.findCourseById(courseId, userId);

  if (!course) {
    const error = new Error("Curso no encontrado");
    error.statusCode = 404;
    throw error;
  }

  // Verificar que la evaluación pertenezca al curso.
  const evaluation = await evaluationRepository.findEvaluationById(
    evaluationId,
    courseId,
  );

  if (!evaluation) {
    const error = new Error("Evaluación no encontrada");
    error.statusCode = 404;
    throw error;
  }

  return noteRepository.findNotesByEvaluation(courseId, evaluationId);
};

export const getNotesByCourse = async (courseId, userId) => {
  const course = await courseRepository.findCourseById(courseId, userId);

  if (!course) {
    const error = new Error("Curso no encontrado");
    error.statusCode = 404;
    throw error;
  }

  return noteRepository.findNotesByCourse(courseId);
};

export const upsertNote = async (
  courseId,
  evaluationId,
  enrollmentId,
  userId,
  noteData,
) => {
  // Verificar que el curso pertenezca al docente.
  const course = await courseRepository.findCourseById(courseId, userId);

  if (!course) {
    const error = new Error("Curso no encontrado");
    error.statusCode = 404;
    throw error;
  }

  // Verificar que la evaluación pertenezca al curso.
  const evaluation = await evaluationRepository.findEvaluationById(
    evaluationId,
    courseId,
  );

  if (!evaluation) {
    const error = new Error("Evaluación no encontrada");
    error.statusCode = 404;
    throw error;
  }

  return noteRepository.upsertNote(
    courseId,
    evaluationId,
    enrollmentId,
    noteData,
  );
};
