
# ============================================================
# RITE ANUAL - ESTADOS, CIERRE, REAPERTURA Y AISLAMIENTO
# ============================================================

# 1. REGISTRAR DOCENTES

POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "rite.anual.a.{{newUuid}}@example.com",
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
  "email": "rite.anual.b.{{newUuid}}@example.com",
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
# 2. CREAR CURSO Y ALUMNO
# ============================================================

POST {{base_url}}/api/cursos
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "escuela": "Escuela RITE Anual",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course_a: jsonpath "$.data.id"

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

GET {{base_url}}/api/cursos/{{course_a}}/students
Authorization: Bearer {{token_a}}
HTTP 200
[Captures]
enrollment_a: jsonpath "$.data[0].inscripcion_id"

# ============================================================
# 3. CONSULTAR RITE ANUAL SIN ASIGNAR
# ============================================================

GET {{base_url}}/api/cursos/{{course_a}}/rite-anual
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data" count == 1
jsonpath "$.data[0].inscripcion_id" == "{{enrollment_a}}"
jsonpath "$.data[0].rite" == null

# ============================================================
# 4. ASIGNAR ESTADO ANUAL
# ============================================================

PUT {{base_url}}/api/cursos/{{course_a}}/inscripciones/{{enrollment_a}}/rite-anual
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "TEA"
}
HTTP 200
[Asserts]
jsonpath "$.data.estado" == "TEA"
jsonpath "$.data.origen" == "manual"

# Consultar persistencia.
GET {{base_url}}/api/cursos/{{course_a}}/rite-anual
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data[0].rite" == "TEA"
jsonpath "$.data[0].origen" == "manual"

# ============================================================
# 5. MODIFICAR ESTADO ANUAL
# ============================================================

PUT {{base_url}}/api/cursos/{{course_a}}/inscripciones/{{enrollment_a}}/rite-anual
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "TEP"
}
HTTP 200
[Asserts]
jsonpath "$.data.estado" == "TEP"

# Cambiar a TED.
PUT {{base_url}}/api/cursos/{{course_a}}/inscripciones/{{enrollment_a}}/rite-anual
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "TED"
}
HTTP 200
[Asserts]
jsonpath "$.data.estado" == "TED"

# ============================================================
# 6. VALIDACIONES
# ============================================================

# Estado inválido.
PUT {{base_url}}/api/cursos/{{course_a}}/inscripciones/{{enrollment_a}}/rite-anual
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "APROBADO"
}
HTTP 400

# Inscripción inexistente.
PUT {{base_url}}/api/cursos/{{course_a}}/inscripciones/999999/rite-anual
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "TEA"
}
HTTP 404

# Motivo demasiado corto.
PATCH {{base_url}}/api/cursos/{{course_a}}/rite-anual/reabrir
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "motivo": "abc"
}
HTTP 400

# ============================================================
# 7. CERRAR REGISTRO ANUAL
# ============================================================

PATCH {{base_url}}/api/cursos/{{course_a}}/rite-anual/cerrar
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data.estado" == "cerrado"

# No permitir modificar estados con registro cerrado.
PUT {{base_url}}/api/cursos/{{course_a}}/inscripciones/{{enrollment_a}}/rite-anual
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "TEA"
}
HTTP 409

# No permitir cerrar dos veces.
PATCH {{base_url}}/api/cursos/{{course_a}}/rite-anual/cerrar
Authorization: Bearer {{token_a}}
HTTP 409

# ============================================================
# 8. REABRIR REGISTRO ANUAL
# ============================================================

PATCH {{base_url}}/api/cursos/{{course_a}}/rite-anual/reabrir
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "motivo": "Corrección de estado anual"
}
HTTP 200
[Asserts]
jsonpath "$.data.estado" == "abierto"

# Ya permite modificar nuevamente.
PUT {{base_url}}/api/cursos/{{course_a}}/inscripciones/{{enrollment_a}}/rite-anual
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "TEA"
}
HTTP 200

# No permitir reabrir dos veces.
PATCH {{base_url}}/api/cursos/{{course_a}}/rite-anual/reabrir
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "motivo": "Segundo intento de reapertura"
}
HTTP 409

# ============================================================
# 9. AISLAMIENTO ENTRE DOCENTES
# ============================================================

GET {{base_url}}/api/cursos/{{course_a}}/rite-anual
Authorization: Bearer {{token_b}}
HTTP 404

PUT {{base_url}}/api/cursos/{{course_a}}/inscripciones/{{enrollment_a}}/rite-anual
Authorization: Bearer {{token_b}}
Content-Type: application/json

{
  "estado": "TEP"
}
HTTP 404

PATCH {{base_url}}/api/cursos/{{course_a}}/rite-anual/cerrar
Authorization: Bearer {{token_b}}
HTTP 404

# Verificar que B no modificó el estado.
GET {{base_url}}/api/cursos/{{course_a}}/rite-anual
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data[0].rite" == "TEA"

# ============================================================
# 10. AUTENTICACIÓN
# ============================================================

GET {{base_url}}/api/cursos/{{course_a}}/rite-anual
HTTP 401
