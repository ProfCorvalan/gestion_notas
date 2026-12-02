
import { useEffect } from "react";
import "./DeleteCourseModal.css";

function DeleteCourseModal({ course, loading, error, onConfirm, onCancel }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !loading) {
        onCancel();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [loading, onCancel]);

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
        <div className="delete-modal-icon" aria-hidden="true">
          !
        </div>

        <h2 id="delete-modal-title">Eliminar curso</h2>

        <p id="delete-modal-description">
          ¿Estás seguro de que querés eliminar{" "}
          <strong>{course.nombre_curso}</strong> de{" "}
          <strong>{course.escuela}</strong>?
        </p>

        <p className="delete-modal-warning">
          Se eliminarán también sus alumnos inscriptos, evaluaciones,
          calificaciones, RITE e intensificaciones. Esta acción no se puede
          deshacer.
        </p>

        {error && <p className="delete-modal-error" role="alert">{error}</p>}

        <div className="delete-modal-actions">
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
            {loading ? "Eliminando..." : "Sí, eliminar"}
          </button>
        </div>
      </section>
    </div>
  );
}

export default DeleteCourseModal;
