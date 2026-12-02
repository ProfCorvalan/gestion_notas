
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

POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "enrollment.b.{{newUuid}}@example.com",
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
# 3. CREAR ALUMNOS
# =========================================================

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

POST {{base_url}}/api/students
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
# 4. INSCRIPCIÓN
# =========================================================

POST {{base_url}}/api/students/{{student_a}}/courses/{{course_a}}
Authorization: Bearer {{token_a}}
HTTP 201

# Inscripción duplicada
POST {{base_url}}/api/students/{{student_a}}/courses/{{course_a}}
Authorization: Bearer {{token_a}}
HTTP 409

# =========================================================
# 5. CONSULTAS
# =========================================================

GET {{base_url}}/api/students/{{student_a}}/courses
Authorization: Bearer {{token_a}}
HTTP 200

GET {{base_url}}/api/cursos/{{course_a}}/students
Authorization: Bearer {{token_a}}
HTTP 200

# =========================================================
# 6. AISLAMIENTO ENTRE DOCENTES
# =========================================================

# Alumno A en curso B
POST {{base_url}}/api/students/{{student_a}}/courses/{{course_b}}
Authorization: Bearer {{token_a}}
HTTP 404

# Alumno B en curso A
POST {{base_url}}/api/students/{{student_b}}/courses/{{course_a}}
Authorization: Bearer {{token_b}}
HTTP 404

# Consultar cursos del alumno A como docente B
GET {{base_url}}/api/students/{{student_a}}/courses
Authorization: Bearer {{token_b}}
HTTP 404

# Consultar alumnos del curso A como docente B
GET {{base_url}}/api/cursos/{{course_a}}/students
Authorization: Bearer {{token_b}}
HTTP 404

# =========================================================
# 7. INTEGRIDAD REFERENCIAL
# =========================================================

# No se puede eliminar un alumno inscripto
DELETE {{base_url}}/api/students/{{student_a}}
Authorization: Bearer {{token_a}}
HTTP 409

# Eliminar inscripción
DELETE {{base_url}}/api/students/{{student_a}}/courses/{{course_a}}
Authorization: Bearer {{token_a}}
HTTP 200

# Ahora sí se puede eliminar el alumno
DELETE {{base_url}}/api/students/{{student_a}}
Authorization: Bearer {{token_a}}
HTTP 200
