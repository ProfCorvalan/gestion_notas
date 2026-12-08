import * as noteService from "../services/note.service.js";

export const getNotesByEvaluation = async (req, res) => {
  const { courseId, evaluationId } = req.validated.params;

  const notes = await noteService.getNotesByEvaluation(
    courseId,
    evaluationId,
    req.user.id,
  );

  res.status(200).json({
    status: "success",
    data: notes,
  });
};

export const getNotesByCourse = async (req, res) => {
  const { courseId } = req.validated.params;

  const notes = await noteService.getNotesByCourse(courseId, req.user.id);

  res.status(200).json({
    status: "success",
    data: notes,
  });
};

export const upsertNote = async (req, res) => {
  const { courseId, evaluationId, enrollmentId } = req.validated.params;

  const note = await noteService.upsertNote(
    courseId,
    evaluationId,
    enrollmentId,
    req.user.id,
    req.validated.body,
  );

  res.status(200).json({
    status: "success",
    message: "Nota guardada correctamente",
    data: note,
  });
};
