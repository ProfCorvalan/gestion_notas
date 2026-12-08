import * as courseRepository from "../repositories/course.repository.js";

export const createCourse = async (usuario_id, courseData) => {
  return courseRepository.createCourse({
    usuario_id,
    ...courseData,
  });
};

export const getCourses = async (usuario_id) => {
  return courseRepository.findCoursesByUser(usuario_id);
};

export const getCourseById = async (id, usuario_id) => {
  const course = await courseRepository.findCourseById(id, usuario_id);

  if (!course) {
    const error = new Error("Curso no encontrado");
    error.statusCode = 404;
    throw error;
  }

  return course;
};

export const updateCourse = async (id, usuario_id, courseData) => {
  await courseRepository.updateCourse(id, usuario_id, courseData);

  return getCourseById(id, usuario_id);
};

export const deleteCourse = async (id, usuario_id) => {
  const affectedRows = await courseRepository.deleteCourse(id, usuario_id);

  if (affectedRows === 0) {
    const error = new Error("Curso no encontrado");
    error.statusCode = 404;
    throw error;
  }
};
