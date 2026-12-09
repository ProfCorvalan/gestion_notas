import { useState } from "react";
import "./Dashboard.css";
import { useCourses } from "./useCourses.js";
import CourseForm from "./CourseForm.jsx";
import DeleteCourseModal from "./DeleteCourseModal.jsx";
import { useNavigate } from "react-router-dom";
import LoadingState from "../../components/LoadingState.jsx";

function Dashboard() {
  const navigate = useNavigate();
  const {
    courses,
    loading,
    error,
    refreshCourses,
    updateCourse,
    deleteCourse,
  } = useCourses();

  const [showForm, setShowForm] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [deletingCourse, setDeletingCourse] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const handleCourseCreated = () => {
    setShowForm(false);
    refreshCourses();
  };

  const handleCourseUpdated = async (id, courseData) => {
    await updateCourse(id, courseData);
    setEditingCourse(null);
  };

  const handleEdit = (course) => {
    setShowForm(false);
    setEditingCourse(course);
  };

  const handleDelete = (course) => {
    setDeleteError("");
    setDeletingCourse(course);
  };

  const handleConfirmDelete = async () => {
    if (!deletingCourse || deleting) return;

    setDeleting(true);
    setDeleteError("");

    try {
      await deleteCourse(deletingCourse.id);
      setDeletingCourse(null);
    } catch (err) {
      setDeleteError(err?.message || "No se pudo eliminar el curso.");
    } finally {
      setDeleting(false);
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingCourse(null);
  };

  const handleCancelDelete = () => {
    if (deleting) return;
    setDeletingCourse(null);
    setDeleteError("");
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <div>
          <h1>Mis cursos</h1>
          <p>
            Seleccioná un curso para gestionar evaluaciones, notas, RITE e
            intensificaciones.
          </p>
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            setEditingCourse(null);
            setShowForm((previous) => !previous);
          }}
        >
          {showForm ? "Cancelar" : "Nuevo curso"}
        </button>
      </div>

      {showForm && (
        <CourseForm
          onCourseCreated={handleCourseCreated}
          onCancel={handleCancel}
        />
      )}

      {editingCourse && (
        <CourseForm
          key={editingCourse.id}
          course={editingCourse}
          onCourseUpdated={handleCourseUpdated}
          onCancel={handleCancel}
        />
      )}

      {loading && <LoadingState message="Cargando cursos..." />}
      {error && (
        <p className="dashboard-alert" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && courses.length === 0 && (
        <p className="dashboard-status">Todavía no tenés cursos registrados.</p>
      )}

      {!loading && !error && courses.length > 0 && (
        <div className="course-table-wrap">
          <table className="course-table">
            <thead>
              <tr>
                <th>Curso</th>
                <th>Materia</th>
                <th>Escuela</th>
                <th>Ciclo</th>
                <th aria-label="Acciones"></th>
              </tr>
            </thead>
            <tbody>
              {courses.map((course) => (
                <tr key={course.id}>
                  <td className="course-name">{course.nombre_curso}</td>
                  <td>{course.materia}</td>
                  <td>{course.escuela}</td>
                  <td className="course-year">{course.anio_lectivo}</td>
                  <td className="course-actions-cell">
                    <div className="course-row-actions">
                      <button
                        type="button"
                        onClick={() => navigate(`/cursos/${course.id}`)}
                      >
                        Abrir
                      </button>
                      <button type="button" onClick={() => handleEdit(course)}>
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => handleDelete(course)}
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <DeleteCourseModal
        key={deletingCourse ? deletingCourse.id : "closed"}
        course={deletingCourse}
        loading={deleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
    </div>
  );
}

export default Dashboard;
