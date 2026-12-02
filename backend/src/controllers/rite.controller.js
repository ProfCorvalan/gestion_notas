import * as riteService from "../services/rite.service.js";

export const getRiteByCourseAndQuarter = async (req, res) => {
  const { courseId, cuatrimestre } = req.validated.params;

  const rite = await riteService.getRiteByCourseAndQuarter(
    courseId,
    Number(cuatrimestre),
    req.user.id,
  );

  res.status(200).json({
    status: "success",
    data: rite,
  });
};

export const setManualRite = async (req, res) => {
  const { courseId, cuatrimestre, enrollmentId } = req.validated.params;
  const { estado } = req.validated.body;

  const rite = await riteService.setManualRite(
    courseId,
    Number(cuatrimestre),
    enrollmentId,
    req.user.id,
    estado,
  );

  res.status(200).json({
    status: "success",
    message: "RITE actualizado correctamente",
    data: rite,
  });
};
