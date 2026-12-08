
# ============================================================
# RITE - CALCULO AUTOMATICO Y RECUPERATORIOS
# ============================================================

# 1. REGISTRAR DOCENTE

POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "rite-auto.{{run_id}}@example.com",
  "password": "{{test_password}}"
}
HTTP 201

POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "rite-auto.{{run_id}}@example.com",
  "password": "{{test_password}}"
}
HTTP 200
[Captures]
token: jsonpath "$.data.accessToken"

# ============================================================
# 2. CREAR CURSO, ALUMNO E INSCRIPCION
# ============================================================

POST {{base_url}}/api/cursos
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "escuela": "Escuela RITE Automático",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course: jsonpath "$.data.id"

POST {{base_url}}/api/students/courses/{{course}}
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "apellido": "García",
  "nombre": "Pedro"
}
HTTP 201

GET {{base_url}}/api/cursos/{{course}}/students
Authorization: Bearer {{token}}
HTTP 200
[Captures]
enrollment: jsonpath "$.data[0].inscripcion_id"

# ============================================================
# 3. CREAR EVALUACION ORIGINAL Y RECUPERATORIO AUTOMATICO
# ============================================================

POST {{base_url}}/api/cursos/{{course}}/evaluaciones
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Evaluación original",
  "fecha": "2026-03-15",
  "orden": 1
}
HTTP 201
[Captures]
original: jsonpath "$.data.id"

GET {{base_url}}/api/cursos/{{course}}/evaluaciones
Authorization: Bearer {{token}}
HTTP 200
[Captures]
recovery: jsonpath "$.data[1].id"

# ============================================================
# 4. PROMEDIO 8: TEA AL CERRAR
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/evaluaciones/{{original}}/inscripciones/{{enrollment}}/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 8
}
HTTP 200

# El promedio se calcula aunque el cuatrimestre esté abierto.
GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == 8
jsonpath "$.data[0].rite" == null
jsonpath "$.data[0].origen" == null

# El RITE automático aparece al cerrar.
PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token}}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == 8
jsonpath "$.data[0].rite" == "TEA"
jsonpath "$.data[0].origen" == "automatico"

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/reabrir
Authorization: Bearer {{token}}
HTTP 200

# ============================================================
# 5. PROMEDIO 6.5: TEP AL CERRAR
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/evaluaciones/{{original}}/inscripciones/{{enrollment}}/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 6.5
}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == 6.5
# La reapertura no recalcula el RITE.
jsonpath "$.data[0].rite" == "TEA"

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token}}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == 6.5
jsonpath "$.data[0].rite" == "TEP"
jsonpath "$.data[0].origen" == "automatico"

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/reabrir
Authorization: Bearer {{token}}
HTTP 200

# ============================================================
# 6. PROMEDIO 5: TEP AL CERRAR
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/evaluaciones/{{original}}/inscripciones/{{enrollment}}/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 5
}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == 5
jsonpath "$.data[0].rite" == "TEP"

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token}}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == 5
jsonpath "$.data[0].rite" == "TEP"
jsonpath "$.data[0].origen" == "automatico"

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/reabrir
Authorization: Bearer {{token}}
HTTP 200

# ============================================================
# 7. RECUPERATORIO 9: REEMPLAZA LA ORIGINAL
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/evaluaciones/{{recovery}}/inscripciones/{{enrollment}}/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 9
}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == 9
jsonpath "$.data[0].rite" == "TEP"

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token}}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == 9
jsonpath "$.data[0].rite" == "TEA"
jsonpath "$.data[0].origen" == "automatico"

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/reabrir
Authorization: Bearer {{token}}
HTTP 200

# ============================================================
# 8. RECUPERATORIO 4: TAMBIEN REEMPLAZA LA ORIGINAL
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/evaluaciones/{{recovery}}/inscripciones/{{enrollment}}/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 4
}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == 4
jsonpath "$.data[0].rite" == "TEA"

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token}}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == 4
jsonpath "$.data[0].rite" == "TEP"
jsonpath "$.data[0].origen" == "automatico"

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/reabrir
Authorization: Bearer {{token}}
HTTP 200

# ============================================================
# 9. MODIFICAR ORIGINAL CON RECUPERATORIO EXISTENTE
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/evaluaciones/{{original}}/inscripciones/{{enrollment}}/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 10
}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
# El recuperatorio sigue reemplazando a la original.
jsonpath "$.data[0].promedio" == 4
jsonpath "$.data[0].rite" == "TEP"

# ============================================================
# 10. RECUPERATORIO AUSENTE: DESCARTA LA ORIGINAL
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/evaluaciones/{{recovery}}/inscripciones/{{enrollment}}/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "ausente"
}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == null
# El RITE anterior permanece hasta el próximo cierre.
jsonpath "$.data[0].rite" == "TEP"

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token}}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == null
jsonpath "$.data[0].rite" == null
jsonpath "$.data[0].origen" == null

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/reabrir
Authorization: Bearer {{token}}
HTTP 200

# ============================================================
# 11. RECUPERATORIO SIN NOTA: DESCARTA LA ORIGINAL
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/evaluaciones/{{recovery}}/inscripciones/{{enrollment}}/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "sin_nota"
}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == null
jsonpath "$.data[0].rite" == null
jsonpath "$.data[0].origen" == null

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token}}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == null
jsonpath "$.data[0].rite" == null
jsonpath "$.data[0].origen" == null

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/reabrir
Authorization: Bearer {{token}}
HTTP 200

# ============================================================
# 12. RECUPERATORIO 7: TEA AL CERRAR
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/evaluaciones/{{recovery}}/inscripciones/{{enrollment}}/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 7
}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == 7
jsonpath "$.data[0].rite" == null

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token}}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == 7
jsonpath "$.data[0].rite" == "TEA"
jsonpath "$.data[0].origen" == "automatico"

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/reabrir
Authorization: Bearer {{token}}
HTTP 200

# ============================================================
# 13. SIN NOTAS CALIFICADAS: ELIMINAR RITE AUTOMATICO
# ============================================================

PUT {{base_url}}/api/cursos/{{course}}/evaluaciones/{{recovery}}/inscripciones/{{enrollment}}/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "ausente"
}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == null
jsonpath "$.data[0].rite" == "TEA"

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token}}
HTTP 200

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/rite
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data[0].promedio" == null
jsonpath "$.data[0].rite" == null
jsonpath "$.data[0].origen" == null
