import { useCallback, useEffect, useState } from "react";
import "./AnnualRiteGrid.css";

const RITE_STATUSES = ["TEA", "TEP", "TED"];

function formatGrade(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  const grade = Number(value);

  if (!Number.isFinite(grade)) return "—";

  return grade.toLocaleString("es-AR", {
    maximumFractionDigits: 2,
  });
}

function AnnualRiteGrid({
  annualRite,
  studentSearch,
  onSaveManualRite,
  onCloseAnnualRite,
  onReopenAnnualRite,
}) {
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [newStatus, setNewStatus] = useState("");
  const [statusAction, setStatusAction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const students = Array.isArray(annualRite?.alumnos) ? annualRite.alumnos : [];

  const annualStatus = annualRite?.estado_registro_anual;
  const isAnnualClosed = annualStatus === "cerrado";
  const isAnnualOpen = annualStatus === "abierto";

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

  const closeModals = useCallback(() => {
    setSelectedStudent(null);
    setNewStatus("");
    setStatusAction(null);
    setError("");
  }, []);

  useEffect(() => {
    if (!selectedStudent && !statusAction) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !loading) {
        closeModals();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedStudent, statusAction, loading, closeModals]);

  const handleManualOpen = (student) => {
    setSelectedStudent(student);
    setNewStatus(student.rite ?? "");
    setError("");
  };

  const handleManualConfirm = async () => {
    if (!selectedStudent || !RITE_STATUSES.includes(newStatus) || loading) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      await onSaveManualRite(selectedStudent.inscripcion_id, newStatus);
      closeModals();
    } catch (err) {
      setError(err?.message || "No se pudo modificar el RITE anual.");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusConfirm = async () => {
    if (!statusAction || loading) return;

    setLoading(true);
    setError("");

    try {
      if (statusAction === "close") {
        await onCloseAnnualRite();
      } else {
        await onReopenAnnualRite();
      }

      closeModals();
    } catch (err) {
      setError(err?.message || "No se pudo actualizar el registro anual.");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusOpen = (action) => {
    setStatusAction(action);
    setError("");
  };

  return (
    <section className="annual-rite-grid">
      <header className="annual-rite-grid-header">
        <div>
          <h2>RITE final</h2>
          <p>
            {students.length} {students.length === 1 ? "alumno" : "alumnos"}
          </p>
        </div>

        <div className="annual-rite-grid-actions">
          <span className="annual-rite-grid-status">
            Registro anual:{" "}
            <strong>
              {annualStatus === "abierto"
                ? "Abierto"
                : annualStatus === "cerrado"
                  ? "Cerrado"
                  : "No disponible"}
            </strong>
          </span>

          {isAnnualOpen && (
            <button
              type="button"
              className="annual-rite-grid-button"
              onClick={() => handleStatusOpen("close")}
            >
              Cerrar registro anual
            </button>
          )}

          {isAnnualClosed && (
            <button
              type="button"
              className="annual-rite-grid-button"
              onClick={() => handleStatusOpen("reopen")}
            >
              Reabrir registro anual
            </button>
          )}
        </div>
      </header>

      {!isAnnualOpen && !isAnnualClosed && (
        <p className="annual-rite-grid-message">
          No se encontró el estado del registro anual.
        </p>
      )}

      <div className="annual-rite-grid-scroll">
        <table className="annual-rite-grid-table">
          <thead>
            <tr>
              <th className="annual-rite-grid-number">N.º</th>
              <th className="annual-rite-grid-student">Alumno</th>
              <th>RITE 1.º cuatrimestre</th>
              <th>RITE 2.º cuatrimestre</th>
              <th>Nota final anual</th>
              <th>RITE anual</th>
              <th>Origen</th>
              {isAnnualOpen && <th>Acciones</th>}
            </tr>
          </thead>

          <tbody>
            {filteredStudents.length === 0 ? (
              <tr>
                <td
                  colSpan={isAnnualOpen ? 8 : 7}
                  className="annual-rite-grid-empty"
                >
                  {students.length === 0
                    ? "Todavía no hay alumnos inscriptos."
                    : "No hay alumnos que coincidan con la búsqueda."}
                </td>
              </tr>
            ) : (
              filteredStudents.map((student, index) => (
                <tr key={student.inscripcion_id}>
                  <td className="annual-rite-grid-number">{index + 1}</td>

                  <td className="annual-rite-grid-student">
                    {student.apellido}, {student.nombre}
                  </td>

                  <td>{student.rite_cuatrimestre_1 ?? "—"}</td>

                  <td>{student.rite_cuatrimestre_2 ?? "—"}</td>

                  <td className="annual-rite-grid-grade">
                    {formatGrade(student.nota_final_anual)}
                  </td>

                  <td>
                    <strong>{student.rite ?? "—"}</strong>
                  </td>

                  <td>
                    {student.origen === "automatico"
                      ? "Automático"
                      : student.origen === "manual"
                        ? "Manual"
                        : "—"}
                  </td>

                  {isAnnualOpen && (
                    <td>
                      <button
                        type="button"
                        className="annual-rite-grid-edit"
                        onClick={() => handleManualOpen(student)}
                      >
                        Modificar
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedStudent && (
        <div
          className="annual-rite-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !loading) {
              closeModals();
            }
          }}
        >
          <section
            className="annual-rite-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="annual-rite-modal-title"
          >
            <header className="annual-rite-modal-header">
              <h2 id="annual-rite-modal-title">Modificar RITE anual</h2>

              <button
                type="button"
                aria-label="Cerrar ventana"
                onClick={closeModals}
                disabled={loading}
              >
                ×
              </button>
            </header>

            <div className="annual-rite-modal-body">
              <p>
                Estado actual:{" "}
                <strong>{selectedStudent.rite ?? "Sin RITE"}</strong>
              </p>

              <label htmlFor="annual-rite-status">Nuevo estado</label>

              <select
                id="annual-rite-status"
                value={newStatus}
                onChange={(event) => setNewStatus(event.target.value)}
                disabled={loading}
              >
                <option value="">Seleccionar estado</option>
                {RITE_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              {error && (
                <p className="annual-rite-modal-error" role="alert">
                  {error}
                </p>
              )}
            </div>

            <footer className="annual-rite-modal-actions">
              <button type="button" onClick={closeModals} disabled={loading}>
                Cancelar
              </button>

              <button
                type="button"
                onClick={handleManualConfirm}
                disabled={loading || !RITE_STATUSES.includes(newStatus)}
              >
                {loading ? "Guardando..." : "Confirmar cambio"}
              </button>
            </footer>
          </section>
        </div>
      )}

      {statusAction && (
        <div
          className="annual-rite-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !loading) {
              closeModals();
            }
          }}
        >
          <section
            className="annual-rite-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="annual-rite-status-title"
          >
            <header className="annual-rite-modal-header">
              <h2 id="annual-rite-status-title">
                {statusAction === "close"
                  ? "Cerrar registro anual"
                  : "Reabrir registro anual"}
              </h2>

              <button
                type="button"
                aria-label="Cerrar ventana"
                onClick={closeModals}
                disabled={loading}
              >
                ×
              </button>
            </header>

            <div className="annual-rite-modal-body">
              <p>
                {statusAction === "close"
                  ? "¿Confirmás el cierre del registro anual? No podrás modificar los RITE individuales mientras permanezca cerrado."
                  : "¿Confirmás la reapertura del registro anual?"}
              </p>

              {error && (
                <p className="annual-rite-modal-error" role="alert">
                  {error}
                </p>
              )}
            </div>

            <footer className="annual-rite-modal-actions">
              <button type="button" onClick={closeModals} disabled={loading}>
                Cancelar
              </button>

              <button
                type="button"
                onClick={handleStatusConfirm}
                disabled={loading}
              >
                {loading
                  ? "Procesando..."
                  : statusAction === "close"
                    ? "Cerrar registro"
                    : "Reabrir registro"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </section>
  );
}

export default AnnualRiteGrid;
