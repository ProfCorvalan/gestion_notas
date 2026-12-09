import { Link, useParams } from "react-router-dom";
import { useStudentHistory } from "./useStudentHistory.js";
import LoadingState from "../../components/LoadingState.jsx";

import "./StudentHistory.css";

function formatDate(date) {
  if (!date) return "—";

  return new Intl.DateTimeFormat("es-AR").format(new Date(date));
}

function StudentHistory() {
  const { studentId } = useParams();
  const { history, loading, error } = useStudentHistory(studentId);

  if (loading) {
    return <LoadingState message="Cargando historial..." />;
  }

  if (error) {
    return (
      <div className="student-history-page">
        <p className="student-history-alert" role="alert">
          {error}
        </p>
        <Link to="/dashboard">Volver a mis cursos</Link>
      </div>
    );
  }

  if (!history) {
    return <p className="student-history-status">No se encontró el alumno.</p>;
  }

  return (
    <main className="student-history-page">
      <Link className="student-history-back" to="/dashboard">
        ← Mis cursos
      </Link>

      <header className="student-history-header">
        <div>
          <h1>
            {history.apellido}, {history.nombre}
          </h1>
          <p>Historial académico</p>
        </div>
      </header>

      {history.cursos.length === 0 ? (
        <p className="student-history-status">
          El alumno no tiene cursos registrados.
        </p>
      ) : (
        history.cursos.map((course) => (
          <section className="student-history-course" key={course.curso_id}>
            <header className="student-history-course-header">
              <div>
                <h2>{course.nombre_curso}</h2>
                <p>
                  {course.materia} · {course.anio_lectivo}
                </p>
                <p>{course.escuela}</p>
              </div>

              <Link to={`/cursos/${course.curso_id}`}>Ver curso</Link>
            </header>

            <section className="student-history-section">
              <h3>Evaluaciones</h3>

              {course.evaluaciones.length === 0 ? (
                <p className="student-history-status">
                  No hay evaluaciones registradas.
                </p>
              ) : (
                <div className="student-history-table-wrap">
                  <table className="student-history-table">
                    <thead>
                      <tr>
                        <th>Cuatrimestre</th>
                        <th>Evaluación</th>
                        <th>Fecha</th>
                        <th>Tipo</th>
                        <th>Nota</th>
                        <th>Estado</th>
                      </tr>
                    </thead>

                    <tbody>
                      {course.evaluaciones.map((evaluation) => (
                        <tr key={evaluation.evaluacion_id}>
                          <td>{evaluation.cuatrimestre}</td>
                          <td>{evaluation.titulo}</td>
                          <td>{formatDate(evaluation.fecha)}</td>
                          <td>{evaluation.tipo}</td>
                          <td>{evaluation.nota_valor ?? "—"}</td>
                          <td>{evaluation.nota_estado ?? "Sin registrar"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="student-history-section">
              <h3>Cuatrimestres</h3>

              <div className="student-history-quarters">
                {course.cuatrimestres.map((quarter) => (
                  <article
                    className="student-history-quarter"
                    key={quarter.numero}
                  >
                    <h4>{quarter.numero}° cuatrimestre</h4>

                    <p>
                      <strong>Estado:</strong> {quarter.estado ?? "Abierto"}
                    </p>

                    <p>
                      <strong>Cierre:</strong> {formatDate(quarter.cerrado_en)}
                    </p>

                    <p>
                      <strong>RITE:</strong>{" "}
                      {quarter.rite.estado ?? "Sin asignar"}
                    </p>

                    <p>
                      <strong>Origen:</strong> {quarter.rite.origen ?? "—"}
                    </p>

                    <p>
                      <strong>Intensificación:</strong>{" "}
                      {quarter.intensificacion
                        ? quarter.intensificacion.nota
                        : "Sin registrar"}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            <section className="student-history-section">
              <h3>RITE anual</h3>

              {course.rite_anual ? (
                <div className="student-history-annual">
                  <p>
                    <strong>Estado:</strong>{" "}
                    {course.rite_anual.rite_anual_estado ?? "Sin asignar"}
                  </p>
                  <p>
                    <strong>Origen:</strong>{" "}
                    {course.rite_anual.rite_anual_origen ?? "—"}
                  </p>
                  <p>
                    <strong>Registro:</strong>{" "}
                    {course.rite_anual.registro_anual_estado ?? "Abierto"}
                  </p>
                  <p>
                    <strong>Cierre:</strong>{" "}
                    {formatDate(course.rite_anual.registro_anual_cerrado_en)}
                  </p>
                </div>
              ) : (
                <p className="student-history-status">Sin registro anual.</p>
              )}
            </section>
          </section>
        ))
      )}
    </main>
  );
}

export default StudentHistory;
