import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { useCourseDetail } from "./useCourseDetail.js";
import CourseGradeGrid from "./components/CourseGradeGrid.jsx";
import AnnualRiteGrid from "./components/AnnualRiteGrid.jsx";
import EvaluationForm from "./components/EvaluationForm.jsx";
import DeleteEvaluationModal from "./components/DeleteEvaluationModal.jsx";
import QuarterStatusModal from "./components/QuarterStatusModal.jsx";
import IntegrativeModalityModal from "./components/IntegrativeModalityModal.jsx";

import {
  createEvaluation,
  deleteEvaluation,
  closeQuarter,
  reopenQuarter,
  upsertNote,
  updateQuarterModality,
  setManualRite,
  upsertIntensification,
  setAnnualRite,
  closeAnnualRite,
  reopenAnnualRite,
} from "./courseService.js";

import { createStudentInCourse } from "../students/studentService.js";
import StudentForm from "../students/StudentForm.jsx";

import "./CourseDetail.css";

function CourseDetail() {
  const { courseId } = useParams();

  const {
    course,
    students,
    evaluations,
    notes,
    annualRite,
    loading,
    error,
    quarters,
    quarterRite,
    quarterIntensifications,
    updateNoteLocally,
    refreshStudents,
    refreshEvaluations,
    refreshNotes,
    refreshQuarters,
    refreshQuarterRite,
    refreshQuarterIntensifications,
    refreshAnnualRite,
  } = useCourseDetail(courseId);

  const [showStudentForm, setShowStudentForm] = useState(false);
  const [showEvaluationForm, setShowEvaluationForm] = useState(false);
  const [activeTab, setActiveTab] = useState("cuatrimestre-1");
  const [studentSearch, setStudentSearch] = useState("");

  const [selectedEvaluation, setSelectedEvaluation] = useState(null);
  const [deletingEvaluation, setDeletingEvaluation] = useState(false);
  const [deleteEvaluationError, setDeleteEvaluationError] = useState("");

  const [quarterAction, setQuarterAction] = useState(null);
  const [updatingQuarter, setUpdatingQuarter] = useState(false);
  const [quarterError, setQuarterError] = useState("");

  const [pendingIntegrativeEvaluation, setPendingIntegrativeEvaluation] =
    useState(null);
  const [showIntegrativeModalityModal, setShowIntegrativeModalityModal] =
    useState(false);

  const studentSectionRef = useRef(null);

  const isAnnualRiteAvailable = [1, 2].every((quarter) =>
    quarters.some(
      (item) =>
        Number(item.cuatrimestre) === quarter && item.estado === "cerrado",
    ),
  );

  const visibleActiveTab =
    activeTab === "rite-anual" && !isAnnualRiteAvailable
      ? "cuatrimestre-1"
      : activeTab;

  useEffect(() => {
    if (!showStudentForm) return;

    const handleOutsideClick = (event) => {
      if (!studentSectionRef.current?.contains(event.target)) {
        setShowStudentForm(false);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
    };
  }, [showStudentForm]);

  const activeQuarter =
    visibleActiveTab === "cuatrimestre-1"
      ? 1
      : visibleActiveTab === "cuatrimestre-2"
        ? 2
        : null;

  const normalizedSearch = studentSearch
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");

  const filteredStudents = students.filter((student) => {
    const surname = String(student.apellido ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("es");

    return surname.includes(normalizedSearch);
  });

  const activeQuarterState = quarters.find(
    (item) => Number(item.cuatrimestre) === Number(activeQuarter),
  );

  const isQuarterClosed = activeQuarterState?.estado === "cerrado";

  const handleStudentCreated = async (studentData) => {
    await createStudentInCourse(courseId, studentData);
    await refreshStudents();
  };

  const handleEvaluationCreated = async (evaluationData) => {
    if (
      evaluationData.tipo === "integradora" &&
      activeQuarterState?.modalidad_cuatrimestral == null
    ) {
      setPendingIntegrativeEvaluation(evaluationData);
      setShowEvaluationForm(false);
      setShowIntegrativeModalityModal(true);
      return;
    }

    await createEvaluation(courseId, evaluationData);
    await refreshEvaluations();
    setShowEvaluationForm(false);
  };

  const handleIntegrativeModalityConfirm = async (modality) => {
    if (!pendingIntegrativeEvaluation) return;

    await updateQuarterModality(
      courseId,
      pendingIntegrativeEvaluation.cuatrimestre,
      modality,
    );

    await createEvaluation(courseId, pendingIntegrativeEvaluation);

    await Promise.all([refreshQuarters(), refreshEvaluations()]);

    setPendingIntegrativeEvaluation(null);
    setShowIntegrativeModalityModal(false);
  };

  const handleEvaluationDeleted = (evaluation) => {
    setSelectedEvaluation(evaluation);
    setDeleteEvaluationError("");
  };

  const handleDeleteEvaluationConfirm = async () => {
    if (!selectedEvaluation || deletingEvaluation) return;

    setDeletingEvaluation(true);
    setDeleteEvaluationError("");

    try {
      await deleteEvaluation(courseId, selectedEvaluation.id);

      await Promise.all([
        refreshEvaluations(),
        refreshNotes(),
        refreshQuarterRite(),
        refreshQuarters(),
        refreshAnnualRite(),
      ]);

      setSelectedEvaluation(null);
    } catch (err) {
      setDeleteEvaluationError(
        err?.message || "No se pudo eliminar la evaluación.",
      );
    } finally {
      setDeletingEvaluation(false);
    }
  };

  const handleDeleteEvaluationCancel = () => {
    if (deletingEvaluation) return;

    setSelectedEvaluation(null);
    setDeleteEvaluationError("");
  };

  const handleNoteSaved = async (evaluationId, enrollmentId, noteData) => {
    const savedNote = await upsertNote(
      courseId,
      evaluationId,
      enrollmentId,
      noteData,
    );

    updateNoteLocally(savedNote);
    return savedNote;
  };

  const handleManualRiteSaved = async (enrollmentId, status) => {
    await setManualRite(courseId, activeQuarter, enrollmentId, status);
    await refreshQuarterRite();
  };

  const handleIntensificationSaved = async (enrollmentId, grade) => {
    await upsertIntensification(courseId, activeQuarter, enrollmentId, grade);

    await Promise.all([
      refreshQuarterRite(),
      refreshQuarterIntensifications(),
      refreshAnnualRite(),
    ]);
  };

  const handleAnnualRiteSaved = async (enrollmentId, status) => {
    await setAnnualRite(courseId, enrollmentId, status);
    await refreshAnnualRite();
  };

  const handleAnnualRiteClose = async () => {
    await closeAnnualRite(courseId);
    await refreshAnnualRite();
  };

  const handleAnnualRiteReopen = async (reason) => {
    await reopenAnnualRite(courseId, reason);
    await refreshAnnualRite();
  };

  const handleQuarterStatusOpen = () => {
    setQuarterError("");
    setQuarterAction(isQuarterClosed ? "reopen" : "close");
  };

  const handleQuarterStatusCancel = () => {
    if (updatingQuarter) return;

    setQuarterAction(null);
    setQuarterError("");
  };

  const handleQuarterStatusConfirm = async () => {
    if (!quarterAction || updatingQuarter || activeQuarter === null) return;

    setUpdatingQuarter(true);
    setQuarterError("");

    try {
      if (quarterAction === "close") {
        await closeQuarter(courseId, activeQuarter);
      } else {
        await reopenQuarter(courseId, activeQuarter);
      }

      await Promise.all([
        refreshQuarters(),
        refreshQuarterRite(),
        refreshAnnualRite(),
      ]);

      setQuarterAction(null);
    } catch (err) {
      setQuarterError(
        err?.message || "No se pudo actualizar el estado del cuatrimestre.",
      );
    } finally {
      setUpdatingQuarter(false);
    }
  };

  const handleTabChange = (tab) => {
    if (tab === "rite-anual" && !isAnnualRiteAvailable) return;

    setActiveTab(tab);
    setShowEvaluationForm(false);
  };

  if (loading) {
    return <p className="course-detail-status">Cargando curso...</p>;
  }

  if (error) {
    return (
      <div className="course-detail-page">
        <p className="course-detail-alert" role="alert">
          {error}
        </p>
        <Link to="/dashboard">Volver a mis cursos</Link>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="course-detail-page">
        <p className="course-detail-status">No se encontró el curso.</p>
        <Link to="/dashboard">Volver a mis cursos</Link>
      </div>
    );
  }

  const evaluationButton = (
    <button
      type="button"
      className="evaluation-open-button"
      onClick={() => setShowEvaluationForm(true)}
    >
      Nueva evaluación
    </button>
  );

  const quarterStatusButton = (
    <button
      type="button"
      className="evaluation-open-button"
      onClick={handleQuarterStatusOpen}
    >
      {isQuarterClosed ? "Reabrir cuatrimestre" : "Cerrar cuatrimestre"}
    </button>
  );

  return (
    <div className="course-detail-page">
      <Link className="course-detail-back" to="/dashboard">
        ← Mis cursos
      </Link>

      <header className="course-detail-header">
        <div className="course-detail-heading">
          <h1>{course.nombre_curso}</h1>
          <p>
            {course.materia} · {course.escuela}
          </p>
        </div>

        <div className="course-detail-header-actions">
          <span className="course-detail-year">{course.anio_lectivo}</span>
        </div>
      </header>

      {activeQuarter !== null && (
        <section ref={studentSectionRef} className="course-detail-add-student">
          <div className="course-detail-section-header">
            <div className="course-detail-student-summary">
              <h2>Alumnos</h2>
              <span>{students.length} inscriptos</span>
            </div>

            <button
              type="button"
              onClick={() => setShowStudentForm((current) => !current)}
            >
              {showStudentForm ? "Cancelar" : "Agregar alumno"}
            </button>
          </div>

          {showStudentForm && (
            <StudentForm
              onStudentCreated={handleStudentCreated}
              onCancel={() => setShowStudentForm(false)}
            />
          )}
        </section>
      )}

      <section className="course-detail-grades">
        <nav
          className="course-detail-tabs"
          aria-label="Secciones de calificaciones"
        >
          <button
            type="button"
            className={visibleActiveTab === "cuatrimestre-1" ? "active" : ""}
            aria-selected={visibleActiveTab === "cuatrimestre-1"}
            onClick={() => handleTabChange("cuatrimestre-1")}
          >
            1.º cuatrimestre
          </button>

          <button
            type="button"
            className={visibleActiveTab === "cuatrimestre-2" ? "active" : ""}
            aria-selected={visibleActiveTab === "cuatrimestre-2"}
            onClick={() => handleTabChange("cuatrimestre-2")}
          >
            2.º cuatrimestre
          </button>

          {isAnnualRiteAvailable && (
            <button
              type="button"
              className={visibleActiveTab === "rite-anual" ? "active" : ""}
              aria-selected={visibleActiveTab === "rite-anual"}
              onClick={() => handleTabChange("rite-anual")}
            >
              RITE final
            </button>
          )}
        </nav>

        <div className="course-detail-student-filter">
          <label htmlFor="student-surname-filter">
            Buscar alumno por apellido
          </label>

          <div className="course-detail-student-filter-control">
            <input
              id="student-surname-filter"
              type="search"
              value={studentSearch}
              onChange={(event) => setStudentSearch(event.target.value)}
              placeholder="Escribí un apellido..."
              autoComplete="off"
            />

            {studentSearch && (
              <button
                type="button"
                onClick={() => setStudentSearch("")}
                aria-label="Limpiar búsqueda"
              >
                ×
              </button>
            )}
          </div>
        </div>

        {activeQuarter !== null && (
          <>
            {showEvaluationForm && (
              <EvaluationForm
                quarter={activeQuarter}
                onSubmit={handleEvaluationCreated}
                onCancel={() => setShowEvaluationForm(false)}
              />
            )}

            <CourseGradeGrid
              students={filteredStudents}
              hasStudentFilter={Boolean(studentSearch.trim())}
              evaluations={evaluations}
              notes={notes}
              quarter={activeQuarter}
              onDeleteEvaluation={handleEvaluationDeleted}
              onSaveNote={handleNoteSaved}
              onSaveManualRite={handleManualRiteSaved}
              isQuarterClosed={isQuarterClosed}
              intensifications={quarterIntensifications[activeQuarter]}
              onSaveIntensification={handleIntensificationSaved}
              headerAction={
                <>
                  {evaluationButton}
                  {quarterStatusButton}
                </>
              }
              quarters={quarters}
              rite={quarterRite[activeQuarter]}
            />
          </>
        )}

        {visibleActiveTab === "rite-anual" && (
          <AnnualRiteGrid
            annualRite={annualRite}
            studentSearch={studentSearch}
            onSaveManualRite={handleAnnualRiteSaved}
            onCloseAnnualRite={handleAnnualRiteClose}
            onReopenAnnualRite={handleAnnualRiteReopen}
          />
        )}
      </section>

      <DeleteEvaluationModal
        evaluation={selectedEvaluation}
        loading={deletingEvaluation}
        error={deleteEvaluationError}
        onConfirm={handleDeleteEvaluationConfirm}
        onCancel={handleDeleteEvaluationCancel}
      />

      <QuarterStatusModal
        action={quarterAction}
        quarter={activeQuarter}
        loading={updatingQuarter}
        error={quarterError}
        onConfirm={handleQuarterStatusConfirm}
        onCancel={handleQuarterStatusCancel}
      />

      {showIntegrativeModalityModal && (
        <IntegrativeModalityModal
          onConfirm={handleIntegrativeModalityConfirm}
          onCancel={() => {
            setShowIntegrativeModalityModal(false);
            setPendingIntegrativeEvaluation(null);
          }}
        />
      )}
    </div>
  );
}

export default CourseDetail;
