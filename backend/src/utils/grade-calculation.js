export const calculateAverage = ({
  modality,
  ordinarySum,
  ordinaryCount,
  integrativeGrade,
}) => {
  const count = Number(ordinaryCount);
  const sum = ordinarySum === null ? 0 : Number(ordinarySum);
  const integrative =
    integrativeGrade === null ? null : Number(integrativeGrade);

  const ordinary = count === 0 ? null : sum / count;

  if (modality === "nota_adicional" && integrative !== null) {
    return Number(((sum + integrative) / (count + 1)).toFixed(2));
  }

  if (modality === "ponderacion_50" && integrative !== null) {
    if (ordinary === null) return null;

    return Number(((ordinary + integrative) / 2).toFixed(2));
  }

  return ordinary === null ? null : Number(ordinary.toFixed(2));
};
