
# ============================================================
# MODALIDAD INDEPENDIENTE POR CUATRIMESTRE
# ============================================================

# DOCENTE: registro y login
POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "modalidad-{{run_id}}@example.com",
  "password": "HurlTest123!"
}
HTTP 201

POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "modalidad-{{run_id}}@example.com",
  "password": "HurlTest123!"
}
HTTP 200
[Captures]
token: jsonpath "$.data.accessToken"

# Crear curso
POST {{base_url}}/api/cursos
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "escuela": "Escuela Modalidad",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course: jsonpath "$.data.id"

# Consultar cuatrimestres: ambos sin modalidad
GET {{base_url}}/api/cursos/{{course}}/cuatrimestres
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].modalidad_cuatrimestral" == null
jsonpath "$.data[1].modalidad_cuatrimestral" == null

# No permitir integradora sin configurar modalidad en Q1
POST {{base_url}}/api/cursos/{{course}}/evaluaciones
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Integradora Q1",
  "fecha": "2026-06-30",
  "tipo": "integradora"
}
HTTP 409

# Configurar Q1 como nota adicional
PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/modalidad
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "modalidad_cuatrimestral": "nota_adicional"
}
HTTP 200
[Asserts]
jsonpath "$.data.modalidad_cuatrimestral" == "nota_adicional"

# Crear integradora Q1
POST {{base_url}}/api/cursos/{{course}}/evaluaciones
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Integradora Q1",
  "fecha": "2026-06-30",
  "tipo": "integradora"
}
HTTP 201

# Q2 continúa sin modalidad: debe rechazar integradora
POST {{base_url}}/api/cursos/{{course}}/evaluaciones
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "cuatrimestre": 2,
  "titulo": "Integradora Q2",
  "fecha": "2026-11-30",
  "tipo": "integradora"
}
HTTP 409

# Configurar Q2 como ponderación 50/50
PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/2/modalidad
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "modalidad_cuatrimestral": "ponderacion_50"
}
HTTP 200
[Asserts]
jsonpath "$.data.modalidad_cuatrimestral" == "ponderacion_50"

# Crear integradora Q2
POST {{base_url}}/api/cursos/{{course}}/evaluaciones
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "cuatrimestre": 2,
  "titulo": "Integradora Q2",
  "fecha": "2026-11-30",
  "tipo": "integradora"
}
HTTP 201

# Verificar que cada cuatrimestre conserva su modalidad
GET {{base_url}}/api/cursos/{{course}}/cuatrimestres
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].modalidad_cuatrimestral" == "nota_adicional"
jsonpath "$.data[1].modalidad_cuatrimestral" == "ponderacion_50"
