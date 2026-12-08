import * as enrollmentRepository from "../repositories/enrollment.repository.js";
import * as courseRepository from "../repositories/course.repository.js";

export const getStudentsByCourse = async (courseId, userId) => {
  const course = await courseRepository.findCourseById(courseId, userId);

  if (!course) {
    const error = new Error("Curso no encontrado");
    error.statusCode = 404;
    throw error;
  }

  return enrollmentRepository.findStudentsByCourse(courseId, userId);
};
