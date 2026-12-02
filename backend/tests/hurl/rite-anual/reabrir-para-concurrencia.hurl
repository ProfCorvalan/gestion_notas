POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "{{test_email}}",
  "password": "{{test_password}}"
}
HTTP 200
[Captures]
token: jsonpath "$.data.accessToken"

PATCH {{base_url}}/api/cursos/50/rite-anual/reabrir
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "motivo": "Preparar prueba de cierre concurrente"
}
HTTP 200
