import * as evaluationService from "../services/evaluation.service.js";

export const createEvaluation = async (req, res) => {
  const { courseId } = req.validated.params;

  const evaluationId = await evaluationService.createEvaluation(
    courseId,
    req.user.id,
    req.validated.body,
  );

  res.status(201).json({
    status: "success",
    message: "Evaluación creada correctamente",
    data: { id: evaluationId },
  });
};

export const getEvaluations = async (req, res) => {
  const { courseId } = req.validated.params;

  const evaluations = await evaluationService.getEvaluations(
    courseId,
    req.user.id,
  );

  res.status(200).json({
    status: "success",
    data: evaluations,
  });
};

export const getEvaluationById = async (req, res) => {
  const { courseId, id } = req.validated.params;

  const evaluation = await evaluationService.getEvaluationById(
    courseId,
    id,
    req.user.id,
  );

  res.status(200).json({
    status: "success",
    data: evaluation,
  });
};

export const updateEvaluation = async (req, res) => {
  const { courseId, id } = req.validated.params;

  const evaluation = await evaluationService.updateEvaluation(
    courseId,
    id,
    req.user.id,
    req.validated.body,
  );

  res.status(200).json({
    status: "success",
    message: "Evaluación actualizada correctamente",
    data: evaluation,
  });
};

export const deleteEvaluation = async (req, res) => {
  const { courseId, id } = req.validated.params;

  await evaluationService.deleteEvaluation(courseId, id, req.user.id);

  res.status(200).json({
    status: "success",
    message: "Evaluación eliminada correctamente",
  });
};
