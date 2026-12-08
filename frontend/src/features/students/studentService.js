import { apiRequest } from "../../services/api.js";

export async function updateStudent(id, studentData) {
  return apiRequest(`/students/${id}`, {
    method: "PUT",
    body: JSON.stringify(studentData),
  });
}

export async function deleteStudent(id) {
  return apiRequest(`/students/${id}`, {
    method: "DELETE",
  });
}

export async function getStudentHistory(id) {
  const response = await apiRequest(`/students/${id}/history`);

  return response.data;
}

export async function createStudentInCourse(courseId, studentData) {
  return apiRequest(`/students/courses/${courseId}`, {
    method: "POST",
    body: JSON.stringify(studentData),
  });
}
