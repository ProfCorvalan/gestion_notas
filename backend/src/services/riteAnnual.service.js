import * as courseRepository from "../repositories/course.repository.js";
import * as riteAnnualRepository from "../repositories/riteAnnual.repository.js";
import * as quarterRepository from "../repositories/quarter.repository.js";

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

  const quarters = await quarterRepository.findQuartersByCourse(courseId);

  const bothQuartersClosed = [1, 2].every((quarter) =>
    quarters.some(
      (item) =>
        Number(item.cuatrimestre) === quarter && item.estado === "cerrado",
    ),
  );

  if (!bothQuartersClosed) {
    const error = new Error(
      "El RITE anual solo está disponible cuando ambos cuatrimestres están cerrados",
    );
    error.statusCode = 409;
    throw error;
  }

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

export const reopenAnnualRite = async (courseId, userId) => {
  await ensureCourseOwnership(courseId, userId);

  return riteAnnualRepository.updateAnnualRiteStatus(
    courseId,
    userId,
    "abierto",
  );
};
