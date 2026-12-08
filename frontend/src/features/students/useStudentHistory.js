import { useEffect, useState } from "react";
import { getStudentHistory } from "./studentService.js";

export function useStudentHistory(studentId) {
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadHistory = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getStudentHistory(studentId);

        if (active) {
          setHistory(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err?.message || "No se pudo cargar el historial del alumno.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadHistory();

    return () => {
      active = false;
    };
  }, [studentId]);

  return {
    history,
    loading,
    error,
  };
}
