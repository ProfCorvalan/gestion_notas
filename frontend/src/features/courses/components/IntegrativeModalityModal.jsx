import { useEffect, useState } from "react";
import "./IntegrativeModalityModal.css";

function IntegrativeModalityModal({ onConfirm, onCancel }) {
  const [modality, setModality] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !saving) {
        onCancel();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [saving, onCancel]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!modality || saving) return;

    setSaving(true);
    setError("");

    try {
      await onConfirm(modality);
    } catch (err) {
      setError(err?.message || "No se pudo configurar la modalidad.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="integrative-modality-overlay">
      <section
        className="integrative-modality-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="integrative-modality-title"
      >
        <header className="integrative-modality-header">
          <h2 id="integrative-modality-title">
            Configurar evaluación integradora
          </h2>
          <p>Esta modalidad se aplicará a los dos cuatrimestres del curso.</p>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="integrative-modality-body">
            <label htmlFor="integrative-modality-select">Modalidad</label>

            <select
              id="integrative-modality-select"
              value={modality}
              onChange={(event) => {
                setModality(event.target.value);
                setError("");
              }}
              disabled={saving}
              required
            >
              <option value="">Seleccionar modalidad</option>
              <option value="nota_adicional">
                Integradora como nota adicional
              </option>
              <option value="ponderacion_50">
                50 % promedio + 50 % integradora
              </option>
            </select>

            {modality === "nota_adicional" && (
              <p>
                La integradora cuenta como una evaluación más en el promedio.
              </p>
            )}

            {modality === "ponderacion_50" && (
              <p>
                El promedio común representa el 50 % y la integradora el otro 50
                %. Hasta calificarla se muestra el promedio común provisional.
              </p>
            )}

            {error && (
              <p className="integrative-modality-error" role="alert">
                {error}
              </p>
            )}
          </div>

          <footer className="integrative-modality-actions">
            <button type="button" onClick={onCancel} disabled={saving}>
              Cancelar
            </button>

            <button type="submit" disabled={!modality || saving}>
              {saving ? "Guardando..." : "Configurar y crear"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default IntegrativeModalityModal;
