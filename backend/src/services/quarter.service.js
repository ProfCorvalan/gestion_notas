import * as quarterRepository from "../repositories/quarter.repository.js";
import * as courseRepository from "../repositories/course.repository.js";

const ensureCourseOwnership = async (courseId, userId) => {
  const course = await courseRepository.findCourseById(courseId, userId);

  if (!course) {
    const error = new Error("Curso no encontrado");
    error.statusCode = 404;
    throw error;
  }
};

export const getQuartersByCourse = async (courseId, userId) => {
  await ensureCourseOwnership(courseId, userId);

  return quarterRepository.findQuartersByCourse(courseId);
};

export const updateQuarterModality = async (
  courseId,
  quarter,
  userId,
  modality,
) => {
  await ensureCourseOwnership(courseId, userId);

  return quarterRepository.updateQuarterModality(courseId, quarter, modality);
};

export const closeQuarter = async (courseId, quarter, userId) => {
  await ensureCourseOwnership(courseId, userId);

  return quarterRepository.updateQuarterStatus(
    courseId,
    quarter,
    "cerrado",
    userId,
  );
};

export const reopenQuarter = async (courseId, quarter, userId, motivo) => {
  await ensureCourseOwnership(courseId, userId);

  return quarterRepository.updateQuarterStatus(
    courseId,
    quarter,
    "abierto",
    userId,
    motivo,
  );
};
