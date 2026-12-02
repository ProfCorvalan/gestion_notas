
# 1. Email inválido
POST {{base_url}}/api/auth/register
Content-Type: application/json
{
    "email": "correo-invalido",
    "password": "HurlTest123!"
}
HTTP 400
[Asserts]
jsonpath "$.status" == "error"
jsonpath "$.errors" exists

# 2. Contraseña demasiado corta
POST {{base_url}}/api/auth/register
Content-Type: application/json
{
    "email": "corto@example.com",
    "password": "123"
}
HTTP 400

# 3. Email faltante
POST {{base_url}}/api/auth/register
Content-Type: application/json
{
    "password": "HurlTest123!"
}
HTTP 400

# 4. Propiedad adicional en registro
POST {{base_url}}/api/auth/register
Content-Type: application/json
{
    "email": "extra@example.com",
    "password": "HurlTest123!",
    "admin": true
}
HTTP 400

# 5. Propiedad adicional en login
POST {{base_url}}/api/auth/login
Content-Type: application/json
{
    "email": "test@example.com",
    "password": "HurlTest123!",
    "rol": "admin"
}
HTTP 400

# 6. Contraseña faltante en login
POST {{base_url}}/api/auth/login
Content-Type: application/json
{
    "email": "test@example.com"
}
HTTP 400
