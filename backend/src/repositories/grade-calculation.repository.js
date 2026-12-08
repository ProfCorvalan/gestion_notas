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
               WHEN nr.id IS NOT NULL THEN
                 CASE
                   WHEN nr.estado = 'calificada' THEN nr.valor
                   ELSE NULL
                 END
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
               WHEN nr.id IS NOT NULL THEN
                 CASE WHEN nr.estado = 'calificada' THEN 1 END
               WHEN no.estado = 'calificada' THEN 1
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

     LEFT JOIN evaluacion e
       ON e.curso_id = c.id
      AND e.cuatrimestre = ce.cuatrimestre
      AND e.tipo = 'original'

     LEFT JOIN evaluacion er
       ON er.evaluacion_base_id = e.id
      AND er.curso_id = e.curso_id
      AND er.cuatrimestre = e.cuatrimestre

     LEFT JOIN nota no
       ON no.inscripcion_id = ?
      AND no.evaluacion_id = e.id

     LEFT JOIN nota nr
       ON nr.inscripcion_id = ?
      AND nr.evaluacion_id = er.id

     LEFT JOIN evaluacion ei
       ON ei.curso_id = c.id
      AND ei.cuatrimestre = ce.cuatrimestre
      AND ei.tipo = 'integradora'

     LEFT JOIN nota ni
       ON ni.inscripcion_id = ?
      AND ni.evaluacion_id = ei.id

     WHERE c.id = ?
       AND ce.cuatrimestre = ?

     GROUP BY
       ce.curso_id,
       ce.cuatrimestre,
       ce.modalidad_cuatrimestral`,
    [enrollmentId, enrollmentId, enrollmentId, courseId, quarter],
  );

  if (rows.length === 0) {
    return null;
  }

  const {
    modalidad_cuatrimestral: modality,
    suma_ordinaria: ordinarySum,
    cantidad_ordinaria: ordinaryCount,
    nota_integradora: integrativeGrade,
  } = rows[0];

  const count = Number(ordinaryCount);
  const sum = ordinarySum === null ? 0 : Number(ordinarySum);
  const integrative =
    integrativeGrade === null ? null : Number(integrativeGrade);

  const ordinary = count === 0 ? null : sum / count;

  if (modality === "nota_adicional") {
    if (integrative !== null) {
      return Number(((sum + integrative) / (count + 1)).toFixed(2));
    }

    return ordinary === null ? null : Number(ordinary.toFixed(2));
  }

  if (modality === "ponderacion_50" && integrative !== null) {
    if (ordinary === null) {
      return null;
    }

    return Number(((ordinary + integrative) / 2).toFixed(2));
  }

  return ordinary === null ? null : Number(ordinary.toFixed(2));
};
