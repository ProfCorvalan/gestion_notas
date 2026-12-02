import * as riteAnnualService from "../services/riteAnnual.service.js";

export const getAnnualRite = async (req, res) => {
  const { courseId } = req.validated.params;

  const rite = await riteAnnualService.getAnnualRite(courseId, req.user.id);

  res.status(200).json({
    status: "success",
    data: rite,
  });
};

export const setAnnualRite = async (req, res) => {
  const { courseId, enrollmentId } = req.validated.params;
  const { estado } = req.validated.body;

  const rite = await riteAnnualService.setAnnualRite(
    courseId,
    enrollmentId,
    req.user.id,
    estado,
  );

  res.status(200).json({
    status: "success",
    message: "RITE anual actualizado correctamente",
    data: rite,
  });
};

export const closeAnnualRite = async (req, res) => {
  const { courseId } = req.validated.params;

  const result = await riteAnnualService.closeAnnualRite(courseId, req.user.id);

  res.status(200).json({
    status: "success",
    message: "RITE anual cerrado correctamente",
    data: result,
  });
};

export const reopenAnnualRite = async (req, res) => {
  const { courseId } = req.validated.params;
  const { motivo } = req.validated.body;

  const result = await riteAnnualService.reopenAnnualRite(
    courseId,
    req.user.id,
    motivo,
  );

  res.status(200).json({
    status: "success",
    message: "RITE anual reabierto correctamente",
    data: result,
  });
};
