
POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "{{test_email}}",
  "password": "{{test_password}}"
}
HTTP 200
[Captures]
token: jsonpath "$.data.accessToken"

PUT {{base_url}}/api/cursos/50/inscripciones/20/rite-anual
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "TEP"
}
HTTP 200
