
POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "{{test_email}}",
  "password": "{{test_password}}"
}
HTTP 200
[Captures]
token: jsonpath "$.data.accessToken"

POST {{base_url}}/api/cursos
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "escuela": "Prueba Concurrencia",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 201
[Captures]
course_id: jsonpath "$.data.id"

POST {{base_url}}/api/students
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "apellido": "Concurrencia",
  "nombre": "Alumno"
}
HTTP 201
[Captures]
student_id: jsonpath "$.data.id"

POST {{base_url}}/api/students/{{student_id}}/courses/{{course_id}}
Authorization: Bearer {{token}}
HTTP 201
