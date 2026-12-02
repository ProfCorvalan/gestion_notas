import * as courseService from "../services/course.service.js";

export const createCourse = async (req, res) => {
  const course = await courseService.createCourse(
    req.user.id,
    req.validated.body,
  );

  res.status(201).json({
    message: "Curso creado correctamente",
    data: { id: course },
  });
};

export const getCourses = async (req, res) => {
  const courses = await courseService.getCourses(req.user.id);

  res.status(200).json({
    data: courses,
  });
};

export const getCourseById = async (req, res) => {
  const course = await courseService.getCourseById(
    req.validated.params.id,
    req.user.id,
  );

  res.status(200).json({
    data: course,
  });
};

export const updateCourse = async (req, res) => {
  const course = await courseService.updateCourse(
    req.validated.params.id,
    req.user.id,
    req.validated.body,
  );

  res.status(200).json({
    message: "Curso actualizado correctamente",
    data: course,
  });
};

export const deleteCourse = async (req, res) => {
  await courseService.deleteCourse(req.validated.params.id, req.user.id);

  res.status(200).json({
    message: "Curso eliminado correctamente",
  });
};
