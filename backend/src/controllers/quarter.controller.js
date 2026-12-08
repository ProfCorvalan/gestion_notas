import * as quarterService from "../services/quarter.service.js";

export const getQuartersByCourse = async (req, res) => {
  const { courseId } = req.validated.params;

  const quarters = await quarterService.getQuartersByCourse(
    courseId,
    req.user.id,
  );

  res.status(200).json({
    status: "success",
    data: quarters,
  });
};

export const closeQuarter = async (req, res) => {
  const { courseId, cuatrimestre } = req.validated.params;

  const quarter = await quarterService.closeQuarter(
    courseId,
    Number(cuatrimestre),
    req.user.id,
  );

  res.status(200).json({
    status: "success",
    message: "Cuatrimestre cerrado correctamente",
    data: quarter,
  });
};

export const reopenQuarter = async (req, res) => {
  const { courseId, cuatrimestre } = req.validated.params;
  const { motivo } = req.validated.body;

  const quarter = await quarterService.reopenQuarter(
    courseId,
    Number(cuatrimestre),
    req.user.id,
    motivo,
  );

  res.status(200).json({
    status: "success",
    message: "Cuatrimestre reabierto correctamente",
    data: quarter,
  });
};

export const updateQuarterModality = async (req, res) => {
  const { courseId, cuatrimestre } = req.validated.params;
  const { modalidad_cuatrimestral } = req.validated.body;

  const quarter = await quarterService.updateQuarterModality(
    courseId,
    Number(cuatrimestre),
    req.user.id,
    modalidad_cuatrimestral,
  );

  res.status(200).json({
    status: "success",
    message: "Modalidad del cuatrimestre actualizada correctamente",
    data: quarter,
  });
};
