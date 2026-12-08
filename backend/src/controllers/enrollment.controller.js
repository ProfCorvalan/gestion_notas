import * as enrollmentService from "../services/enrollment.service.js";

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
