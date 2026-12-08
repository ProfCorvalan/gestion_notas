
POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "student.a.{{newUuid}}@example.com",
  "password": "{{test_password}}"
}
HTTP 201
[Captures]
token_a_email: jsonpath "$.data.user.email"

POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "{{token_a_email}}",
  "password": "{{test_password}}"
}
HTTP 200
[Captures]
token_a: jsonpath "$.data.accessToken"

POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "student.b.{{newUuid}}@example.com",
  "password": "{{test_password}}"
}
HTTP 201
[Captures]
token_b_email: jsonpath "$.data.user.email"

POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "{{token_b_email}}",
  "password": "{{test_password}}"
}
HTTP 200
[Captures]
token_b: jsonpath "$.data.accessToken"

POST {{base_url}}/api/students
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "apellido": "Pérez",
  "nombre": "Juan"
}
HTTP 201
[Captures]
student_id: jsonpath "$.data.id"


GET {{base_url}}/api/students
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data" isCollection
jsonpath "$.data[0].id" == "{{student_id}}"

GET {{base_url}}/api/students/{{student_id}}
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data.id" == "{{student_id}}"
jsonpath "$.data.apellido" == "Pérez"
jsonpath "$.data.nombre" == "Juan"

PUT {{base_url}}/api/students/{{student_id}}
Authorization: Bearer {{token_a}}
Content-Type: application/json

{
  "apellido": "Gómez",
  "nombre": "Carlos"
}
HTTP 200

GET {{base_url}}/api/students/{{student_id}}
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data.apellido" == "Gómez"
jsonpath "$.data.nombre" == "Carlos"

GET {{base_url}}/api/students/{{student_id}}
Authorization: Bearer {{token_b}}
HTTP 404

PUT {{base_url}}/api/students/{{student_id}}
Authorization: Bearer {{token_b}}
Content-Type: application/json

{
  "apellido": "Robado",
  "nombre": "Alumno"
}
HTTP 404

DELETE {{base_url}}/api/students/{{student_id}}
Authorization: Bearer {{token_b}}
HTTP 404

DELETE {{base_url}}/api/students/{{student_id}}
Authorization: Bearer {{token_a}}
HTTP 200

GET {{base_url}}/api/students/{{student_id}}
Authorization: Bearer {{token_a}}
HTTP 404
