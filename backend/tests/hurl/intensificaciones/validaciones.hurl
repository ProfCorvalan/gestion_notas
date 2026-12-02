
# ============================================================
# INTENSIFICACIONES - VALIDACIONES Y AUTORIZACION
# ============================================================

# 1. REGISTRAR DOCENTE PROPIETARIO

POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "intensificacion-validacion.{{run_id}}@example.com",
  "password": "{{test_password}}"
}
HTTP 201

POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "intensificacion-validacion.{{run_id}}@example.com",
  "password": "{{test_password}}"
}
HTTP 200
[Captures]
token: jsonpath "$.data.accessToken"

# 2. CREAR CURSO Y ALUMNO

POST {{base_url}}/api/cursos
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "escuela": "Escuela Validaciones",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course: jsonpath "$.data.id"

POST {{base_url}}/api/students
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "apellido": "Gómez",
  "nombre": "Lucía"
}
HTTP 201
[Captures]
student: jsonpath "$.data.id"

POST {{base_url}}/api/students/{{student}}/courses/{{course}}
Authorization: Bearer {{token}}
HTTP 201

GET {{base_url}}/api/cursos/{{course}}/students
Authorization: Bearer {{token}}
HTTP 200
[Captures]
enrollment: jsonpath "$.data[0].inscripcion_id"

# 3. CREAR EVALUACION Y GENERAR TEP

POST {{base_url}}/api/cursos/{{course}}/evaluaciones
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Evaluación",
  "fecha": "2026-03-15",
  "orden": 1
}
HTTP 201
[Captures]
evaluation: jsonpath "$.data.id"

PUT {{base_url}}/api/cursos/{{course}}/evaluaciones/{{evaluation}}/inscripciones/{{enrollment}}/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 5
}
HTTP 200

# 4. VALIDAR NOTA OBLIGATORIA

PUT {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/{{enrollment}}/intensificacion
Authorization: Bearer {{token}}
Content-Type: application/json

{}
HTTP 400

# 5. VALIDAR NOTA NULL

PUT {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/{{enrollment}}/intensificacion
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nota": null
}
HTTP 400

# 6. VALIDAR NOTA MENOR A 1

PUT {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/{{enrollment}}/intensificacion
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nota": 0
}
HTTP 400

# 7. VALIDAR NOTA MAYOR A 10

PUT {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/{{enrollment}}/intensificacion
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nota": 11
}
HTTP 400

# 8. VALIDAR NOTA DECIMAL

PUT {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/{{enrollment}}/intensificacion
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nota": 7.5
}
HTTP 400

# 9. VALIDAR PROPIEDADES EXTRA

PUT {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/{{enrollment}}/intensificacion
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nota": 8,
  "estado": "TEA"
}
HTTP 400

# 10. VALIDAR CUATRIMESTRE INVALIDO

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/3/intensificaciones
Authorization: Bearer {{token}}
HTTP 400

# 11. VALIDAR ID INVALIDO

GET {{base_url}}/api/cursos/abc/cuatrimestres/1/intensificaciones
Authorization: Bearer {{token}}
HTTP 400

# 12. VALIDAR INSCRIPCION INEXISTENTE

PUT {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/999999999/intensificacion
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nota": 8
}
HTTP 409

# 13. CERRAR CUATRIMESTRE

PATCH {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token}}
HTTP 200

# 14. CARGAR INTENSIFICACION VALIDA

PUT {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/{{enrollment}}/intensificacion
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nota": 8
}
HTTP 200

# 15. ENDPOINT SIN AUTENTICACION

GET {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/intensificaciones
HTTP 401

PUT {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/{{enrollment}}/intensificacion
Content-Type: application/json

{
  "nota": 8
}
HTTP 401

# 16. NO EXISTE ENDPOINT DELETE

DELETE {{base_url}}/api/cursos/{{course}}/cuatrimestres/1/inscripciones/{{enrollment}}/intensificacion
Authorization: Bearer {{token}}
HTTP 404
