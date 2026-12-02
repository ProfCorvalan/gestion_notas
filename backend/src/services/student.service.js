import * as studentRepository from "../repositories/student.repository.js";

export const createStudent = async (userId, studentData) => {
  return studentRepository.createStudent(userId, studentData);
};

export const getStudents = async (userId) => {
  return studentRepository.findStudentsByUser(userId);
};

export const getStudentById = async (id, userId) => {
  const student = await studentRepository.findStudentById(id, userId);

  if (!student) {
    const error = new Error("Alumno no encontrado");
    error.statusCode = 404;
    throw error;
  }

  return student;
};

export const updateStudent = async (id, userId, studentData) => {
  await getStudentById(id, userId);

  await studentRepository.updateStudent(id, userId, studentData);

  return getStudentById(id, userId);
};

export const deleteStudent = async (id, userId) => {
  await getStudentById(id, userId);

  await studentRepository.deleteStudent(id, userId);
};
