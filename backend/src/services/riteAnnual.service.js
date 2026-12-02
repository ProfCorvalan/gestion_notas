import * as courseRepository from "../repositories/course.repository.js";
import * as riteAnnualRepository from "../repositories/riteAnnual.repository.js";

const ensureCourseOwnership = async (courseId, userId) => {
  const course = await courseRepository.findCourseById(courseId, userId);

  if (!course) {
    const error = new Error("Curso no encontrado");
    error.statusCode = 404;
    throw error;
  }
};

export const getAnnualRite = async (courseId, userId) => {
  await ensureCourseOwnership(courseId, userId);

  return riteAnnualRepository.findAnnualRiteByCourse(courseId);
};

export const setAnnualRite = async (courseId, enrollmentId, userId, status) => {
  await ensureCourseOwnership(courseId, userId);

  return riteAnnualRepository.setAnnualRite(courseId, enrollmentId, status);
};

export const closeAnnualRite = async (courseId, userId) => {
  await ensureCourseOwnership(courseId, userId);

  return riteAnnualRepository.updateAnnualRiteStatus(
    courseId,
    userId,
    "cerrado",
  );
};

export const reopenAnnualRite = async (courseId, userId, motivo) => {
  await ensureCourseOwnership(courseId, userId);

  return riteAnnualRepository.updateAnnualRiteStatus(
    courseId,
    userId,
    "abierto",
    motivo,
  );
};
