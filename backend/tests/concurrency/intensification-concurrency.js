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

const email = `concurrency-${randomUUID()}@example.com`;

const request = async (
  path,
  { method = "GET", token, body, expectedStatus = 200 } = {},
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

  assert.equal(
    response.status,
    expectedStatus,
    `${method} ${path}: ${response.status} - ${JSON.stringify(data)}`,
  );

  return data;
};

const run = async () => {
  console.log("1. Registrando docente...");

  await request("/api/auth/register", {
    method: "POST",
    body: { email, password: PASSWORD },
    expectedStatus: 201,
  });

  const login = await request("/api/auth/login", {
    method: "POST",
    body: { email, password: PASSWORD },
  });

  const token = login.data.accessToken;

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
    expectedStatus: 201,
  });

  const courseId = courseResponse.data.id;

  console.log("3. Creando alumno e inscripción...");

  const studentResponse = await request("/api/students", {
    method: "POST",
    token,
    body: {
      apellido: "Concurrencia",
      nombre: "Alumno",
    },
    expectedStatus: 201,
  });

  const studentId = studentResponse.data.id;

  await request(`/api/students/${studentId}/courses/${courseId}`, {
    method: "POST",
    token,
    expectedStatus: 201,
  });

  const studentsResponse = await request(`/api/cursos/${courseId}/students`, {
    token,
  });

  const enrollmentId = studentsResponse.data[0].inscripcion_id;

  console.log("4. Creando evaluación y nota...");

  const evaluationResponse = await request(
    `/api/cursos/${courseId}/evaluaciones`,
    {
      method: "POST",
      token,
      body: {
        cuatrimestre: 1,
        titulo: "Evaluación de concurrencia",
        fecha: "2026-03-15",
        orden: 1,
      },
      expectedStatus: 201,
    },
  );

  const evaluationId = evaluationResponse.data.id;

  await request(
    `/api/cursos/${courseId}/evaluaciones/${evaluationId}/inscripciones/${enrollmentId}/nota`,
    {
      method: "PUT",
      token,
      body: {
        estado: "calificada",
        valor: 5,
      },
    },
  );

  console.log("5. Cerrando cuatrimestre...");

  await request(`/api/cursos/${courseId}/cuatrimestres/1/cerrar`, {
    method: "PATCH",
    token,
  });

  console.log("6. Ejecutando dos solicitudes simultáneas...");

  const endpoint = `/api/cursos/${courseId}/cuatrimestres/1/inscripciones/${enrollmentId}/intensificacion`;

  const results = await Promise.all([
    request(endpoint, {
      method: "PUT",
      token,
      body: { nota: 8 },
    }),
    request(endpoint, {
      method: "PUT",
      token,
      body: { nota: 9 },
    }),
  ]);

  assert.equal(results.length, 2);

  console.log("7. Verificando resultado final...");

  const intensifications = await request(
    `/api/cursos/${courseId}/cuatrimestres/1/intensificaciones`,
    { token },
  );

  const matching = intensifications.data.filter(
    (item) => item.inscripcion_id === String(enrollmentId),
  );

  assert.equal(
    matching.length,
    1,
    "Debe existir exactamente una intensificación",
  );

  assert.ok(
    [8, 9].includes(Number(matching[0].nota_intensificacion)),
    "La nota final debe ser una de las dos notas enviadas",
  );

  assert.equal(matching[0].rite, "TEA");
  assert.equal(matching[0].origen, "automatico");

  console.log("Resultado: CORRECTO");
  console.log("Respuestas simultáneas: 2");
  console.log("Intensificaciones registradas: 1");
  console.log("Nota final:", matching[0].nota_intensificacion);
  console.log("RITE:", matching[0].rite);
  console.log("Curso de prueba:", courseId);
};

run().catch((error) => {
  console.error("PRUEBA FALLIDA:", error);
  process.exitCode = 1;
});
