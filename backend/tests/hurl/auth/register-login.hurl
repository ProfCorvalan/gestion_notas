
# 1. Acceso a /me sin autenticación
GET {{base_url}}/api/auth/me
HTTP 401

# 2. Registrar usuario
POST {{base_url}}/api/auth/register
Content-Type: application/json
{
    "email": "{{newUuid}}@example.com",
    "password": "{{test_password}}"
}
HTTP 201
[Captures]
test_email: jsonpath "$.data.user.email"
[Asserts]
jsonpath "$.status" == "success"
jsonpath "$.data.user.id" exists
jsonpath "$.data.user.email" == "{{test_email}}"

# 3. Intentar registrar el mismo email
POST {{base_url}}/api/auth/register
Content-Type: application/json
{
    "email": "{{test_email}}",
    "password": "{{test_password}}"
}
HTTP 409

# 4. Login correcto
POST {{base_url}}/api/auth/login
Content-Type: application/json
{
    "email": "{{test_email}}",
    "password": "{{test_password}}"
}
HTTP 200
[Captures]
access_token: jsonpath "$.data.accessToken"
[Asserts]
jsonpath "$.status" == "success"
jsonpath "$.data.tokenType" == "Bearer"
jsonpath "$.data.accessToken" exists

# 5. Consultar usuario autenticado
GET {{base_url}}/api/auth/me
Authorization: Bearer {{access_token}}
HTTP 200
[Asserts]
jsonpath "$.status" == "success"
jsonpath "$.data.user.email" == "{{test_email}}"

# 6. Login con contraseña incorrecta
POST {{base_url}}/api/auth/login
Content-Type: application/json
{
    "email": "{{test_email}}",
    "password": "ContraseñaIncorrecta123"
}
HTTP 401
