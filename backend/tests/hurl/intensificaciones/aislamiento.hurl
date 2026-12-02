
# ============================================================
# INTENSIFICACIONES - AISLAMIENTO ENTRE DOCENTES
# ============================================================

# 1. REGISTRAR DOCENTE A

POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "intensificacion-a.{{run_id}}@example.com",
  "password": "{{test_password}}"
}
HTTP 201

POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "intensificacion-a.{{run_id}}@example.com",
  "password": "{{test_password}}"
}
HTTP 200
[Captures]
token_a: jsonpath "$.data.accessToken"

# 2. REGISTRAR DOCENTE B

POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "intensificacion-b.{{run_id}}@example.com",
  "password": "{{test_password}}"
}
HTTP 201

POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "intensificacion-b.{{run_id}}@example.com",
  "password": "{{test_password}}"
}
HTTP 200
[Captures]
token_b: jsonpath "$.data.accessToken"

# 3. DOCENTE A CREA CURSO

POST {{base_url}}/api/cursos
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "escuela": "Escuela Docente A",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course_a: jsonpath "$.data.id"

# 4. DOCENTE A CREA ALUMNO E INSCRIPCION

POST {{base_url}}/api/students
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "apellido": "Fernández",
  "nombre": "Ana"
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

# 5. DOCENTE A CREA EVALUACION

POST {{base_url}}/api/cursos/{{course_a}}/evaluaciones
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Evaluación",
  "fecha": "2026-03-15",
  "orden": 1
}
HTTP 201
[Captures]
evaluation_a: jsonpath "$.data.id"

PUT {{base_url}}/api/cursos/{{course_a}}/evaluaciones/{{evaluation_a}}/inscripciones/{{enrollment_a}}/nota
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 5
}
HTTP 200

PATCH {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token_a}}
HTTP 200

# 6. DOCENTE A CARGA INTENSIFICACION

PUT {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/inscripciones/{{enrollment_a}}/intensificacion
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "nota": 8
}
HTTP 200

# 7. DOCENTE B NO PUEDE LISTAR INTENSIFICACIONES DE A

GET {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/intensificaciones
Authorization: Bearer {{token_b}}
HTTP 404

# 8. DOCENTE B NO PUEDE MODIFICAR INTENSIFICACION DE A

PUT {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/inscripciones/{{enrollment_a}}/intensificacion
Authorization: Bearer {{token_b}}
Content-Type: application/json

{
  "nota": 9
}
HTTP 404

# 9. DOCENTE B NO PUEDE CONSULTAR RITE DE A

GET {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/rite
Authorization: Bearer {{token_b}}
HTTP 404

# 10. DOCENTE B CREA SU PROPIO CURSO

POST {{base_url}}/api/cursos
Authorization: Bearer {{token_b}}
Content-Type: application/json

{
  "escuela": "Escuela Docente B",
  "nombre_curso": "6to B",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course_b: jsonpath "$.data.id"

# 11. DOCENTE B NO PUEDE USAR CURSO A CON SU PROPIA INSCRIPCION

PUT {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/inscripciones/999999999/intensificacion
Authorization: Bearer {{token_b}}
Content-Type: application/json

{
  "nota": 8
}
HTTP 404

# 12. DOCENTE A SIGUE VIENDO SU INTENSIFICACION SIN ALTERACIONES

GET {{base_url}}/api/cursos/{{course_a}}/cuatrimestres/1/intensificaciones
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data[0].nota_intensificacion" == 8
jsonpath "$.data[0].rite" == "TEA"
jsonpath "$.data[0].origen" == "automatico"
