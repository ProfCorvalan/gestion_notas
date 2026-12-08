# =========================================================
# 1. CREAR DOS DOCENTES
# =========================================================

POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "enrollment.a.{{newUuid}}@example.com",
  "password": "{{test_password}}"
}
HTTP 201
[Captures]
email_a: jsonpath "$.data.user.email"

POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "{{email_a}}",
  "password": "{{test_password}}"
}
HTTP 200
[Captures]
token_a: jsonpath "$.data.accessToken"

POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "enrollment.b.{{newUuid}}@example.com",
  "password": "{{test_password}}"
}
HTTP 201
[Captures]
email_b: jsonpath "$.data.user.email"

POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "{{email_b}}",
  "password": "{{test_password}}"
}
HTTP 200
[Captures]
token_b: jsonpath "$.data.accessToken"

# =========================================================
# 2. CREAR CURSOS
# =========================================================

POST {{base_url}}/api/cursos
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "escuela": "Escuela de prueba",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course_a: jsonpath "$.data.id"

POST {{base_url}}/api/cursos
Authorization: Bearer {{token_b}}
Content-Type: application/json

{
  "escuela": "Escuela de prueba",
  "nombre_curso": "6to B",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course_b: jsonpath "$.data.id"

# =========================================================
# 3. CREAR ALUMNOS E INSCRIBIRLOS AUTOMÁTICAMENTE
# =========================================================

POST {{base_url}}/api/students/courses/{{course_a}}
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "apellido": "Pérez",
  "nombre": "Juan"
}
HTTP 201
[Captures]
student_a: jsonpath "$.data.id"

POST {{base_url}}/api/students/courses/{{course_b}}
Authorization: Bearer {{token_b}}
Content-Type: application/json

{
  "apellido": "Gómez",
  "nombre": "María"
}
HTTP 201
[Captures]
student_b: jsonpath "$.data.id"

# =========================================================
# 4. CONSULTAR ALUMNOS POR CURSO
# =========================================================

GET {{base_url}}/api/cursos/{{course_a}}/students
Authorization: Bearer {{token_a}}
HTTP 200

GET {{base_url}}/api/cursos/{{course_b}}/students
Authorization: Bearer {{token_b}}
HTTP 200

# =========================================================
# 5. AISLAMIENTO ENTRE DOCENTES
# =========================================================

GET {{base_url}}/api/cursos/{{course_a}}/students
Authorization: Bearer {{token_b}}
HTTP 404

GET {{base_url}}/api/cursos/{{course_b}}/students
Authorization: Bearer {{token_a}}
HTTP 404

# =========================================================
# 6. INTEGRIDAD REFERENCIAL
# =========================================================

DELETE {{base_url}}/api/students/{{student_a}}
Authorization: Bearer {{token_a}}
HTTP 409

DELETE {{base_url}}/api/students/{{student_b}}
Authorization: Bearer {{token_b}}
HTTP 409
