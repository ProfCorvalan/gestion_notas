import { useEffect, useState } from "react";

import "./EvaluationForm.css";

function EvaluationForm({ quarter, onSubmit, onCancel }) {
  const [titulo, setTitulo] = useState("");
  const [tipo, setTipo] = useState("original");
  const [integrativeTitle, setIntegrativeTitle] = useState("Integradora");
  const [fecha, setFecha] = useState(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submitting) {
        onCancel();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [submitting, onCancel]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await onSubmit({
        cuatrimestre: Number(quarter),
        titulo: tipo === "integradora" ? integrativeTitle : titulo.trim(),
        fecha,
        tipo,
      });
    } catch (err) {
      setError(err?.message || "No se pudo crear la evaluación.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="evaluation-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onCancel();
        }
      }}
    >
      <section
        className="evaluation-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="evaluation-modal-title"
      >
        <header className="evaluation-modal-header">
          <h2 id="evaluation-modal-title">Nueva evaluación</h2>

          <button
            type="button"
            className="evaluation-modal-close"
            aria-label="Cerrar ventana"
            onClick={onCancel}
            disabled={submitting}
          >
            ×
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="evaluation-modal-body">
            <p className="evaluation-modal-description">
              {quarter === 1 ? "Primer cuatrimestre" : "Segundo cuatrimestre"}
            </p>

            <div className="evaluation-form-field">
              <label htmlFor="evaluation-type">Tipo de evaluación</label>
              <select
                id="evaluation-type"
                value={tipo}
                onChange={(event) => setTipo(event.target.value)}
                disabled={submitting}
              >
                <option value="original">Evaluación común</option>
                <option value="integradora">Evaluación integradora</option>
              </select>
            </div>

            {tipo === "original" && (
              <div className="evaluation-form-field">
                <label htmlFor="evaluation-title">Título</label>

                <input
                  id="evaluation-title"
                  type="text"
                  value={titulo}
                  onChange={(event) => setTitulo(event.target.value)}
                  maxLength={150}
                  placeholder="Ej.: Polinomios"
                  required
                  disabled={submitting}
                  autoFocus
                />
              </div>
            )}

            {tipo === "integradora" && (
              <div className="evaluation-form-field">
                <label htmlFor="integrative-title">Nombre</label>

                <select
                  id="integrative-title"
                  value={integrativeTitle}
                  onChange={(event) => setIntegrativeTitle(event.target.value)}
                  disabled={submitting}
                >
                  <option value="Integradora">Integradora</option>
                  <option value="Cuatrimestral">Cuatrimestral</option>
                </select>
              </div>
            )}

            <div className="evaluation-form-field">
              <label htmlFor="evaluation-date">Fecha</label>

              <input
                id="evaluation-date"
                type="date"
                value={fecha}
                onChange={(event) => setFecha(event.target.value)}
                required
                disabled={submitting}
                autoFocus={tipo === "integradora"}
              />
            </div>

            {error && (
              <p className="evaluation-modal-error" role="alert">
                {error}
              </p>
            )}
          </div>

          <footer className="evaluation-modal-actions">
            <button
              type="button"
              className="evaluation-modal-cancel"
              onClick={onCancel}
              disabled={submitting}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="evaluation-modal-submit"
              disabled={submitting}
            >
              {submitting ? "Guardando..." : "Guardar evaluación"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default EvaluationForm;
