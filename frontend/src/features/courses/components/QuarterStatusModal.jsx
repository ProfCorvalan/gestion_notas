import { useEffect } from "react";
import "./QuarterStatusModal.css";

function QuarterStatusModal({
  action,
  quarter,
  loading,
  error,
  onConfirm,
  onCancel,
}) {
  const isOpen = action === "close";
  const title = isOpen ? "Cerrar cuatrimestre" : "Reabrir cuatrimestre";
  const confirmLabel = isOpen ? "Cerrar cuatrimestre" : "Reabrir cuatrimestre";

  useEffect(() => {
    if (!action) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !loading) {
        onCancel();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [action, loading, onCancel]);

  if (!action) return null;

  return (
    <div
      className="quarter-status-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          onCancel();
        }
      }}
    >
      <section
        className="quarter-status-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="quarter-status-modal-title"
        aria-describedby="quarter-status-modal-description"
      >
        <header className="quarter-status-modal-header">
          <h2 id="quarter-status-modal-title">{title}</h2>

          <button
            type="button"
            className="quarter-status-modal-close"
            aria-label="Cerrar ventana"
            onClick={onCancel}
            disabled={loading}
          >
            ×
          </button>
        </header>

        <div className="quarter-status-modal-body">
          <p id="quarter-status-modal-description">
            {isOpen
              ? `¿Confirmás el cierre del ${quarter}.º cuatrimestre?`
              : `¿Confirmás la reapertura del ${quarter}.º cuatrimestre?`}
          </p>

          {error && (
            <p className="quarter-status-modal-error" role="alert">
              {error}
            </p>
          )}
        </div>

        <footer className="quarter-status-modal-actions">
          <button
            type="button"
            className="quarter-status-modal-cancel"
            onClick={onCancel}
            disabled={loading}
          >
            Cancelar
          </button>

          <button
            type="button"
            className="quarter-status-modal-confirm"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Procesando..." : confirmLabel}
          </button>
        </footer>
      </section>
    </div>
  );
}

export default QuarterStatusModal;
