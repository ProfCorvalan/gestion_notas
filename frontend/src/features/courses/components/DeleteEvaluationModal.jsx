import { useEffect } from "react";
import "./DeleteEvaluationModal.css";

function DeleteEvaluationModal({
  evaluation,
  loading,
  error,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!evaluation) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !loading) {
        onCancel();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [evaluation, loading, onCancel]);

  if (!evaluation) return null;

  return (
    <div
      className="delete-evaluation-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          onCancel();
        }
      }}
    >
      <section
        className="delete-evaluation-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-evaluation-modal-title"
        aria-describedby="delete-evaluation-modal-description"
      >
        <header className="delete-evaluation-modal-header">
          <h2 id="delete-evaluation-modal-title">Eliminar evaluación</h2>

          <button
            type="button"
            className="delete-evaluation-modal-close"
            aria-label="Cerrar ventana"
            onClick={onCancel}
            disabled={loading}
          >
            ×
          </button>
        </header>

        <div className="delete-evaluation-modal-body">
          <p
            id="delete-evaluation-modal-description"
            className="delete-evaluation-modal-lead"
          >
            ¿Estás seguro de que querés eliminar esta evaluación? Esta acción no
            se puede deshacer.
          </p>

          <dl className="delete-evaluation-modal-meta">
            <div>
              <dt>Evaluación</dt>
              <dd>{evaluation.titulo}</dd>
            </div>

            <div>
              <dt>Fecha</dt>
              <dd>{String(evaluation.fecha).slice(0, 10)}</dd>
            </div>

            <div>
              <dt>Cuatrimestre</dt>
              <dd>{evaluation.cuatrimestre}.º</dd>
            </div>
          </dl>

          <p className="delete-evaluation-modal-impact">
            También se eliminarán las calificaciones y, si corresponde, el
            recuperatorio asociado.
          </p>

          {error && (
            <p className="delete-evaluation-modal-error" role="alert">
              {error}
            </p>
          )}
        </div>

        <footer className="delete-evaluation-modal-actions">
          <button
            type="button"
            className="delete-evaluation-modal-cancel"
            onClick={onCancel}
            disabled={loading}
          >
            Cancelar
          </button>

          <button
            type="button"
            className="delete-evaluation-modal-confirm"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Eliminando..." : "Eliminar evaluación"}
          </button>
        </footer>
      </section>
    </div>
  );
}

export default DeleteEvaluationModal;
