import { Fragment, useEffect, useRef, useState } from "react";
import "./CourseGradeGrid.css";
import ManualRiteModal from "./ManualRiteModal.jsx";

function CourseGradeGrid({
  students,
  evaluations,
  notes,
  quarter,
  quarters,
  rite,
  intensifications,
  onSaveIntensification,
  onDeleteEvaluation,
  onSaveNote,
  onSaveManualRite,
  isQuarterClosed,
  headerAction,
  hasStudentFilter,
}) {
  const [drafts, setDrafts] = useState({});
  const [savingCells, setSavingCells] = useState({});
  const [saveError, setSaveError] = useState("");
  const [manualRiteChange, setManualRiteChange] = useState(null);
  const [manualRiteLoading, setManualRiteLoading] = useState(false);
  const [manualRiteError, setManualRiteError] = useState("");

  const tableRef = useRef(null);
  const scrollRef = useRef(null);

  const quarterEvaluations = evaluations
    .filter((evaluation) => Number(evaluation.cuatrimestre) === Number(quarter))
    .sort((a, b) => Number(a.id) - Number(b.id));

  const originalEvaluations = quarterEvaluations.filter(
    (evaluation) => evaluation.tipo === "original",
  );

  const integrativeEvaluations = quarterEvaluations.filter(
    (evaluation) => evaluation.tipo === "integradora",
  );

  const displayedEvaluations = [
    ...originalEvaluations,
    ...integrativeEvaluations,
  ];

  const quarterState = quarters.find(
    (item) => Number(item.cuatrimestre) === Number(quarter),
  );

  const isClosed = isQuarterClosed ?? quarterState?.estado === "cerrado";

  useEffect(() => {
    if (!isClosed || !scrollRef.current) return;

    requestAnimationFrame(() => {
      const container = scrollRef.current;

      if (!container) return;

      container.scrollTo({
        left: container.scrollWidth,
        behavior: "instant",
      });
    });
  }, [isClosed, rite.length]);

  const notesMap = new Map(
    notes.map((note) => [`${note.inscripcion_id}:${note.evaluacion_id}`, note]),
  );

  const riteMap = new Map(
    rite.map((item) => [String(item.inscripcion_id), item]),
  );

  const intensificationMap = new Map(
    intensifications.map((item) => [String(item.inscripcion_id), item]),
  );

  const formatGrade = (value) => {
    if (value === null || value === undefined) return "—";

    return Number(value).toString().replace(".", ",");
  };

  const getNoteDisplay = (note) => {
    if (!note || note.estado === "sin_nota") return "";
    if (note.estado === "ausente") return "Ausente";

    return Number(note.valor).toString().replace(".", ",");
  };

  const getRecoveryFor = (evaluationId) =>
    quarterEvaluations.find(
      (evaluation) =>
        evaluation.tipo === "recuperatorio" &&
        String(evaluation.evaluacion_base_id) === String(evaluationId),
    );

  const getStudentNote = (student, evaluationId) => {
    const enrollmentId = student.inscripcion_id;

    if (!enrollmentId) return null;

    return notesMap.get(`${enrollmentId}:${evaluationId}`) ?? null;
  };

  const getCellKey = (enrollmentId, evaluationId) =>
    `${enrollmentId}:${evaluationId}`;

  const getInputValue = (enrollmentId, evaluationId, note) => {
    const key = getCellKey(enrollmentId, evaluationId);

    if (Object.hasOwn(drafts, key)) {
      return drafts[key];
    }

    if (note?.estado !== "calificada") return "";

    return Number(note.valor).toString().replace(".", ",");
  };

  const updateDraft = (key, value) => {
    setDrafts((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const removeDraft = (key) => {
    setDrafts((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const handleManualRiteRequest = (student, currentStatus, newStatus) => {
    if (currentStatus === newStatus) return;

    setManualRiteError("");
    setManualRiteChange({
      enrollmentId: student.inscripcion_id,
      apellido: student.apellido,
      nombre: student.nombre,
      currentStatus,
      newStatus,
    });
  };

  const handleManualRiteConfirm = async () => {
    if (!manualRiteChange || manualRiteLoading) return;

    setManualRiteLoading(true);
    setManualRiteError("");

    try {
      await onSaveManualRite(
        manualRiteChange.enrollmentId,
        manualRiteChange.newStatus,
      );

      setManualRiteChange(null);
    } catch (error) {
      setManualRiteError(error?.message || "No se pudo modificar el RITE.");
    } finally {
      setManualRiteLoading(false);
    }
  };

  const handleManualRiteCancel = () => {
    if (manualRiteLoading) return;

    setManualRiteChange(null);
    setManualRiteError("");
  };

  const handleIntensificationBlur = async (
    enrollmentId,
    intensification,
    value,
  ) => {
    const key = `intensification:${enrollmentId}`;
    const normalizedValue = value.trim().replace(",", ".");

    if (!normalizedValue) {
      removeDraft(key);
      return;
    }

    if (!/^(?:[1-9](?:\.\d{0,2})?|10(?:\.0{0,2})?)$/.test(normalizedValue)) {
      setSaveError("Ingresá una nota válida entre 1 y 10.");
      return;
    }

    const numericValue = Number(normalizedValue);

    if (
      intensification?.nota_intensificacion != null &&
      Number(intensification.nota_intensificacion) === numericValue
    ) {
      removeDraft(key);
      return;
    }

    if (savingCells[key]) return;

    setSaveError("");
    setSavingCells((current) => ({ ...current, [key]: true }));

    try {
      await onSaveIntensification(enrollmentId, numericValue);
      removeDraft(key);
    } catch (error) {
      setSaveError(error?.message || "No se pudo guardar la intensificación.");
    } finally {
      setSavingCells((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }
  };

  const handleNoteBlur = async (enrollmentId, evaluationId, note, value) => {
    const key = getCellKey(enrollmentId, evaluationId);
    const normalizedValue = value.trim().replace(",", ".");

    if (!normalizedValue) {
      if (!note || note.estado === "sin_nota") {
        removeDraft(key);
        return;
      }

      setSaveError("");
      setSavingCells((current) => ({ ...current, [key]: true }));

      try {
        await onSaveNote(evaluationId, enrollmentId, {
          estado: "sin_nota",
          valor: null,
        });

        removeDraft(key);
      } catch (error) {
        setSaveError(error?.message || "No se pudo borrar la nota.");
      } finally {
        setSavingCells((current) => {
          const next = { ...current };
          delete next[key];
          return next;
        });
      }

      return;
    }

    if (!/^(?:[1-9](?:\.\d{0,2})?|10(?:\.0{0,2})?)$/.test(normalizedValue)) {
      setSaveError("Ingresá una nota válida entre 1 y 10.");
      return;
    }

    const numericValue = Number(normalizedValue);

    if (note?.estado === "calificada" && Number(note.valor) === numericValue) {
      removeDraft(key);
      return;
    }

    if (savingCells[key]) return;

    setSaveError("");
    setSavingCells((current) => ({ ...current, [key]: true }));

    try {
      await onSaveNote(evaluationId, enrollmentId, {
        estado: "calificada",
        valor: numericValue,
      });

      removeDraft(key);
    } catch (error) {
      setSaveError(error?.message || "No se pudo guardar la nota.");
    } finally {
      setSavingCells((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }
  };

  const handleArrowNavigation = (event) => {
    const directions = {
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
    };

    const direction = directions[event.key];

    if (!direction || !tableRef.current) return;

    event.preventDefault();

    const currentInput = event.currentTarget;
    const row = Number(currentInput.dataset.gradeRow);
    const column = Number(currentInput.dataset.gradeColumn);

    const nextRow = row + direction[0];
    const nextColumn = column + direction[1];

    const nextInput = tableRef.current.querySelector(
      `input[data-grade-row="${nextRow}"][data-grade-column="${nextColumn}"]:not(:disabled)`,
    );

    nextInput?.focus();
    nextInput?.select();
  };

  const renderNoteInput = (
    student,
    evaluation,
    note,
    rowIndex,
    columnIndex,
  ) => {
    const enrollmentId = String(student.inscripcion_id);
    const evaluationId = String(evaluation.id);
    const key = getCellKey(enrollmentId, evaluationId);

    return (
      <input
        type="text"
        inputMode="decimal"
        className="course-grade-grid-input"
        value={getInputValue(enrollmentId, evaluationId, note)}
        placeholder={note?.estado === "ausente" ? "Ausente" : ""}
        disabled={isClosed || savingCells[key]}
        maxLength={5}
        aria-label={`${student.apellido}, ${student.nombre} - ${evaluation.titulo || "Integradora"}`}
        data-grade-cell="true"
        data-grade-row={rowIndex}
        data-grade-column={columnIndex}
        onChange={(event) => {
          updateDraft(key, event.target.value);
          setSaveError("");
        }}
        onBlur={(event) =>
          handleNoteBlur(
            enrollmentId,
            evaluationId,
            note,
            event.currentTarget.value,
          )
        }
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
            return;
          }

          if (event.key === "Escape") {
            event.preventDefault();

            updateDraft(
              key,
              note?.estado === "calificada" ? String(note.valor) : "",
            );

            event.currentTarget.blur();
            return;
          }

          handleArrowNavigation(event);
        }}
      />
    );
  };

  const columnCount =
    2 +
    originalEvaluations.length * 3 +
    integrativeEvaluations.length +
    1 +
    (isClosed ? 2 : 0);

  return (
    <section className="course-grade-grid">
      <div className="course-grade-grid-header">
        <h2>Calificaciones - {quarter === 1 ? "1.º" : "2.º"} cuatrimestre</h2>
        {headerAction}
      </div>

      {saveError && (
        <p className="course-grade-grid-error" role="alert">
          {saveError}
        </p>
      )}

      <div ref={scrollRef} className="course-grade-grid-scroll">
        <table ref={tableRef} className="course-grade-grid-table">
          <thead>
            <tr>
              <th
                rowSpan={2}
                className="course-grade-grid-number-header"
                aria-label="Número de alumno"
              />

              <th rowSpan={2} className="course-grade-grid-student-header">
                Alumno
              </th>

              {displayedEvaluations.map((evaluation) => (
                <th
                  key={evaluation.id}
                  colSpan={evaluation.tipo === "original" ? 3 : 1}
                  rowSpan={evaluation.tipo === "integradora" ? 2 : 1}
                >
                  <div className="course-grade-grid-evaluation-header">
                    <span>{evaluation.titulo || "Integradora"}</span>

                    <button
                      type="button"
                      className="course-grade-grid-delete-button"
                      onClick={() => onDeleteEvaluation(evaluation)}
                      aria-label={`Eliminar evaluación ${evaluation.titulo}`}
                      title="Eliminar evaluación"
                    >
                      ×
                    </button>
                  </div>
                </th>
              ))}

              <th rowSpan={2}>Promedio</th>

              {isClosed && (
                <>
                  <th rowSpan={2}>Intensificación</th>
                  <th rowSpan={2}>RITE</th>
                </>
              )}
            </tr>

            <tr>
              {originalEvaluations.map((evaluation) => (
                <Fragment key={evaluation.id}>
                  <th>Prueba</th>
                  <th>Recuperatorio</th>
                  <th>Nota final</th>
                </Fragment>
              ))}
            </tr>
          </thead>

          <tbody>
            {students.length === 0 ? (
              <tr>
                <td colSpan={columnCount} className="course-grade-grid-empty">
                  {hasStudentFilter
                    ? "No se encontraron alumnos con ese apellido."
                    : "Todavía no hay alumnos inscriptos en este curso."}
                </td>
              </tr>
            ) : (
              students.map((student, rowIndex) => {
                const enrollmentId = String(student.inscripcion_id);
                const studentRite = riteMap.get(enrollmentId);
                let editableColumnIndex = 0;

                return (
                  <tr key={student.inscripcion_id ?? student.id}>
                    <td className="course-grade-grid-number">{rowIndex + 1}</td>

                    <th scope="row" className="course-grade-grid-student">
                      {student.apellido}, {student.nombre}
                    </th>

                    {displayedEvaluations.map((evaluation) => {
                      const note = getStudentNote(student, evaluation.id);

                      if (evaluation.tipo === "integradora") {
                        const input = renderNoteInput(
                          student,
                          evaluation,
                          note,
                          rowIndex,
                          editableColumnIndex,
                        );

                        editableColumnIndex += 1;

                        return (
                          <td
                            key={evaluation.id}
                            className="course-grade-grid-integrative"
                          >
                            {input}
                          </td>
                        );
                      }

                      const recovery = getRecoveryFor(evaluation.id);

                      const recoveryNote = recovery
                        ? getStudentNote(student, recovery.id)
                        : null;

                      // Si no hay registro de recuperatorio, conserva la nota original.
                      // Si existe un registro, respeta su estado.
                      const effectiveNote = recoveryNote?.nota_id
                        ? recoveryNote
                        : note;

                      const originalInput = renderNoteInput(
                        student,
                        evaluation,
                        note,
                        rowIndex,
                        editableColumnIndex,
                      );

                      editableColumnIndex += 1;

                      const recoveryInput = recovery
                        ? renderNoteInput(
                            student,
                            recovery,
                            recoveryNote,
                            rowIndex,
                            editableColumnIndex++,
                          )
                        : null;

                      return (
                        <Fragment key={evaluation.id}>
                          <td>{originalInput}</td>
                          <td>{recoveryInput ?? "—"}</td>
                          <td className="course-grade-grid-effective">
                            {getNoteDisplay(effectiveNote)}
                          </td>
                        </Fragment>
                      );
                    })}

                    <td className="course-grade-grid-average">
                      {formatGrade(studentRite?.promedio)}
                    </td>

                    {isClosed && (
                      <td className="course-grade-grid-intensification">
                        {(() => {
                          const intensification = intensificationMap.get(
                            String(student.inscripcion_id),
                          );

                          const canIntensify =
                            intensification ||
                            ["TEP", "TED"].includes(studentRite?.rite);

                          if (!canIntensify) return "—";

                          const key = `intensification:${student.inscripcion_id}`;

                          return (
                            <input
                              type="text"
                              inputMode="decimal"
                              className="course-grade-grid-input"
                              value={
                                Object.hasOwn(drafts, key)
                                  ? drafts[key]
                                  : intensification?.nota_intensificacion ==
                                      null
                                    ? ""
                                    : String(
                                        intensification.nota_intensificacion,
                                      ).replace(".", ",")
                              }
                              disabled={Boolean(savingCells[key])}
                              maxLength={5}
                              aria-label={`Intensificación de ${student.apellido}, ${student.nombre}`}
                              onChange={(event) => {
                                updateDraft(key, event.target.value);
                                setSaveError("");
                              }}
                              onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                  event.preventDefault();
                                  event.currentTarget.blur();
                                }
                              }}
                              onBlur={(event) =>
                                handleIntensificationBlur(
                                  student.inscripcion_id,
                                  intensification,
                                  event.currentTarget.value,
                                )
                              }
                            />
                          );
                        })()}
                      </td>
                    )}

                    {isClosed && (
                      <td className="course-grade-grid-rite">
                        <select
                          value={studentRite?.rite ?? ""}
                          aria-label={`RITE de ${student.apellido}, ${student.nombre}`}
                          onChange={(event) =>
                            handleManualRiteRequest(
                              student,
                              studentRite?.rite ?? null,
                              event.target.value,
                            )
                          }
                        >
                          <option value="" disabled>
                            —
                          </option>
                          <option value="TEA">TEA</option>
                          <option value="TEP">TEP</option>
                          <option value="TED">TED</option>
                        </select>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        <ManualRiteModal
          change={manualRiteChange}
          loading={manualRiteLoading}
          error={manualRiteError}
          onConfirm={handleManualRiteConfirm}
          onCancel={handleManualRiteCancel}
        />
      </div>
    </section>
  );
}

export default CourseGradeGrid;
