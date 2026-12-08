import * as studentRepository from "../repositories/student.repository.js";

export const createStudent = async (userId, studentData) => {
  return studentRepository.createStudent(userId, studentData);
};

export const createStudentInCourse = async (userId, courseId, studentData) => {
  const student = await studentRepository.createStudentInCourse(
    userId,
    courseId,
    studentData,
  );

  if (!student) {
    const error = new Error("Curso no encontrado");
    error.statusCode = 404;
    throw error;
  }

  return student;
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
  const updated = await studentRepository.updateStudent(
    id,
    userId,
    studentData,
  );

  if (!updated) {
    const error = new Error("Alumno no encontrado");
    error.statusCode = 404;
    throw error;
  }

  return getStudentById(id, userId);
};

export const deleteStudent = async (id, userId) => {
  const deleted = await studentRepository.deleteStudent(id, userId);

  if (!deleted) {
    const error = new Error("Alumno no encontrado");
    error.statusCode = 404;
    throw error;
  }
};

export const getStudentHistory = async (id, userId) => {
  const student = await getStudentById(id, userId);

  const [courses, evaluations, rites, intensifications, annualRites] =
    await Promise.all([
      studentRepository.findStudentCourses(id, userId),
      studentRepository.findStudentEvaluations(id, userId),
      studentRepository.findStudentRite(id, userId),
      studentRepository.findStudentIntensifications(id, userId),
      studentRepository.findStudentAnnualRite(id, userId),
    ]);

  return {
    ...student,
    cursos: courses.map((course) => {
      const courseRites = rites.filter(
        (rite) => rite.curso_id === course.curso_id,
      );

      return {
        ...course,
        evaluaciones: evaluations.filter(
          (evaluation) => evaluation.curso_id === course.curso_id,
        ),
        cuatrimestres: courseRites.map((rite) => ({
          numero: rite.cuatrimestre,
          estado: rite.cuatrimestre_estado,
          cerrado_en: rite.cuatrimestre_cerrado_en,
          rite: {
            estado: rite.rite_estado,
            origen: rite.rite_origen,
          },
          intensificacion:
            intensifications.find(
              (item) =>
                item.curso_id === course.curso_id &&
                item.cuatrimestre === rite.cuatrimestre,
            ) ?? null,
        })),
        rite_anual:
          annualRites.find((item) => item.curso_id === course.curso_id) ?? null,
      };
    }),
  };
};
