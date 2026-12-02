import * as evaluationRepository from "../repositories/evaluation.repository.js";
import * as courseRepository from "../repositories/course.repository.js";

const ensureCourseOwnership = async (courseId, userId) => {
  const course = await courseRepository.findCourseById(courseId, userId);

  if (!course) {
    const error = new Error("Curso no encontrado");
    error.statusCode = 404;
    throw error;
  }
};

export const createEvaluation = async (courseId, userId, evaluationData) => {
  await ensureCourseOwnership(courseId, userId);

  return evaluationRepository.createEvaluation(courseId, evaluationData);
};

export const getEvaluations = async (courseId, userId) => {
  await ensureCourseOwnership(courseId, userId);

  return evaluationRepository.findEvaluationsByCourse(courseId);
};

export const getEvaluationById = async (courseId, evaluationId, userId) => {
  await ensureCourseOwnership(courseId, userId);

  const evaluation = await evaluationRepository.findEvaluationById(
    evaluationId,
    courseId,
  );

  if (!evaluation) {
    const error = new Error("Evaluación no encontrada");
    error.statusCode = 404;
    throw error;
  }

  return evaluation;
};

export const updateEvaluation = async (
  courseId,
  evaluationId,
  userId,
  evaluationData,
) => {
  await ensureCourseOwnership(courseId, userId);

  return evaluationRepository.updateEvaluation(
    evaluationId,
    courseId,
    evaluationData,
  );
};

export const deleteEvaluation = async (courseId, evaluationId, userId) => {
  await ensureCourseOwnership(courseId, userId);

  return evaluationRepository.deleteEvaluation(evaluationId, courseId);
};
