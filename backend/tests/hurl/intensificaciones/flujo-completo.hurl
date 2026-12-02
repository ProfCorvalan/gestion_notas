
# ============================================================
# INTENSIFICACIONES - FLUJO COMPLETO
# ============================================================

# 1. REGISTRAR DOCENTE

POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "intensificacion.{{run_id}}@example.com",
  "password": "{{test_password}}"
}
HTTP 201

POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "intensificacion.{{run_id}}@example.com",
  "password": "{{test_password}}"
}
HTTP 200
[Captures]
token: jsonpath "$.data.accessToken"

# ============================================================
# 2. CREAR CURSO
# ============================================================

POST {{base_url}}/api/cursos
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "escuela": "Escuela Intensificaciones",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course: jsonpath "$.data.id"

# ============================================================
# 3. CREAR ALUMNO AUTOMATICO
# ============================================================

POST {{base_url}}/api/students
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "apellido": "García",
  "nombre": "Ana"
}
HTTP 201
[Captures]
student_auto: jsonpath "$.data.id"

POST {{base_url}}/api/students/{{student_auto}}/courses/{{course}}
Authorization: Bearer {{token}}
HTTP 201

GET {{base_url}}/api/cursos/{{course}}/students
Authorization: Bearer {{token}}
HTTP 200
[Captures]
enrollment_auto: jsonpath "$.data[0].inscripcion_id"

# ============================================================
# 4. CREAR ALUMNO CON RITE MANUAL
# ============================================================

POST {{base_url}}/api/students
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "apellido": "López",
  "nombre": "Bruno"
}
HTTP 201
[Captures]
student_manual: jsonpath "$.data.id"

POST {{base_url}}/api/students/{{student_manual}}/courses/{{course}}
Authorization: Bearer {{token}}
HTTP 201

GET {{base_url}}/api/cursos/{{course}}/students
Authorization: Bearer {{token}}
HTTP 200
[Captures]
enrollment_manual: jsonpath "$.data[1].inscripcion_id"

# ============================================================
# 5. CREAR ALUMNO CON TEA
# ============================================================

POST {{base_url}}/api/students
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "apellido": "Pérez",
  "nombre": "Carla"
}
HTTP 201
[Captures]
student_tea: jsonpath "$.data.id"

POST {{base_url}}/api/students/{{student_tea}}/courses/{{course}}
Authorization: Bearer {{token}}
HTTP 201

GET {{base_url}}/api/cursos/{{course}}/students
Authorization: Bearer {{token}}
HTTP 200
[Captures]
enrollment_tea: jsonpath "$.data[2].inscripcion_id"

# ============================================================
# 6. CREAR EVALUACION
# ============================================================

POST {{base_url}}/api/cursos/{{course}}/evaluaciones
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Evaluación inicial",
  "fecha": "2026-03-15",
  "orden": 1
}
HTTP 201
[Captures]
evaluation: jsonpath "$.data.id"

# ============================================================
# 7. ASIGNAR NOTAS
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/evaluaciones/{{evaluation}}/inscripciones/{{enrollment_auto}}/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 5
}
HTTP 200

PUT {{base_url}}/api/cursos/{{course}}/evaluaciones/{{evaluation}}/inscripciones/{{enrollment_manual}}/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 5
}
HTTP 200

PUT {{base_url}}/api/cursos/{{course}}/evaluaciones/{{evaluation}}/inscripciones/{{enrollment_tea}}/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 8
}
HTTP 200

# ============================================================
# 8. ASIGNAR RITE MANUAL TEP
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/{{enrollment_manual}}/rite
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "TEP"
}
HTTP 200

# ============================================================
# 9. NO PERMITIR INTENSIFICAR CON CUATRIMESTRE ABIERTO
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/{{enrollment_auto}}/intensificacion
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nota": 6
}
HTTP 409

# ============================================================
# 10. CERRAR CUATRIMESTRE
# ============================================================

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token}}
HTTP 200

# ============================================================
# 11. INTENSIFICACION DESAPROBADA
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/{{enrollment_auto}}/intensificacion
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nota": 6
}
HTTP 200
[Asserts]
jsonpath "$.data.nota" == 6

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].rite" == "TEP"
jsonpath "$.data[0].origen" == "automatico"

# ============================================================
# 12. MODIFICAR INTENSIFICACION Y APROBAR
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/{{enrollment_auto}}/intensificacion
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nota": 8
}
HTTP 200
[Asserts]
jsonpath "$.data.nota" == 8

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].rite" == "TEA"
jsonpath "$.data[0].origen" == "automatico"
jsonpath "$.data[0].nota_intensificacion" == 8

# ============================================================
# 13. MODIFICAR INTENSIFICACION APROBADA Y DESAPROBAR
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/{{enrollment_auto}}/intensificacion
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nota": 6
}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].rite" == "TEP"
jsonpath "$.data[0].origen" == "automatico"
jsonpath "$.data[0].nota_intensificacion" == 6

# ============================================================
# 14. RITE MANUAL NO SE MODIFICA
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/{{enrollment_manual}}/intensificacion
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nota": 9
}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[1].rite" == "TEP"
jsonpath "$.data[1].origen" == "manual"
jsonpath "$.data[1].nota_intensificacion" == 9

# ============================================================
# 15. NO PERMITIR INTENSIFICAR A UN ALUMNO TEA
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/{{enrollment_tea}}/intensificacion
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nota": 8
}
HTTP 409

# ============================================================
# 16. LISTADO DE INTENSIFICACIONES
# ============================================================

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/intensificaciones
Authorization: Bearer {{token}}
HTTP 200

# ============================================================
# 17. CUATRIMESTRE CERRADO: BLOQUEAR NOTAS Y RITE MANUAL
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/evaluaciones/{{evaluation}}/inscripciones/{{enrollment_auto}}/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 7
}
HTTP 409

PUT {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/{{enrollment_auto}}/rite
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "TEA"
}
HTTP 409
