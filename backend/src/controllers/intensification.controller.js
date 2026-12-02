import * as intensificationService from "../services/intensification.service.js";

export const getIntensificationsByCourseAndQuarter = async (req, res) => {
  const { courseId, cuatrimestre } = req.validated.params;

  const intensifications =
    await intensificationService.getIntensificationsByCourseAndQuarter(
      courseId,
      Number(cuatrimestre),
      req.user.id,
    );

  res.status(200).json({
    status: "success",
    data: intensifications,
  });
};

export const upsertIntensification = async (req, res) => {
  const { courseId, cuatrimestre, enrollmentId } = req.validated.params;
  const { nota } = req.validated.body;

  const intensification = await intensificationService.upsertIntensification(
    courseId,
    Number(cuatrimestre),
    enrollmentId,
    req.user.id,
    nota,
  );

  res.status(200).json({
    status: "success",
    message: "Intensificación guardada correctamente",
    data: intensification,
  });
};
