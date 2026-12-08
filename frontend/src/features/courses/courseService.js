import { apiRequest } from "../../services/api.js";

// Crear un curso
export async function createCourse(courseData) {
  const response = await apiRequest("/cursos", {
    method: "POST",
    body: JSON.stringify(courseData),
  });

  return response.data;
}

// Listado de cursos
export async function getCourses() {
  const response = await apiRequest("/cursos");
  return response.data;
}

// Obtener un curso
export async function getCourseById(courseId) {
  const response = await apiRequest(`/cursos/${courseId}`);
  return response.data;
}

// Actualizar un curso
export async function updateCourse(courseId, courseData) {
  const response = await apiRequest(`/cursos/${courseId}`, {
    method: "PUT",
    body: JSON.stringify(courseData),
  });

  return response.data;
}

// Actualizar modalidad de un cuatrimestre
export async function updateQuarterModality(courseId, quarter, modality) {
  const response = await apiRequest(
    `/cursos/${courseId}/cuatrimestres/${quarter}/modalidad`,
    {
      method: "PATCH",
      body: JSON.stringify({
        modalidad_cuatrimestral: modality,
      }),
    },
  );

  return response.data;
}

// Eliminar un curso
export async function deleteCourse(courseId) {
  const response = await apiRequest(`/cursos/${courseId}`, {
    method: "DELETE",
  });

  return response.data;
}

// Alumnos inscriptos
export async function getStudentsByCourse(courseId) {
  const response = await apiRequest(`/cursos/${courseId}/students`);
  return response.data;
}

// Evaluaciones
export async function getEvaluationsByCourse(courseId) {
  const response = await apiRequest(`/cursos/${courseId}/evaluaciones`);
  return response.data;
}

// Notas
export async function getNotesByCourse(courseId) {
  const response = await apiRequest(`/cursos/${courseId}/notas`);
  return response.data;
}

// Crear o actualizar una nota
export async function upsertNote(
  courseId,
  evaluationId,
  enrollmentId,
  noteData,
) {
  const response = await apiRequest(
    `/cursos/${courseId}/evaluaciones/${evaluationId}/inscripciones/${enrollmentId}/nota`,
    {
      method: "PUT",
      body: JSON.stringify(noteData),
    },
  );

  return response.data;
}
// Estado de los cuatrimestres
export async function getQuartersByCourse(courseId) {
  const response = await apiRequest(`/cursos/${courseId}/cuatrimestres`);
  return response.data;
}

// RITE y promedio por cuatrimestre
export async function getRiteByQuarter(courseId, quarter) {
  const response = await apiRequest(
    `/cursos/${courseId}/cuatrimestres/${quarter}/rite`,
  );

  return response.data;
}

// Cerrar cuatrimestre
export async function closeQuarter(courseId, quarter) {
  const response = await apiRequest(
    `/cursos/${courseId}/cuatrimestres/${quarter}/cerrar`,
    {
      method: "PATCH",
    },
  );

  return response.data;
}

// Reabrir cuatrimestre
export async function reopenQuarter(courseId, quarter) {
  const response = await apiRequest(
    `/cursos/${courseId}/cuatrimestres/${quarter}/reabrir`,
    { method: "PATCH" },
  );
  return response.data;
}
// RITE anual
export async function getAnnualRiteByCourse(courseId) {
  const response = await apiRequest(`/cursos/${courseId}/rite-anual`);
  return response.data;
}

// Modificar manualmente el RITE anual de un alumno.
export async function setAnnualRite(courseId, enrollmentId, status) {
  const response = await apiRequest(
    `/cursos/${courseId}/inscripciones/${enrollmentId}/rite-anual`,
    {
      method: "PUT",
      body: JSON.stringify({ estado: status }),
    },
  );

  return response.data;
}

// Cerrar el registro anual.
export async function closeAnnualRite(courseId) {
  const response = await apiRequest(`/cursos/${courseId}/rite-anual/cerrar`, {
    method: "PATCH",
  });

  return response.data;
}

// Reabrir el registro anual.
export async function reopenAnnualRite(courseId) {
  const response = await apiRequest(`/cursos/${courseId}/rite-anual/reabrir`, {
    method: "PATCH",
  });

  return response.data;
}

// Crear evaluación
export async function createEvaluation(courseId, evaluationData) {
  const response = await apiRequest(`/cursos/${courseId}/evaluaciones`, {
    method: "POST",
    body: JSON.stringify(evaluationData),
  });

  return response.data;
}

// Actualizar evaluación
export async function updateEvaluation(courseId, evaluationId, evaluationData) {
  const response = await apiRequest(
    `/cursos/${courseId}/evaluaciones/${evaluationId}`,
    {
      method: "PUT",
      body: JSON.stringify(evaluationData),
    },
  );

  return response.data;
}

// Eliminar evaluación
export async function deleteEvaluation(courseId, evaluationId) {
  const response = await apiRequest(
    `/cursos/${courseId}/evaluaciones/${evaluationId}`,
    {
      method: "DELETE",
    },
  );

  return response.data;
}

// RITE manual por alumno
export async function setManualRite(courseId, quarter, enrollmentId, status) {
  const response = await apiRequest(
    `/cursos/${courseId}/cuatrimestres/${quarter}/inscripciones/${enrollmentId}/rite`,
    {
      method: "PUT",
      body: JSON.stringify({ estado: status }),
    },
  );

  return response.data;
}

// Listado de intensificaciones por cuatrimestre
export async function getIntensificationsByQuarter(courseId, quarter) {
  const response = await apiRequest(
    `/cursos/${courseId}/cuatrimestres/${quarter}/intensificaciones`,
  );

  return response.data;
}

// Crear o actualizar intensificación
export async function upsertIntensification(
  courseId,
  quarter,
  enrollmentId,
  grade,
) {
  const response = await apiRequest(
    `/cursos/${courseId}/cuatrimestres/${quarter}/inscripciones/${enrollmentId}/intensificacion`,
    {
      method: "PUT",
      body: JSON.stringify({ nota: grade }),
    },
  );

  return response.data;
}
