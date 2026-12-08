import { useEffect, useState } from "react";
import {
  getCourses,
  updateCourse as updateCourseRequest,
  deleteCourse as deleteCourseRequest,
} from "./courseService.js";

export function useCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const refreshCourses = () => {
    setReloadKey((previous) => previous + 1);
  };

  const updateCourse = async (id, courseData) => {
    await updateCourseRequest(id, courseData);
    refreshCourses();
  };

  const deleteCourse = async (id) => {
    await deleteCourseRequest(id);
    refreshCourses();
  };

  useEffect(() => {
    let active = true;

    const loadCourses = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getCourses();

        if (active) {
          setCourses(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (active) {
          setError(err?.message || "No se pudieron cargar los cursos.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadCourses();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  return {
    courses,
    loading,
    error,
    refreshCourses,
    updateCourse,
    deleteCourse,
  };
}
