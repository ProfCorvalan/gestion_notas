
# ============================================================
# NOTAS - CRUD Y AISLAMIENTO ENTRE DOCENTES
# ============================================================

# ============================================================
# 1. CREAR DOS DOCENTES
# ============================================================

POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "notes.crud.a.{{newUuid}}@example.com",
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
  "email": "notes.crud.b.{{newUuid}}@example.com",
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

# ============================================================
# 2. CREAR CURSOS
# ============================================================

POST {{base_url}}/api/cursos
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "escuela": "Escuela Notas A",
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
  "escuela": "Escuela Notas B",
  "nombre_curso": "6to B",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course_b: jsonpath "$.data.id"

# ============================================================
# 3. CREAR ALUMNOS E INSCRIPCIONES
# ============================================================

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

# Capturar inscripción de A
GET {{base_url}}/api/cursos/{{course_a}}/students
Authorization: Bearer {{token_a}}
HTTP 200
[Captures]
enrollment_a: jsonpath "$.data[0].inscripcion_id"

# Capturar inscripción de B
GET {{base_url}}/api/cursos/{{course_b}}/students
Authorization: Bearer {{token_b}}
HTTP 200
[Captures]
enrollment_b: jsonpath "$.data[0].inscripcion_id"

# ============================================================
# 4. CREAR EVALUACIONES
# ============================================================

POST {{base_url}}/api/cursos/{{course_a}}/evaluaciones
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Evaluación de prueba A",
  "fecha": "2026-03-15",
  "orden": 1
}
HTTP 201
[Captures]
evaluation_a: jsonpath "$.data.id"

POST {{base_url}}/api/cursos/{{course_b}}/evaluaciones
Authorization: Bearer {{token_b}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Evaluación de prueba B",
  "fecha": "2026-03-15",
  "orden": 1
}
HTTP 201
[Captures]
evaluation_b: jsonpath "$.data.id"

# ============================================================
# 5. CONSULTAR NOTAS SIN CALIFICAR
# ============================================================

GET {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/notas
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data" count == 1
jsonpath "$.data[0].alumno_id" == "{{student_a}}"
jsonpath "$.data[0].estado" == "sin_nota"
jsonpath "$.data[0].valor" == null
jsonpath "$.data[0].nota_id" == null

# ============================================================
# 6. CREAR NOTA
# ============================================================

PUT {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/inscripciones/{{enrollment_a}}/nota
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 8
}
HTTP 200
[Captures]
note_id: jsonpath "$.data.id"

# Consultar nota creada
GET {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/notas
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data" count == 1
jsonpath "$.data[0].estado" == "calificada"
jsonpath "$.data[0].nota_id" == "{{note_id}}"

# ============================================================
# 7. ACTUALIZAR NOTA EXISTENTE
# ============================================================

PUT {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/inscripciones/{{enrollment_a}}/nota
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 9.50
}
HTTP 200
[Asserts]
jsonpath "$.data.id" == "{{note_id}}"

# ============================================================
# 8. CAMBIAR ESTADO DE LA NOTA
# ============================================================

# Marcar como ausente
PUT {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/inscripciones/{{enrollment_a}}/nota
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "ausente"
}
HTTP 200
[Asserts]
jsonpath "$.data.id" == "{{note_id}}"

# Verificar estado ausente
GET {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/notas
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data[0].estado" == "ausente"
jsonpath "$.data[0].valor" == null

# Volver a sin nota
PUT {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/inscripciones/{{enrollment_a}}/nota
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "sin_nota"
}
HTTP 200
[Asserts]
jsonpath "$.data.id" == "{{note_id}}"

# ============================================================
# 9. AISLAMIENTO ENTRE DOCENTES
# ============================================================

# B no puede consultar notas del curso A
GET {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/notas
Authorization: Bearer {{token_b}}
HTTP 404

# B no puede modificar notas del curso A
PUT {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/inscripciones/{{enrollment_a}}/nota
Authorization: Bearer {{token_b}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 10
}
HTTP 404

# A no puede consultar evaluación B dentro de su curso
GET {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_b}}/notas
Authorization: Bearer {{token_a}}
HTTP 404

# A no puede modificar usando una inscripción de otro curso
PUT {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/inscripciones/{{enrollment_b}}/nota
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 7
}
HTTP 404

# B no puede consultar notas del curso A aunque conozca sus IDs
GET {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/notas
Authorization: Bearer {{token_b}}
HTTP 404

# ============================================================
# 10. VERIFICAR QUE LOS INTENTOS AJENOS NO MODIFICARON LA NOTA
# ============================================================

GET {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/notas
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data[0].estado" == "sin_nota"
jsonpath "$.data[0].nota_id" == "{{note_id}}"

# ============================================================
# 11. ELIMINAR EVALUACIÓN CON NOTAS ASOCIADAS
# ============================================================

DELETE {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}
Authorization: Bearer {{token_a}}
HTTP 200

# Verificar que la evaluación ya no existe
GET {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}
Authorization: Bearer {{token_a}}
HTTP 404
