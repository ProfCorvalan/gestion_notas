import * as enrollmentRepository from "../repositories/enrollment.repository.js";
import * as studentRepository from "../repositories/student.repository.js";
import * as courseRepository from "../repositories/course.repository.js";

export const enrollStudent = async (userId, studentId, courseId) => {
  const student = await studentRepository.findStudentById(studentId, userId);

  if (!student) {
    const error = new Error("Alumno no encontrado");
    error.statusCode = 404;
    throw error;
  }

  const course = await courseRepository.findCourseById(courseId, userId);

  if (!course) {
    const error = new Error("Curso no encontrado");
    error.statusCode = 404;
    throw error;
  }

  await enrollmentRepository.createEnrollment(userId, studentId, courseId);
};

export const getCoursesByStudent = async (studentId, userId) => {
  const student = await studentRepository.findStudentById(studentId, userId);

  if (!student) {
    const error = new Error("Alumno no encontrado");
    error.statusCode = 404;
    throw error;
  }

  return enrollmentRepository.findCoursesByStudent(studentId, userId);
};

export const getStudentsByCourse = async (courseId, userId) => {
  const course = await courseRepository.findCourseById(courseId, userId);

  if (!course) {
    const error = new Error("Curso no encontrado");
    error.statusCode = 404;
    throw error;
  }

  return enrollmentRepository.findStudentsByCourse(courseId, userId);
};

export const unenrollStudent = async (userId, studentId, courseId) => {
  const student = await studentRepository.findStudentById(studentId, userId);

  if (!student) {
    const error = new Error("Alumno no encontrado");
    error.statusCode = 404;
    throw error;
  }

  const course = await courseRepository.findCourseById(courseId, userId);

  if (!course) {
    const error = new Error("Curso no encontrado");
    error.statusCode = 404;
    throw error;
  }

  const enrollment = await enrollmentRepository.findEnrollment(
    userId,
    studentId,
    courseId,
  );

  if (!enrollment) {
    const error = new Error("La inscripción no existe");
    error.statusCode = 404;
    throw error;
  }

  await enrollmentRepository.deleteEnrollment(userId, studentId, courseId);
};
