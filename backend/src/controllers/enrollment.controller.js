import * as enrollmentService from "../services/enrollment.service.js";

export const enrollStudent = async (req, res) => {
  const { studentId, courseId } = req.validated.params;

  await enrollmentService.enrollStudent(req.user.id, studentId, courseId);

  res.status(201).json({
    status: "success",
    message: "Alumno inscripto correctamente",
  });
};

export const getCoursesByStudent = async (req, res) => {
  const { studentId } = req.validated.params;

  const courses = await enrollmentService.getCoursesByStudent(
    studentId,
    req.user.id,
  );

  res.status(200).json({
    status: "success",
    data: courses,
  });
};

export const getStudentsByCourse = async (req, res) => {
  const { courseId } = req.validated.params;

  const students = await enrollmentService.getStudentsByCourse(
    courseId,
    req.user.id,
  );

  res.status(200).json({
    status: "success",
    data: students,
  });
};

export const unenrollStudent = async (req, res) => {
  const { studentId, courseId } = req.validated.params;

  await enrollmentService.unenrollStudent(req.user.id, studentId, courseId);

  res.status(200).json({
    status: "success",
    message: "Inscripción eliminada correctamente",
  });
};
