# ============================================================
# EVALUACIONES - CRUD Y AISLAMIENTO ENTRE DOCENTES
# ============================================================

# DOCENTE A: registro y login
POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "evaluaciones.a-{{run_id}}@example.com",
  "password": "HurlTest123!"
}
HTTP 201

POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "evaluaciones.a-{{run_id}}@example.com",
  "password": "HurlTest123!"
}
HTTP 200
[Captures]
token_a: jsonpath "$.data.accessToken"

# DOCENTE B: registro y login
POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "evaluaciones.b-{{run_id}}@example.com",
  "password": "HurlTest123!"
}
HTTP 201

POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "evaluaciones.b-{{run_id}}@example.com",
  "password": "HurlTest123!"
}
HTTP 200
[Captures]
token_b: jsonpath "$.data.accessToken"

# DOCENTE A: crear curso
POST {{base_url}}/api/cursos
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "escuela": "Escuela Evaluaciones A",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course_a: jsonpath "$.data.id"

# DOCENTE B: crear curso
POST {{base_url}}/api/cursos
Authorization: Bearer {{token_b}}
Content-Type: application/json

{
  "escuela": "Escuela Evaluaciones B",
  "nombre_curso": "6to B",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course_b: jsonpath "$.data.id"

# B: no puede consultar el curso de A
GET {{base_url}}/api/cursos/{{course_a}}
Authorization: Bearer {{token_b}}
HTTP 404

# B: no puede modificar el curso de A
PUT {{base_url}}/api/cursos/{{course_a}}
Authorization: Bearer {{token_b}}
Content-Type: application/json

{
  "escuela": "Intento de modificación",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 404

# A: crear evaluación original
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

# A: listar evaluaciones
GET {{base_url}}/api/cursos/{{course_a}}/evaluaciones
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data" count == 1
jsonpath "$.data[0].id" == "{{evaluation_a}}"

# A: consultar evaluación
GET {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data.id" == "{{evaluation_a}}"

# A: actualizar evaluación
PUT {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "titulo": "Evaluación diagnóstica modificada",
  "fecha": "2026-03-20",
  "orden": 2
}
HTTP 200
[Asserts]
jsonpath "$.data.titulo" == "Evaluación diagnóstica modificada"
jsonpath "$.data.orden" == 2

# A: rechazar recuperatorio sin evaluación base
POST {{base_url}}/api/cursos/{{course_a}}/evaluaciones
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Recuperatorio sin base",
  "fecha": "2026-03-25",
  "tipo": "recuperatorio"
}
HTTP 400

# A: rechazar evaluación original con evaluación base
POST {{base_url}}/api/cursos/{{course_a}}/evaluaciones
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Original inválida",
  "fecha": "2026-03-25",
  "tipo": "original",
  "evaluacion_base_id": "{{evaluation_a}}"
}
HTTP 400

# A: crear recuperatorio válido
POST {{base_url}}/api/cursos/{{course_a}}/evaluaciones
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Recuperatorio diagnóstico",
  "fecha": "2026-03-27",
  "orden": 3,
  "tipo": "recuperatorio",
  "evaluacion_base_id": "{{evaluation_a}}"
}
HTTP 201
[Captures]
recovery_a: jsonpath "$.data.id"

# A: impedir segundo recuperatorio para la misma evaluación
POST {{base_url}}/api/cursos/{{course_a}}/evaluaciones
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Segundo recuperatorio",
  "fecha": "2026-03-28",
  "tipo": "recuperatorio",
  "evaluacion_base_id": "{{evaluation_a}}"
}
HTTP 409

# A: impedir eliminar original con recuperatorio asociado
DELETE {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}
Authorization: Bearer {{token_a}}
HTTP 409

# A: eliminar recuperatorio
DELETE {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{recovery_a}}
Authorization: Bearer {{token_a}}
HTTP 200

# B: no puede consultar evaluación de A
GET {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}
Authorization: Bearer {{token_b}}
HTTP 404

# B: no puede listar evaluaciones de curso A
GET {{base_url}}/api/cursos/{{course_a}}/evaluaciones
Authorization: Bearer {{token_b}}
HTTP 404

# B: no puede modificar evaluación de A
PUT {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}
Authorization: Bearer {{token_b}}
Content-Type: application/json

{
  "titulo": "Intento de modificación",
  "fecha": "2026-03-21",
  "orden": 3
}
HTTP 404

# B: no puede eliminar evaluación de A
DELETE {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}
Authorization: Bearer {{token_b}}
HTTP 404

# A: verificar que la evaluación sigue existiendo
GET {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data.titulo" == "Evaluación diagnóstica modificada"

# A: eliminar evaluación
DELETE {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}
Authorization: Bearer {{token_a}}
HTTP 200

# A: verificar eliminación
GET {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}
Authorization: Bearer {{token_a}}
HTTP 404

