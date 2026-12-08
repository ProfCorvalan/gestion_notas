
# =========================================================
# AUTENTICACIÓN
# =========================================================

POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "notes.validation.{{newUuid}}@example.com",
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
# VALIDACIÓN DE PARÁMETROS
# =========================================================

# courseId inválido
GET {{base_url}}/api/cursos/abc/evaluaciones/1/notas
Authorization: Bearer {{token}}
HTTP 400

# evaluationId inválido
GET {{base_url}}/api/cursos/1/evaluaciones/abc/notas
Authorization: Bearer {{token}}
HTTP 400

# enrollmentId inválido
PUT {{base_url}}/api/cursos/1/evaluaciones/1/inscripciones/0/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 8
}
HTTP 400

# ID negativo
PUT {{base_url}}/api/cursos/1/evaluaciones/1/inscripciones/-1/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 8
}
HTTP 400

# =========================================================
# VALIDACIÓN DEL ESTADO
# =========================================================

# Estado inválido
PUT {{base_url}}/api/cursos/1/evaluaciones/1/inscripciones/1/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "aprobado",
  "valor": 8
}
HTTP 400

# Estado faltante
PUT {{base_url}}/api/cursos/1/evaluaciones/1/inscripciones/1/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "valor": 8
}
HTTP 400

# =========================================================
# VALIDACIÓN DEL VALOR
# =========================================================

# Nota menor a 1
PUT {{base_url}}/api/cursos/1/evaluaciones/1/inscripciones/1/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 0
}
HTTP 400

# Nota mayor a 10
PUT {{base_url}}/api/cursos/1/evaluaciones/1/inscripciones/1/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 11
}
HTTP 400

# Más de dos decimales
PUT {{base_url}}/api/cursos/1/evaluaciones/1/inscripciones/1/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 8.123
}
HTTP 400

# Valor como texto
PUT {{base_url}}/api/cursos/1/evaluaciones/1/inscripciones/1/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": "8"
}
HTTP 400

# =========================================================
# COHERENCIA ENTRE ESTADO Y VALOR
# =========================================================

# Calificada sin valor
PUT {{base_url}}/api/cursos/1/evaluaciones/1/inscripciones/1/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada"
}
HTTP 400

# Calificada con valor null
PUT {{base_url}}/api/cursos/1/evaluaciones/1/inscripciones/1/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": null
}
HTTP 400

# Ausente con valor
PUT {{base_url}}/api/cursos/1/evaluaciones/1/inscripciones/1/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "ausente",
  "valor": 8
}
HTTP 400

# Sin nota con valor
PUT {{base_url}}/api/cursos/1/evaluaciones/1/inscripciones/1/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "sin_nota",
  "valor": 8
}
HTTP 400

# =========================================================
# PROPIEDADES ADICIONALES
# =========================================================

PUT {{base_url}}/api/cursos/1/evaluaciones/1/inscripciones/1/nota
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 8,
  "usuario_id": 1
}
HTTP 400

# =========================================================
# AUTENTICACIÓN
# =========================================================

GET {{base_url}}/api/cursos/1/evaluaciones/1/notas
HTTP 401

PUT {{base_url}}/api/cursos/1/evaluaciones/1/inscripciones/1/nota
Content-Type: application/json

{
  "estado": "calificada",
  "valor": 8
}
HTTP 401
