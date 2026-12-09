import { useCallback, useEffect, useState } from "react";

import {
  getCourseById,
  getStudentsByCourse,
  getEvaluationsByCourse,
  getNotesByCourse,
  getAnnualRiteByCourse,
  getQuartersByCourse,
  getRiteByQuarter,
  getIntensificationsByQuarter,
} from "./courseService.js";

export function useCourseDetail(courseId) {
  const [course, setCourse] = useState(null);
  const [students, setStudents] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [notes, setNotes] = useState([]);
  const [annualRite, setAnnualRite] = useState({
    estado_registro_anual: null,
    alumnos: [],
  });
  const [quarters, setQuarters] = useState([]);
  const [quarterRite, setQuarterRite] = useState({
    1: [],
    2: [],
  });
  const [quarterIntensifications, setQuarterIntensifications] = useState({
    1: [],
    2: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refreshStudents = useCallback(async () => {
    const data = await getStudentsByCourse(courseId);
    setStudents(Array.isArray(data) ? data : []);
  }, [courseId]);

  const refreshEvaluations = useCallback(async () => {
    const data = await getEvaluationsByCourse(courseId);
    setEvaluations(Array.isArray(data) ? data : []);
  }, [courseId]);

  const refreshNotes = useCallback(async () => {
    const data = await getNotesByCourse(courseId);
    setNotes(Array.isArray(data) ? data : []);
  }, [courseId]);

  const updateNoteLocally = useCallback((savedNote) => {
    setNotes((current) =>
      current.map((note) =>
        String(note.inscripcion_id) === String(savedNote.inscripcion_id) &&
        String(note.evaluacion_id) === String(savedNote.evaluacion_id)
          ? {
              ...note,
              nota_id: savedNote.id,
              estado: savedNote.estado,
              valor: savedNote.valor,
            }
          : note,
      ),
    );

    setQuarterRite((current) => ({
      ...current,
      [savedNote.cuatrimestre]: current[savedNote.cuatrimestre].map((item) =>
        String(item.inscripcion_id) === String(savedNote.inscripcion_id)
          ? { ...item, promedio: savedNote.promedio }
          : item,
      ),
    }));
  }, []);

  const refreshAnnualRite = useCallback(async () => {
    const quartersData = await getQuartersByCourse(courseId);
    const normalizedQuarters = Array.isArray(quartersData) ? quartersData : [];

    setQuarters(normalizedQuarters);

    const bothQuartersClosed = [1, 2].every((quarter) =>
      normalizedQuarters.some(
        (item) =>
          Number(item.cuatrimestre) === quarter && item.estado === "cerrado",
      ),
    );

    if (!bothQuartersClosed) {
      setAnnualRite({
        estado_registro_anual: null,
        alumnos: [],
      });
      return;
    }

    const data = await getAnnualRiteByCourse(courseId);

    setAnnualRite({
      estado_registro_anual: data?.estado_registro_anual ?? null,
      alumnos: Array.isArray(data?.alumnos) ? data.alumnos : [],
    });
  }, [courseId]);

  const refreshQuarters = useCallback(async () => {
    const data = await getQuartersByCourse(courseId);
    setQuarters(Array.isArray(data) ? data : []);
  }, [courseId]);

  const refreshQuarterRite = useCallback(async () => {
    const [firstQuarter, secondQuarter] = await Promise.all([
      getRiteByQuarter(courseId, 1),
      getRiteByQuarter(courseId, 2),
    ]);

    setQuarterRite({
      1: Array.isArray(firstQuarter) ? firstQuarter : [],
      2: Array.isArray(secondQuarter) ? secondQuarter : [],
    });
  }, [courseId]);

  const refreshQuarterIntensifications = useCallback(async () => {
    const [firstQuarter, secondQuarter] = await Promise.all([
      getIntensificationsByQuarter(courseId, 1),
      getIntensificationsByQuarter(courseId, 2),
    ]);

    setQuarterIntensifications({
      1: Array.isArray(firstQuarter) ? firstQuarter : [],
      2: Array.isArray(secondQuarter) ? secondQuarter : [],
    });
  }, [courseId]);

  const refreshCourseDetail = useCallback(async () => {
    const [
      courseData,
      studentsData,
      evaluationsData,
      notesData,
      quartersData,
      firstQuarterRite,
      secondQuarterRite,
      firstQuarterIntensifications,
      secondQuarterIntensifications,
    ] = await Promise.all([
      getCourseById(courseId),
      getStudentsByCourse(courseId),
      getEvaluationsByCourse(courseId),
      getNotesByCourse(courseId),
      getQuartersByCourse(courseId),
      getRiteByQuarter(courseId, 1),
      getRiteByQuarter(courseId, 2),
      getIntensificationsByQuarter(courseId, 1),
      getIntensificationsByQuarter(courseId, 2),
    ]);

    const normalizedQuarters = Array.isArray(quartersData) ? quartersData : [];

    const bothQuartersClosed = [1, 2].every((quarter) =>
      normalizedQuarters.some(
        (item) =>
          Number(item.cuatrimestre) === quarter && item.estado === "cerrado",
      ),
    );

    const annualRiteData = bothQuartersClosed
      ? await getAnnualRiteByCourse(courseId)
      : null;

    setCourse(courseData);
    setStudents(Array.isArray(studentsData) ? studentsData : []);
    setEvaluations(Array.isArray(evaluationsData) ? evaluationsData : []);
    setNotes(Array.isArray(notesData) ? notesData : []);

    setAnnualRite({
      estado_registro_anual: annualRiteData?.estado_registro_anual ?? null,
      alumnos: Array.isArray(annualRiteData?.alumnos)
        ? annualRiteData.alumnos
        : [],
    });

    setQuarters(normalizedQuarters);

    setQuarterRite({
      1: Array.isArray(firstQuarterRite) ? firstQuarterRite : [],
      2: Array.isArray(secondQuarterRite) ? secondQuarterRite : [],
    });

    setQuarterIntensifications({
      1: Array.isArray(firstQuarterIntensifications)
        ? firstQuarterIntensifications
        : [],
      2: Array.isArray(secondQuarterIntensifications)
        ? secondQuarterIntensifications
        : [],
    });
  }, [courseId]);

  useEffect(() => {
    let active = true;

    const loadCourseDetail = async () => {
      setLoading(true);
      setError("");

      try {
        await refreshCourseDetail();
      } catch (err) {
        if (active) {
          setError(
            err?.message || "No se pudo cargar la información del curso.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadCourseDetail();

    return () => {
      active = false;
    };
  }, [refreshCourseDetail]);

  return {
    course,
    students,
    evaluations,
    notes,
    annualRite,
    quarters,
    quarterRite,
    quarterIntensifications,
    loading,
    error,
    updateNoteLocally,
    refreshStudents,
    refreshEvaluations,
    refreshNotes,
    refreshAnnualRite,
    refreshQuarters,
    refreshQuarterRite,
    refreshQuarterIntensifications,
    refreshCourseDetail,
  };
}
