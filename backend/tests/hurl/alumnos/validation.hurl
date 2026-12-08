
# =========================================================
# AUTENTICACIÓN Y DATOS DE PRUEBA
# =========================================================

POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "student.validation.{{newUuid}}@example.com",
  "password": "{{test_password}}"
}
HTTP 201
[Captures]
test_email: jsonpath "$.data.user.email"

POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "{{test_email}}",
  "password": "{{test_password}}"
}
HTTP 200
[Captures]
token: jsonpath "$.data.accessToken"

# =========================================================
# VALIDACIÓN DEL BODY
# =========================================================

# Apellido vacío
POST {{base_url}}/api/students
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "apellido": " ",
  "nombre": "Juan"
}
HTTP 400

# Nombre vacío
POST {{base_url}}/api/students
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "apellido": "Pérez",
  "nombre": ""
}
HTTP 400

# Apellido superior a 100 caracteres
POST {{base_url}}/api/students
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "apellido": "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  "nombre": "Juan"
}
HTTP 400

# Nombre superior a 100 caracteres
POST {{base_url}}/api/students
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "apellido": "Pérez",
  "nombre": "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"
}
HTTP 400

# Propiedad adicional
POST {{base_url}}/api/students
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "apellido": "Pérez",
  "nombre": "Juan",
  "usuario_id": 1
}
HTTP 400

# Apellido faltante
POST {{base_url}}/api/students
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nombre": "Juan"
}
HTTP 400

# =========================================================
# VALIDACIÓN DE ID
# =========================================================

GET {{base_url}}/api/students/0
Authorization: Bearer {{token}}
HTTP 400

GET {{base_url}}/api/students/-1
Authorization: Bearer {{token}}
HTTP 400

GET {{base_url}}/api/students/abc
Authorization: Bearer {{token}}
HTTP 400

# ID válido pero inexistente
GET {{base_url}}/api/students/999999999
Authorization: Bearer {{token}}
HTTP 404

# =========================================================
# AUTENTICACIÓN
# =========================================================

GET {{base_url}}/api/students
HTTP 401

POST {{base_url}}/api/students
Content-Type: application/json

{
  "apellido": "Pérez",
  "nombre": "Juan"
}
HTTP 401
