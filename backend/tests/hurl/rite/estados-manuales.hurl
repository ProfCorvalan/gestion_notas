
# ============================================================
# RITE - ESTADOS MANUALES, RECALCULO Y AISLAMIENTO
# ============================================================

# 1. REGISTRAR DOCENTES

POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "rite.a.{{newUuid}}@example.com",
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
  "email": "rite.b.{{newUuid}}@example.com",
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
  "escuela": "Escuela RITE A",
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
  "escuela": "Escuela RITE B",
  "nombre_curso": "6to B",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course_b: jsonpath "$.data.id"

# ============================================================
# 3. CREAR ALUMNO E INSCRIPCION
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

GET {{base_url}}/api/cursos/{{course_a}}/students
Authorization: Bearer {{token_a}}
HTTP 200
[Captures]
enrollment_a: jsonpath "$.data[0].inscripcion_id"

# ============================================================
# 4. CREAR EVALUACION Y GENERAR RITE AUTOMATICO
# ============================================================

POST {{base_url}}/api/cursos/{{course_a}}/evaluaciones
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Evaluación inicial",
  "fecha": "2026-03-15",
  "orden": 1
}
HTTP 201
[Captures]
evaluation_a: jsonpath "$.data.id"

# Guardar nota 8: debe generar TEA automático.
PUT {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/inscripciones/{{enrollment_a}}/nota
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 8
}
HTTP 200

# Consultar RITE automático.
GET {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/rite
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data[0].rite" == "TEA"
jsonpath "$.data[0].origen" == "automatico"
jsonpath "$.data[0].promedio" == 8

# ============================================================
# 5. ESTABLECER RITE MANUAL
# ============================================================

# Cambiar TEA automático por TEP manual.
PUT {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/inscripciones/{{enrollment_a}}/rite
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "TEP"
}
HTTP 200
[Asserts]
jsonpath "$.data.estado" == "TEP"
jsonpath "$.data.origen" == "manual"

# Verificar persistencia.
GET {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/rite
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data[0].rite" == "TEP"
jsonpath "$.data[0].origen" == "manual"

# ============================================================
# 6. EL RITE MANUAL NO DEBE SER SOBRESCRITO
# ============================================================

# Cambiar la nota de 8 a 4.
PUT {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/inscripciones/{{enrollment_a}}/nota
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 4
}
HTTP 200

# El promedio cambia, pero el RITE manual permanece.
GET {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/rite
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == 4
jsonpath "$.data[0].rite" == "TEP"
jsonpath "$.data[0].origen" == "manual"

# ============================================================
# 7. PERMITIR ESTABLECER TED MANUALMENTE
# ============================================================

PUT {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/inscripciones/{{enrollment_a}}/rite
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "TED"
}
HTTP 200
[Asserts]
jsonpath "$.data.estado" == "TED"
jsonpath "$.data.origen" == "manual"

GET {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/rite
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data[0].rite" == "TED"
jsonpath "$.data[0].origen" == "manual"

# ============================================================
# 8. VALIDACIONES
# ============================================================

# Estado inválido.
PUT {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/inscripciones/{{enrollment_a}}/rite
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "APROBADO"
}
HTTP 400

# ID de inscripción inexistente.
PUT {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/inscripciones/999999/rite
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "TEA"
}
HTTP 404

# Cuatrimestre inválido.
GET {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/3/rite
Authorization: Bearer {{token_a}}
HTTP 400

# ============================================================
# 9. BLOQUEO CON CUATRIMESTRE CERRADO
# ============================================================

PATCH {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token_a}}
HTTP 200

# No permitir modificar RITE manual.
PUT {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/inscripciones/{{enrollment_a}}/rite
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "TEA"
}
HTTP 409

# ============================================================
# 10. AISLAMIENTO ENTRE DOCENTES
# ============================================================

GET {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/rite
Authorization: Bearer {{token_b}}
HTTP 404

PUT {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/inscripciones/{{enrollment_a}}/rite
Authorization: Bearer {{token_b}}
Content-Type: application/json

{
  "estado": "TEA"
}
HTTP 404

# ============================================================
# 11. AUTENTICACION
# ============================================================

GET {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/rite
HTTP 401
