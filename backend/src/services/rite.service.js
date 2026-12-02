import * as riteRepository from "../repositories/rite.repository.js";
import * as courseRepository from "../repositories/course.repository.js";
import * as quarterRepository from "../repositories/quarter.repository.js";

const ensureCourseOwnership = async (courseId, userId) => {
  const course = await courseRepository.findCourseById(courseId, userId);

  if (!course) {
    const error = new Error("Curso no encontrado");
    error.statusCode = 404;
    throw error;
  }
};

const ensureQuarterExists = async (courseId, quarter) => {
  const quarters = await quarterRepository.findQuartersByCourse(courseId);

  const exists = quarters.some(
    (item) => Number(item.cuatrimestre) === Number(quarter),
  );

  if (!exists) {
    const error = new Error("Cuatrimestre no encontrado");
    error.statusCode = 404;
    throw error;
  }
};

export const getRiteByCourseAndQuarter = async (courseId, quarter, userId) => {
  await ensureCourseOwnership(courseId, userId);
  await ensureQuarterExists(courseId, quarter);

  return riteRepository.findRiteByCourseAndQuarter(courseId, quarter);
};

export const setManualRite = async (
  courseId,
  quarter,
  enrollmentId,
  userId,
  status,
) => {
  await ensureCourseOwnership(courseId, userId);
  await ensureQuarterExists(courseId, quarter);

  return riteRepository.setManualRite(courseId, quarter, enrollmentId, status);
};
