
# 1. Crear docente A
POST {{base_url}}/api/auth/register
Content-Type: application/json
{
  "email": "delete-a-{{newUuid}}@example.com",
  "password": "{{test_password}}"
}
HTTP 201
[Captures]
email_a: jsonpath "$.data.email"

POST {{base_url}}/api/auth/login
Content-Type: application/json
{
  "email": "{{email_a}}",
  "password": "{{test_password}}"
}
HTTP 200
[Captures]
token_a: jsonpath "$.data.accessToken"

# 2. Crear docente B
POST {{base_url}}/api/auth/register
Content-Type: application/json
{
  "email": "delete-b-{{newUuid}}@example.com",
  "password": "{{test_password}}"
}
HTTP 201
[Captures]
email_b: jsonpath "$.data.email"

POST {{base_url}}/api/auth/login
Content-Type: application/json
{
  "email": "{{email_b}}",
  "password": "{{test_password}}"
}
HTTP 200
[Captures]
token_b: jsonpath "$.data.accessToken"

# 3. Crear curso de A
POST {{base_url}}/api/cursos
Authorization: Bearer {{token_a}}
Content-Type: application/json
{
  "escuela": "Escuela eliminación A",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course_a: jsonpath "$.data.id"

# 4. Crear alumno de A
POST {{base_url}}/api/students
Authorization: Bearer {{token_a}}
Content-Type: application/json
{
  "apellido": "Pérez",
  "nombre": "Juan"
}
HTTP 201
[Captures]
student_a: jsonpath "$.data.id"

# 5. Inscribir alumno
POST {{base_url}}/api/students/{{student_a}}/courses/{{course_a}}
Authorization: Bearer {{token_a}}
HTTP 201

# 6. Crear evaluación
POST {{base_url}}/api/cursos/{{course_a}}/evaluaciones
Authorization: Bearer {{token_a}}
Content-Type: application/json
{
  "cuatrimestre": 1,
  "titulo": "Evaluación para borrado",
  "fecha": "2026-03-15",
  "orden": 1
}
HTTP 201
[Captures]
evaluation_a: jsonpath "$.data.id"

# 7. Obtener inscripción
GET {{base_url}}/api/cursos/{{course_a}}/students
Authorization: Bearer {{token_a}}
HTTP 200
[Captures]
enrollment_a: jsonpath "$.data[0].inscripcion_id"

# 8. Crear nota
PUT {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/inscripciones/{{enrollment_a}}/nota
Authorization: Bearer {{token_a}}
Content-Type: application/json
{
  "estado": "calificada",
  "valor": 8
}
HTTP 200

# 8.1. Asignar RITE manual
PUT {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/inscripciones/{{enrollment_a}}/rite
Authorization: Bearer {{token_a}}
Content-Type: application/json
{
  "estado": "TEP"
}
HTTP 200

# 8.2. Cerrar cuatrimestre
PATCH {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token_a}}
HTTP 200

# 8.3. Registrar intensificación
PUT {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/inscripciones/{{enrollment_a}}/intensificacion
Authorization: Bearer {{token_a}}
Content-Type: application/json
{
  "nota": 6
}
HTTP 200

# 8.4. Verificar intensificación
GET {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/intensificaciones
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data" count == 1

# 9. Crear curso de B
POST {{base_url}}/api/cursos
Authorization: Bearer {{token_b}}
Content-Type: application/json
{
  "escuela": "Escuela conservación B",
  "nombre_curso": "5to B",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course_b: jsonpath "$.data.id"

# RITE anual y auditorías

PUT {{base_url}}/api/cursos/{{course_a}}/inscripciones/{{enrollment_a}}/rite-anual
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "TEA"
}
HTTP 200

PATCH {{base_url}}/api/cursos/{{course_a}}/rite-anual/cerrar
Authorization: Bearer {{token_a}}
HTTP 200

PATCH {{base_url}}/api/cursos/{{course_a}}/rite-anual/reabrir
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "motivo": "Prueba de eliminación completa de cuenta"
}
HTTP 200

# 10. Eliminar cuenta A
DELETE {{base_url}}/api/auth/me
Authorization: Bearer {{token_a}}
Content-Type: application/json
{
  "password": "{{test_password}}"
}
HTTP 200
[Asserts]
jsonpath "$.status" == "success"

# 11. El token de A debe quedar invalidado
GET {{base_url}}/api/auth/me
Authorization: Bearer {{token_a}}
HTTP 401

# 12. B debe conservar su cuenta
GET {{base_url}}/api/auth/me
Authorization: Bearer {{token_b}}
HTTP 200
[Asserts]
jsonpath "$.data.user.email" == "{{email_b}}"

# 13. B debe conservar su curso
GET {{base_url}}/api/cursos/{{course_b}}
Authorization: Bearer {{token_b}}
HTTP 200
[Asserts]
jsonpath "$.data.id" == "{{course_b}}"
