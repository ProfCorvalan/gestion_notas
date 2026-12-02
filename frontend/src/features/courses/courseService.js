import { apiRequest } from "../../services/api.js";

export async function getCourses() {
  const response = await apiRequest("/cursos");

  return response.data;
}

export async function createCourse(courseData) {
  return apiRequest("/cursos", {
    method: "POST",
    body: JSON.stringify(courseData),
  });
}

export async function updateCourse(id, courseData) {
  return apiRequest(`/cursos/${id}`, {
    method: "PUT",
    body: JSON.stringify(courseData),
  });
}

export async function deleteCourse(id) {
  return apiRequest(`/cursos/${id}`, {
    method: "DELETE",
  });
}
