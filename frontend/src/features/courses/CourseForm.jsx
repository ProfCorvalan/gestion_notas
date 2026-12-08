import "./CourseForm.css";
import { useState } from "react";
import { createCourse } from "./courseService.js";

function CourseForm({ course, onCourseCreated, onCancel, onCourseUpdated }) {
  const [formData, setFormData] = useState({
    escuela: course?.escuela ?? "",
    nombre_curso: course?.nombre_curso ?? "",
    materia: course?.materia ?? "",
    anio_lectivo: course?.anio_lectivo ?? new Date().getFullYear(),
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]:
        name === "anio_lectivo" ? (value === "" ? "" : Number(value)) : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const year = Number(formData.anio_lectivo);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      setError("El año lectivo debe ser un número entero entre 2000 y 2100.");
      return;
    }

    const payload = {
      escuela: formData.escuela.trim(),
      nombre_curso: formData.nombre_curso.trim(),
      materia: formData.materia.trim(),
      anio_lectivo: year,
    };

    setLoading(true);

    try {
      if (course) {
        if (!onCourseUpdated) {
          throw new Error("No se definió la acción para actualizar el curso.");
        }
        await onCourseUpdated(course.id, payload);
      } else {
        await createCourse(payload);
        onCourseCreated?.();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="course-form" onSubmit={handleSubmit}>
      <div className="course-form-grid">
        <div className="form-group">
          <label htmlFor="escuela">Escuela</label>
          <input
            id="escuela"
            name="escuela"
            value={formData.escuela}
            onChange={handleChange}
            maxLength={150}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="nombre_curso">Nombre del curso</label>
          <input
            id="nombre_curso"
            name="nombre_curso"
            value={formData.nombre_curso}
            onChange={handleChange}
            maxLength={80}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="materia">Materia</label>
          <input
            id="materia"
            name="materia"
            value={formData.materia}
            onChange={handleChange}
            maxLength={120}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="anio_lectivo">Año lectivo</label>
          <input
            id="anio_lectivo"
            name="anio_lectivo"
            type="number"
            min={2000}
            max={2100}
            value={formData.anio_lectivo}
            onChange={handleChange}
            required
          />
        </div>
      </div>

      {error && <p role="alert">{error}</p>}

      <div className="course-form-actions">
        <button type="submit" disabled={loading}>
          {loading
            ? "Guardando..."
            : course
              ? "Guardar cambios"
              : "Guardar curso"}
        </button>

        <button type="button" onClick={onCancel} disabled={loading}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

export default CourseForm;
