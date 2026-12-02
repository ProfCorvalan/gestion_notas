# ============================================================
# CUATRIMESTRES - ESTADOS, BLOQUEOS Y AUDITORIA
# ============================================================

# 1. REGISTRAR DOCENTES

POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "cuatrimestre.a.{{newUuid}}@example.com",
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
  "email": "cuatrimestre.b.{{newUuid}}@example.com",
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

# ============================================================
# 2. CREAR CURSOS
# ============================================================

POST {{base_url}}/api/cursos
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "escuela": "Escuela Cuatrimestres A",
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
  "escuela": "Escuela Cuatrimestres B",
  "nombre_curso": "6to B",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course_b: jsonpath "$.data.id"

# ============================================================
# 3. ESTADO INICIAL
# ============================================================

GET {{base_url}}/api/cursos/{{course_a}}/cuatrimestres
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data[0].cuatrimestre" == 1
jsonpath "$.data[0].estado" == "abierto"
jsonpath "$.data[1].cuatrimestre" == 2
jsonpath "$.data[1].estado" == "abierto"

# ============================================================
# 4. CREAR ALUMNO, INSCRIPCION Y EVALUACION
# ============================================================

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

POST {{base_url}}/api/students/{{student_a}}/courses/{{course_a}}
Authorization: Bearer {{token_a}}
HTTP 201

POST {{base_url}}/api/cursos/{{course_a}}/evaluaciones
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Evaluación diagnóstica",
  "fecha": "2026-03-15",
  "orden": 1
}
HTTP 201
[Captures]
evaluation_a: jsonpath "$.data.id"

GET {{base_url}}/api/cursos/{{course_a}}/students
Authorization: Bearer {{token_a}}
HTTP 200
[Captures]
enrollment_a: jsonpath "$.data[0].inscripcion_id"

# ============================================================
# 5. CERRAR CUATRIMESTRE
# ============================================================

PATCH {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data.estado" == "cerrado"

# Verificar estado cerrado
GET {{base_url}}/api/cursos/{{course_a}}/cuatrimestres
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data[0].estado" == "cerrado"

# No permitir cerrar nuevamente
PATCH {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token_a}}
HTTP 409

# ============================================================
# 6. BLOQUEAR MODIFICACION DE NOTAS
# ============================================================

PUT {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/inscripciones/{{enrollment_a}}/nota
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 8
}
HTTP 409

# ============================================================
# 7. VALIDAR REAPERTURA
# ============================================================

# Motivo demasiado corto
PATCH {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/reabrir
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "motivo": "No"
}
HTTP 400

# Motivo ausente
PATCH {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/reabrir
Authorization: Bearer {{token_a}}
Content-Type: application/json

{}
HTTP 400

# ============================================================
# 8. REABRIR CUATRIMESTRE
# ============================================================

PATCH {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/reabrir
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "motivo": "Corrección de calificaciones"
}
HTTP 200
[Asserts]
jsonpath "$.data.estado" == "abierto"

# Verificar estado abierto
GET {{base_url}}/api/cursos/{{course_a}}/cuatrimestres
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data[0].estado" == "abierto"

# No permitir reabrir nuevamente
PATCH {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/reabrir
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "motivo": "Otra reapertura de prueba"
}
HTTP 409

# ============================================================
# 9. NOTAS PERMITIDAS DESPUES DE REABRIR
# ============================================================

PUT {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/inscripciones/{{enrollment_a}}/nota
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 8
}
HTTP 200

# ============================================================
# 10. AISLAMIENTO ENTRE DOCENTES
# ============================================================

GET {{base_url}}/api/cursos/{{course_a}}/cuatrimestres
Authorization: Bearer {{token_b}}
HTTP 404

PATCH {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token_b}}
HTTP 404

PATCH {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/reabrir
Authorization: Bearer {{token_b}}
Content-Type: application/json

{
  "motivo": "Intento de reapertura ajena"
}
HTTP 404

# ============================================================
# 11. VALIDACIONES DE PARAMETROS Y AUTENTICACION
# ============================================================

GET {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/3
Authorization: Bearer {{token_a}}
HTTP 404

PATCH {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/3/cerrar
Authorization: Bearer {{token_a}}
HTTP 400

GET {{base_url}}/api/cursos/{{course_a}}/cuatrimestres
HTTP 401
