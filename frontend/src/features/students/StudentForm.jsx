import { useEffect, useRef, useState } from "react";
import "./StudentForm.css";

const NAME_PATTERN = /^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u;

function StudentForm({
  student = null,
  onStudentCreated,
  onStudentUpdated,
  onCancel,
}) {
  const [apellido, setApellido] = useState(student?.apellido ?? "");
  const [nombre, setNombre] = useState(student?.nombre ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const apellidoInputRef = useRef(null);
  const focusAfterSaveRef = useRef(false);

  const isEditing = Boolean(student);

  useEffect(() => {
    if (!loading && focusAfterSaveRef.current) {
      apellidoInputRef.current?.focus();
      focusAfterSaveRef.current = false;
    }
  }, [loading]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    const apellidoLimpio = apellido.trim();
    const nombreLimpio = nombre.trim();

    if (!NAME_PATTERN.test(apellidoLimpio)) {
      setError("El apellido contiene caracteres no permitidos.");
      return;
    }

    if (!NAME_PATTERN.test(nombreLimpio)) {
      setError("El nombre contiene caracteres no permitidos.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const studentData = {
        apellido: apellidoLimpio,
        nombre: nombreLimpio,
      };

      if (isEditing) {
        await onStudentUpdated(student.id, studentData);
      } else {
        await onStudentCreated(studentData);

        setApellido("");
        setNombre("");
        focusAfterSaveRef.current = true;
      }
    } catch (err) {
      setError(
        err?.message ||
          `No se pudo ${isEditing ? "actualizar" : "crear"} el alumno.`,
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="student-form" onSubmit={handleSubmit}>
      <div className="student-form-fields">
        <label>
          Apellido
          <input
            ref={apellidoInputRef}
            type="text"
            value={apellido}
            onChange={(event) => setApellido(event.target.value)}
            maxLength={100}
            required
            disabled={loading}
          />
        </label>

        <label>
          Nombre
          <input
            type="text"
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            maxLength={100}
            required
            disabled={loading}
          />
        </label>
      </div>

      {error && (
        <p className="student-form-error" role="alert">
          {error}
        </p>
      )}

      <div className="student-form-actions">
        <button type="button" onClick={onCancel} disabled={loading}>
          Cancelar
        </button>

        <button type="submit" disabled={loading}>
          {loading
            ? "Guardando..."
            : isEditing
              ? "Guardar cambios"
              : "Guardar alumno"}
        </button>
      </div>
    </form>
  );
}

export default StudentForm;
