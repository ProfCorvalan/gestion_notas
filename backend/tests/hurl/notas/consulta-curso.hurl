
# NOTAS - CONSULTA CONSOLIDADA POR CURSO

# 1. Registrar docente

POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "notes.course.{{newUuid}}@example.com",
  "password": "{{test_password}}"
}
HTTP 201
[Captures]
email: jsonpath "$.data.user.email"

# 2. Iniciar sesión

POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "{{email}}",
  "password": "{{test_password}}"
}
HTTP 200
[Captures]
token: jsonpath "$.data.accessToken"

# Registrar docente B

POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "notes.other.{{newUuid}}@example.com",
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

# 3. Crear curso

POST {{base_url}}/api/cursos
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "escuela": "Escuela Consulta",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course: jsonpath "$.data.id"

# 4. Crear primer alumno (Juan Pérez)

POST {{base_url}}/api/students/courses/{{course}}
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "apellido": "Pérez",
  "nombre": "Juan"
}
HTTP 201
[Captures]
student: jsonpath "$.data.id"

# 5. Crear evaluación

POST {{base_url}}/api/cursos/{{course}}/evaluaciones
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "cuatrimestre": 1,
  "titulo": "Funciones",
  "fecha": "2026-03-15",
  "orden": 1
}
HTTP 201
[Captures]
evaluation: jsonpath "$.data.id"

# 6. Obtener inscripción de Juan

GET {{base_url}}/api/cursos/{{course}}/students
Authorization: Bearer {{token}}
HTTP 200
[Captures]
enrollment: jsonpath "$.data[0].inscripcion_id"

# 7. Asignar nota a Juan

PUT {{base_url}}/api/cursos/{{course}}/evaluaciones/{{evaluation}}/inscripciones/{{enrollment}}/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 8
}
HTTP 200

# 8. Crear segundo alumno sin nota (Ana Gómez)

POST {{base_url}}/api/students/courses/{{course}}
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "apellido": "Gómez",
  "nombre": "Ana"
}
HTTP 201

# 9. Consultar notas del curso

GET {{base_url}}/api/cursos/{{course}}/notas
Authorization: Bearer {{token}}
HTTP 200
[Asserts]
jsonpath "$.data" count == 2

# Juan Pérez: nota calificada
jsonpath "$.data[0].inscripcion_id" == "{{enrollment}}"
jsonpath "$.data[0].evaluacion_id" == "{{evaluation}}"
jsonpath "$.data[0].estado" == "calificada"
jsonpath "$.data[0].valor" == "8.00"

# Ana Gómez: sin nota
jsonpath "$.data[1].estado" == "sin_nota"
jsonpath "$.data[1].valor" == null
jsonpath "$.data[1].nota_id" == null

# 10. Docente B no puede consultar las notas del curso de A

GET {{base_url}}/api/cursos/{{course}}/notas
Authorization: Bearer {{token_b}}
HTTP 404
