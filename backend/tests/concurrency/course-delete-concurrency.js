import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import dotenv from "dotenv";

const variables = dotenv.parse(
  readFileSync("tests/hurl/variables.env", "utf8"),
);

const BASE_URL = variables.base_url;
const PASSWORD = variables.test_password;

assert.ok(BASE_URL, "Falta base_url en variables.env");
assert.ok(PASSWORD, "Falta test_password en variables.env");

const email = `delete-concurrency-${randomUUID()}@example.com`;

const request = async (
  path,
  { method = "GET", token, body, expectedStatus } = {},
) => {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const data = await response.json();

  if (expectedStatus && !expectedStatus.includes(response.status)) {
    throw new Error(
      `${method} ${path}: ${response.status} - ${JSON.stringify(data)}`,
    );
  }

  return { status: response.status, data };
};

const run = async () => {
  console.log("1. Registrando docente...");

  await request("/api/auth/register", {
    method: "POST",
    body: { email, password: PASSWORD },
    expectedStatus: [201],
  });

  const login = await request("/api/auth/login", {
    method: "POST",
    body: { email, password: PASSWORD },
    expectedStatus: [200],
  });

  const token = login.data.data.accessToken;

  console.log("2. Creando curso...");

  const courseResponse = await request("/api/cursos", {
    method: "POST",
    token,
    body: {
      escuela: "Escuela Concurrencia",
      nombre_curso: "6to A",
      materia: "Matemática",
      anio_lectivo: 2026,
    },
    expectedStatus: [201],
  });

  const courseId = courseResponse.data.data.id;

  console.log("3. Creando alumno e inscripción...");

  const studentResponse = await request("/api/students", {
    method: "POST",
    token,
    body: {
      apellido: "Concurrencia",
      nombre: "Alumno",
    },
    expectedStatus: [201],
  });

  const studentId = studentResponse.data.data.id;

  await request(`/api/students/${studentId}/courses/${courseId}`, {
    method: "POST",
    token,
    expectedStatus: [201],
  });

  const studentsResponse = await request(`/api/cursos/${courseId}/students`, {
    token,
    expectedStatus: [200],
  });

  const enrollmentId = studentsResponse.data.data[0].inscripcion_id;

  console.log("4. Ejecutando asignación anual y eliminación simultáneas...");

  const assignmentPath = `/api/cursos/${courseId}/inscripciones/${enrollmentId}/rite-anual`;

  const deletionPath = `/api/cursos/${courseId}`;

  const [assignment, deletion] = await Promise.all([
    request(assignmentPath, {
      method: "PUT",
      token,
      body: { estado: "TEA" },
      expectedStatus: [200, 404, 409],
    }),
    request(deletionPath, {
      method: "DELETE",
      token,
      expectedStatus: [200],
    }),
  ]);

  assert.equal(deletion.status, 200);

  assert.ok(
    [200, 404, 409].includes(assignment.status),
    `Estado inesperado en asignación anual: ${assignment.status}`,
  );

  console.log("5. Verificando que el curso fue eliminado...");

  const courseCheck = await request(`/api/cursos/${courseId}`, {
    token,
    expectedStatus: [404],
  });

  assert.equal(courseCheck.status, 404);

  console.log("Resultado: CORRECTO");
  console.log("Curso eliminado:", courseId);
  console.log("Respuesta asignación anual:", assignment.status);
  console.log("Respuesta eliminación:", deletion.status);
};

run().catch((error) => {
  console.error("PRUEBA FALLIDA:", error);
  process.exitCode = 1;
});
