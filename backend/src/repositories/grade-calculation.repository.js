import { calculateAverage } from "../utils/grade-calculation.js";

const mapAverage = (row) => {
  if (!row) return null;

  return calculateAverage({
    modality: row.modalidad_cuatrimestral,
    ordinarySum: row.suma_ordinaria,
    ordinaryCount: row.cantidad_ordinaria,
    integrativeGrade: row.nota_integradora,
  });
};

// Calcula el promedio de una inscripción.
export const calculateStudentAverage = async (
  connection,
  courseId,
  quarter,
  enrollmentId,
) => {
  const [rows] = await connection.execute(
    `SELECT
       ce.modalidad_cuatrimestral,

       SUM(
         CASE
           WHEN e.tipo = 'original' THEN
             CASE
               WHEN nr.estado = 'calificada' THEN nr.valor
               WHEN no.estado = 'calificada' THEN no.valor
               ELSE NULL
             END
           ELSE NULL
         END
       ) AS suma_ordinaria,

       COUNT(
         CASE
           WHEN e.tipo = 'original' THEN
             CASE
               WHEN nr.estado = 'calificada' THEN 1
               WHEN no.estado = 'calificada' THEN 1
               ELSE NULL
             END
         END
       ) AS cantidad_ordinaria,

       MAX(
         CASE
           WHEN ei.id IS NOT NULL
             AND ni.estado = 'calificada'
           THEN ni.valor
           ELSE NULL
         END
       ) AS nota_integradora

     FROM cuatrimestre_estado ce

     INNER JOIN curso c
       ON c.id = ce.curso_id

     INNER JOIN inscripcion i
       ON i.id = ?
      AND i.curso_id = c.id

     LEFT JOIN evaluacion e
       ON e.curso_id = c.id
      AND e.cuatrimestre = ce.cuatrimestre
      AND e.tipo = 'original'

     LEFT JOIN evaluacion er
       ON er.evaluacion_base_id = e.id
      AND er.curso_id = e.curso_id
      AND er.cuatrimestre = e.cuatrimestre

     LEFT JOIN nota no
       ON no.inscripcion_id = i.id
      AND no.evaluacion_id = e.id

     LEFT JOIN nota nr
       ON nr.inscripcion_id = i.id
      AND nr.evaluacion_id = er.id

     LEFT JOIN evaluacion ei
       ON ei.curso_id = c.id
      AND ei.cuatrimestre = ce.cuatrimestre
      AND ei.tipo = 'integradora'

     LEFT JOIN nota ni
       ON ni.inscripcion_id = i.id
      AND ni.evaluacion_id = ei.id

     WHERE c.id = ?
       AND ce.cuatrimestre = ?

     GROUP BY
       ce.curso_id,
       ce.cuatrimestre,
       ce.modalidad_cuatrimestral`,
    [enrollmentId, courseId, quarter],
  );

  return mapAverage(rows[0]);
};

// Calcula los promedios de todas las inscripciones del curso
// con una única consulta.
export const calculateCourseAverages = async (
  connection,
  courseId,
  quarter,
) => {
  const [rows] = await connection.execute(
    `SELECT
       i.id AS inscripcion_id,
       ce.modalidad_cuatrimestral,

       SUM(
         CASE
           WHEN e.tipo = 'original' THEN
             CASE
               WHEN nr.estado = 'calificada' THEN nr.valor
               WHEN no.estado = 'calificada' THEN no.valor
               ELSE NULL
             END
           ELSE NULL
         END
       ) AS suma_ordinaria,

       COUNT(
         CASE
           WHEN e.tipo = 'original' THEN
             CASE
               WHEN nr.estado = 'calificada' THEN 1
               WHEN no.estado = 'calificada' THEN 1
               ELSE NULL
             END
         END
       ) AS cantidad_ordinaria,

       MAX(
         CASE
           WHEN ei.id IS NOT NULL
             AND ni.estado = 'calificada'
           THEN ni.valor
           ELSE NULL
         END
       ) AS nota_integradora

     FROM cuatrimestre_estado ce

     INNER JOIN curso c
       ON c.id = ce.curso_id

     INNER JOIN inscripcion i
       ON i.curso_id = c.id

     LEFT JOIN evaluacion e
       ON e.curso_id = c.id
      AND e.cuatrimestre = ce.cuatrimestre
      AND e.tipo = 'original'

     LEFT JOIN evaluacion er
       ON er.evaluacion_base_id = e.id
      AND er.curso_id = e.curso_id
      AND er.cuatrimestre = e.cuatrimestre

     LEFT JOIN nota no
       ON no.inscripcion_id = i.id
      AND no.evaluacion_id = e.id

     LEFT JOIN nota nr
       ON nr.inscripcion_id = i.id
      AND nr.evaluacion_id = er.id

     LEFT JOIN evaluacion ei
       ON ei.curso_id = c.id
      AND ei.cuatrimestre = ce.cuatrimestre
      AND ei.tipo = 'integradora'

     LEFT JOIN nota ni
       ON ni.inscripcion_id = i.id
      AND ni.evaluacion_id = ei.id

     WHERE c.id = ?
       AND ce.cuatrimestre = ?

     GROUP BY
       i.id,
       ce.modalidad_cuatrimestral`,
    [courseId, quarter],
  );

  return new Map(
    rows.map((row) => [String(row.inscripcion_id), mapAverage(row)]),
  );
};
