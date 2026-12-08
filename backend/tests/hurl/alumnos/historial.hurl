POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "history.a.{{newUuid}}@example.com",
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
  "email": "history.b.{{newUuid}}@example.com",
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

POST {{base_url}}/api/cursos
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "escuela": "Escuela de prueba",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course_id: jsonpath "$.data.id"

POST {{base_url}}/api/students/courses/{{course_id}}
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "apellido": "Pérez",
  "nombre": "Juan"
}
HTTP 201
[Captures]
student_id: jsonpath "$.data.id"

GET {{base_url}}/api/students/{{student_id}}/history
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data.id" == "{{student_id}}"
jsonpath "$.data.cursos" isCollection
jsonpath "$.data.cursos" count == 1
jsonpath "$.data.cursos[0].curso_id" == "{{course_id}}"
jsonpath "$.data.cursos[0].cuatrimestres" count == 2

# CREAR EVALUACIÓN ORIGINAL
POST {{base_url}}/api/cursos/{{course_id}}/evaluaciones
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Evaluación original",
  "fecha": "2026-03-15",
  "orden": 1
}
HTTP 201
[Captures]
original_id: jsonpath "$.data.id"

# CREAR EVALUACIÓN PARA AUSENTE
POST {{base_url}}/api/cursos/{{course_id}}/evaluaciones
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Evaluación ausente",
  "fecha": "2026-04-17",
  "orden": 4
}
HTTP 201
[Captures]
absent_id: jsonpath "$.data.id"

# CREAR EVALUACIÓN PARA SIN NOTA
POST {{base_url}}/api/cursos/{{course_id}}/evaluaciones
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Evaluación sin calificar",
  "fecha": "2026-04-24",
  "orden": 5
}
HTTP 201
[Captures]
pending_id: jsonpath "$.data.id"

# CREAR RECUPERATORIO
POST {{base_url}}/api/cursos/{{course_id}}/evaluaciones
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Recuperatorio",
  "fecha": "2026-03-27",
  "orden": 2,
  "tipo": "recuperatorio",
  "evaluacion_base_id": "{{original_id}}"
}
HTTP 201
[Captures]
recovery_id: jsonpath "$.data.id"

# CREAR EVALUACIÓN SIN NOTA
POST {{base_url}}/api/cursos/{{course_id}}/evaluaciones
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Evaluación sin nota",
  "fecha": "2026-04-10",
  "orden": 3
}
HTTP 201
[Captures]
no_grade_id: jsonpath "$.data.id"

# CREAR EVALUACIÓN PARA RITE AUTOMÁTICO
POST {{base_url}}/api/cursos/{{course_id}}/evaluaciones
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "cuatrimestre": 2,
  "titulo": "Evaluación segundo cuatrimestre",
  "fecha": "2026-08-15",
  "orden": 1
}
HTTP 201
[Captures]
automatic_rite_evaluation_id: jsonpath "$.data.id"

# OBTENER INSCRIPCIÓN
GET {{base_url}}/api/cursos/{{course_id}}/students
Authorization: Bearer {{token_a}}
HTTP 200
[Captures]
enrollment_id: jsonpath "$.data[0].inscripcion_id"

# CALIFICAR ORIGINAL
PUT {{base_url}}/api/cursos/{{course_id}}/evaluaciones/{{original_id}}/inscripciones/{{enrollment_id}}/nota
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 5
}
HTTP 200

# CALIFICAR RECUPERATORIO
PUT {{base_url}}/api/cursos/{{course_id}}/evaluaciones/{{recovery_id}}/inscripciones/{{enrollment_id}}/nota
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 9
}
HTTP 200

# ESTABLECER RITE MANUAL TEP
PUT {{base_url}}/api/cursos/{{course_id}}/cuatrimestres/1/inscripciones/{{enrollment_id}}/rite
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "TEP"
}
HTTP 200
[Asserts]
jsonpath "$.data.estado" == "TEP"
jsonpath "$.data.origen" == "manual"

# MARCAR AUSENTE
PUT {{base_url}}/api/cursos/{{course_id}}/evaluaciones/{{absent_id}}/inscripciones/{{enrollment_id}}/nota
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "ausente"
}
HTTP 200

# MARCAR SIN NOTA
PUT {{base_url}}/api/cursos/{{course_id}}/evaluaciones/{{pending_id}}/inscripciones/{{enrollment_id}}/nota
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "sin_nota"
}
HTTP 200

# GENERAR RITE AUTOMÁTICO TEA
PUT {{base_url}}/api/cursos/{{course_id}}/evaluaciones/{{automatic_rite_evaluation_id}}/inscripciones/{{enrollment_id}}/nota
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 8
}
HTTP 200

# CERRAR PRIMER CUATRIMESTRE
PATCH {{base_url}}/api/cursos/{{course_id}}/cuatrimestres/1/cerrar
Authorization: Bearer {{token_a}}
HTTP 200

# REGISTRAR INTENSIFICACIÓN
PUT {{base_url}}/api/cursos/{{course_id}}/cuatrimestres/1/inscripciones/{{enrollment_id}}/intensificacion
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "nota": 8
}
HTTP 200
[Asserts]
jsonpath "$.data.nota" == 8

# VERIFICAR HISTORIAL
GET {{base_url}}/api/students/{{student_id}}/history
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data.cursos[0].evaluaciones" count == 6

# ORIGINAL Y RECUPERATORIO
jsonpath "$.data.cursos[0].evaluaciones[0].nota_valor" == 5
jsonpath "$.data.cursos[0].evaluaciones[1].nota_valor" == 9
jsonpath "$.data.cursos[0].evaluaciones[1].evaluacion_base_id" == "{{original_id}}"

# SIN NOTA (CON REGISTRO)
jsonpath "$.data.cursos[0].evaluaciones[4].evaluacion_id" == "{{pending_id}}"
jsonpath "$.data.cursos[0].evaluaciones[4].nota_estado" == "sin_nota"
jsonpath "$.data.cursos[0].evaluaciones[4].nota_valor" == null

# EVALUACIÓN DEL SEGUNDO CUATRIMESTRE
jsonpath "$.data.cursos[0].evaluaciones[5].evaluacion_id" == "{{automatic_rite_evaluation_id}}"
jsonpath "$.data.cursos[0].evaluaciones[5].nota_valor" == 8

# AUSENTE
jsonpath "$.data.cursos[0].evaluaciones[3].evaluacion_id" == "{{absent_id}}"
jsonpath "$.data.cursos[0].evaluaciones[3].nota_estado" == "ausente"
jsonpath "$.data.cursos[0].evaluaciones[3].nota_valor" == null

# SIN NOTA (CON REGISTRO)
jsonpath "$.data.cursos[0].evaluaciones[4].evaluacion_id" == "{{pending_id}}"
jsonpath "$.data.cursos[0].evaluaciones[4].nota_estado" == "sin_nota"
jsonpath "$.data.cursos[0].evaluaciones[4].nota_valor" == null

# RITE DEL PRIMER CUATRIMESTRE
jsonpath "$.data.cursos[0].cuatrimestres[0].rite.estado" == "TEP"
jsonpath "$.data.cursos[0].cuatrimestres[0].rite.origen" == "manual"

# INTENSIFICACIÓN DEL PRIMER CUATRIMESTRE
jsonpath "$.data.cursos[0].cuatrimestres[0].intensificacion.nota" == 8

# RITE AUTOMÁTICO DEL SEGUNDO CUATRIMESTRE
jsonpath "$.data.cursos[0].cuatrimestres[1].rite.estado" == "TEA"
jsonpath "$.data.cursos[0].cuatrimestres[1].rite.origen" == "automatico"

GET {{base_url}}/api/students/{{student_id}}/history
Authorization: Bearer {{token_b}}
HTTP 404
