
import { useState } from "react";
import "./Dashboard.css";
import { useCourses } from "./useCourses.js";
import CourseForm from "./CourseForm.jsx";
import DeleteCourseModal from "./DeleteCourseModal.jsx";

function Dashboard() {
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
      setDeleteError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingCourse(null);
  };

  const handleCancelDelete = () => {
    setDeletingCourse(null);
    setDeleteError("");
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <h1>Mis cursos</h1>

        <button
          type="button"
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

      {loading && <p>Cargando cursos...</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && !error && courses.length === 0 && (
        <p>Todavía no tenés cursos registrados.</p>
      )}

      {!loading && !error && courses.length > 0 && (
        <section className="course-list">
          {courses.map((course) => (
            <article className="course-card" key={course.id}>
              <h2>{course.nombre_curso}</h2>
              <p>{course.materia}</p>
              <p>{course.escuela}</p>
              <span>Año lectivo: {course.anio_lectivo}</span>

              <div className="course-card-actions">
                <button type="button" onClick={() => handleEdit(course)}>
                  Editar
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(course)}
                >
                  Eliminar
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      <DeleteCourseModal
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
