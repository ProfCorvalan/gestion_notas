
# ============================================================
# CURSOS - VALIDACIONES Y AUTENTICACIÓN
# ============================================================

# 1. Listar cursos sin autenticación
GET {{base_url}}/api/cursos
HTTP 401

# 2. Crear curso sin autenticación
POST {{base_url}}/api/cursos
Content-Type: application/json

{
  "escuela": "Escuela de prueba",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 401

# 3. Registrar docente de prueba
POST {{base_url}}/api/auth/register
Content-Type: application/json

{
  "email": "validaciones-{{newUuid}}@example.com",
  "password": "HurlTest123!"
}
HTTP 201

[Captures]
email: jsonpath "$.data.user.email"

# 4. Iniciar sesión
POST {{base_url}}/api/auth/login
Content-Type: application/json

{
  "email": "{{email}}",
  "password": "HurlTest123!"
}
HTTP 200

[Captures]
access_token: jsonpath "$.data.accessToken"

# 5. Escuela vacía
POST {{base_url}}/api/cursos
Authorization: Bearer {{access_token}}
Content-Type: application/json

{
  "escuela": "   ",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 400

# 6. Año lectivo fuera de rango
POST {{base_url}}/api/cursos
Authorization: Bearer {{access_token}}
Content-Type: application/json

{
  "escuela": "Escuela de prueba",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 1999
}
HTTP 400

# 7. Propiedad adicional no permitida
POST {{base_url}}/api/cursos
Authorization: Bearer {{access_token}}
Content-Type: application/json

{
  "escuela": "Escuela de prueba",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 2026,
  "usuario_id": 1
}
HTTP 400

# 8. Campo obligatorio faltante
POST {{base_url}}/api/cursos
Authorization: Bearer {{access_token}}
Content-Type: application/json

{
  "escuela": "Escuela de prueba",
  "nombre_curso": "6to A",
  "anio_lectivo": 2026
}
HTTP 400

# 9. ID no numérico
GET {{base_url}}/api/cursos/abc
Authorization: Bearer {{access_token}}
HTTP 400

# 10. ID cero
GET {{base_url}}/api/cursos/0
Authorization: Bearer {{access_token}}
HTTP 400

# 11. ID inexistente
GET {{base_url}}/api/cursos/999999999
Authorization: Bearer {{access_token}}
HTTP 404

# 12. PUT con ID inválido
PUT {{base_url}}/api/cursos/abc
Authorization: Bearer {{access_token}}
Content-Type: application/json

{
  "escuela": "Escuela de prueba",
  "nombre_curso": "6to A",
  "materia": "Matemática",
  "anio_lectivo": 2026
}
HTTP 400
