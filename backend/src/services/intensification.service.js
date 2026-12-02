import * as intensificationRepository from "../repositories/intensification.repository.js";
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

export const getIntensificationsByCourseAndQuarter = async (
  courseId,
  quarter,
  userId,
) => {
  await ensureCourseOwnership(courseId, userId);
  await ensureQuarterExists(courseId, quarter);

  return intensificationRepository.findIntensificationsByCourseAndQuarter(
    courseId,
    quarter,
  );
};

export const upsertIntensification = async (
  courseId,
  quarter,
  enrollmentId,
  userId,
  grade,
) => {
  await ensureCourseOwnership(courseId, userId);
  await ensureQuarterExists(courseId, quarter);

  return intensificationRepository.upsertIntensification(
    courseId,
    quarter,
    enrollmentId,
    grade,
  );
};
