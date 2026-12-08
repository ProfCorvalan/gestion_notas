import { useEffect } from "react";
import "./DeleteCourseModal.css";

function DeleteCourseModal({ course, loading, error, onConfirm, onCancel }) {
  useEffect(() => {
    if (!course) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !loading) {
        onCancel();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [course, loading, onCancel]);

  if (!course) return null;

  return (
    <div
      className="delete-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          onCancel();
        }
      }}
    >
      <section
        className="delete-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
        aria-describedby="delete-modal-description"
      >
        <header className="delete-modal-header">
          <h2 id="delete-modal-title">Eliminar curso</h2>

          <button
            type="button"
            className="delete-modal-close"
            aria-label="Cerrar ventana"
            onClick={onCancel}
            disabled={loading}
          >
            ×
          </button>
        </header>

        <div className="delete-modal-body">
          <p id="delete-modal-description" className="delete-modal-lead">
            Esta acción eliminará el curso de forma permanente y no se puede
            deshacer.
          </p>

          <dl className="delete-modal-meta">
            <div>
              <dt>Curso</dt>
              <dd>{course.nombre_curso}</dd>
            </div>

            <div>
              <dt>Materia</dt>
              <dd>{course.materia}</dd>
            </div>

            <div>
              <dt>Escuela</dt>
              <dd>{course.escuela}</dd>
            </div>

            <div>
              <dt>Año lectivo</dt>
              <dd className="modal-mono">{course.anio_lectivo}</dd>
            </div>
          </dl>

          <p className="delete-modal-impact">
            Se eliminan las inscripciones a este curso, evaluaciones, notas,
            RITE e intensificaciones. Los alumnos del registro general se
            conservan.
          </p>

          {error && (
            <p className="delete-modal-error" role="alert">
              {error}
            </p>
          )}
        </div>

        <footer className="delete-modal-actions">
          <button
            type="button"
            className="delete-modal-cancel"
            onClick={onCancel}
            disabled={loading}
          >
            Cancelar
          </button>

          <button
            type="button"
            className="delete-modal-confirm"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Eliminando..." : "Eliminar curso"}
          </button>
        </footer>
      </section>
    </div>
  );
}

export default DeleteCourseModal;
