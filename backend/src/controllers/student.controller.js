import * as studentService from "../services/student.service.js";

export const createStudent = async (req, res) => {
  const student = await studentService.createStudent(
    req.user.id,
    req.validated.body,
  );

  res.status(201).json({
    status: "success",
    message: "Alumno creado correctamente",
    data: student,
  });
};

export const createStudentInCourse = async (req, res) => {
  const student = await studentService.createStudentInCourse(
    req.user.id,
    req.validated.params.courseId,
    req.validated.body,
  );

  res.status(201).json({
    status: "success",
    message: "Alumno creado e inscripto correctamente",
    data: student,
  });
};

export const getStudents = async (req, res) => {
  const students = await studentService.getStudents(req.user.id);

  res.status(200).json({
    status: "success",
    data: students,
  });
};

export const getStudentById = async (req, res) => {
  const student = await studentService.getStudentById(
    req.validated.params.id,
    req.user.id,
  );

  res.status(200).json({
    status: "success",
    data: student,
  });
};

export const updateStudent = async (req, res) => {
  const student = await studentService.updateStudent(
    req.validated.params.id,
    req.user.id,
    req.validated.body,
  );

  res.status(200).json({
    status: "success",
    message: "Alumno actualizado correctamente",
    data: student,
  });
};

export const deleteStudent = async (req, res) => {
  await studentService.deleteStudent(req.validated.params.id, req.user.id);

  res.status(200).json({
    status: "success",
    message: "Alumno eliminado correctamente",
  });
};

export const getStudentHistory = async (req, res) => {
  const history = await studentService.getStudentHistory(
    req.validated.params.id,
    req.user.id,
  );

  res.status(200).json({
    status: "success",
    data: history,
  });
};
