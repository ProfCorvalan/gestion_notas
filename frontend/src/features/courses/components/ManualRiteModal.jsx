import { useEffect } from "react";
import "./ManualRiteModal.css";

function ManualRiteModal({ change, loading, error, onConfirm, onCancel }) {
  useEffect(() => {
    if (!change) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !loading) {
        onCancel();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [change, loading, onCancel]);

  if (!change) return null;

  return (
    <div
      className="manual-rite-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          onCancel();
        }
      }}
    >
      <section
        className="manual-rite-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="manual-rite-modal-title"
        aria-describedby="manual-rite-modal-description"
      >
        <header className="manual-rite-modal-header">
          <h2 id="manual-rite-modal-title">Modificar RITE</h2>

          <button
            type="button"
            className="manual-rite-modal-close"
            aria-label="Cerrar ventana"
            onClick={onCancel}
            disabled={loading}
          >
            ×
          </button>
        </header>

        <div className="manual-rite-modal-body">
          <p id="manual-rite-modal-description">
            ¿Confirmás el cambio manual del RITE? El nuevo estado reemplazará al
            actual.
          </p>

          <dl className="manual-rite-modal-meta">
            <div>
              <dt>Alumno</dt>
              <dd>
                {change.apellido}, {change.nombre}
              </dd>
            </div>

            <div>
              <dt>Estado actual</dt>
              <dd>{change.currentStatus ?? "Sin RITE"}</dd>
            </div>

            <div>
              <dt>Nuevo estado</dt>
              <dd>{change.newStatus}</dd>
            </div>
          </dl>

          {error && (
            <p className="manual-rite-modal-error" role="alert">
              {error}
            </p>
          )}
        </div>

        <footer className="manual-rite-modal-actions">
          <button
            type="button"
            className="manual-rite-modal-cancel"
            onClick={onCancel}
            disabled={loading}
          >
            Cancelar
          </button>

          <button
            type="button"
            className="manual-rite-modal-confirm"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Guardando..." : "Confirmar cambio"}
          </button>
        </footer>
      </section>
    </div>
  );
}

export default ManualRiteModal;
