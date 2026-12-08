
# 1. Registrar usuario de prueba
POST {{base_url}}/api/auth/register
Content-Type: application/json
{
    "email": "{{newUuid}}@example.com",
    "password": "{{test_password}}"
}
HTTP 201
[Captures]
test_email: jsonpath "$.data.user.email"

# 2. Iniciar sesión
POST {{base_url}}/api/auth/login
Content-Type: application/json
{
    "email": "{{test_email}}",
    "password": "{{test_password}}"
}
HTTP 200
[Captures]
access_token: jsonpath "$.data.accessToken"

# 3. Intentar eliminar con contraseña incorrecta
DELETE {{base_url}}/api/auth/me
Authorization: Bearer {{access_token}}
Content-Type: application/json
{
    "password": "ContraseñaIncorrecta123"
}
HTTP 401

# 4. Comprobar que la cuenta sigue existiendo
GET {{base_url}}/api/auth/me
Authorization: Bearer {{access_token}}
HTTP 200

# 5. Eliminar la cuenta con la contraseña correcta
DELETE {{base_url}}/api/auth/me
Authorization: Bearer {{access_token}}
Content-Type: application/json
{
    "password": "{{test_password}}"
}
HTTP 200
[Asserts]
jsonpath "$.status" == "success"

# 6. Comprobar que el token dejó de ser válido
GET {{base_url}}/api/auth/me
Authorization: Bearer {{access_token}}
HTTP 401
