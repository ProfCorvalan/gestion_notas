
# ==================================================
# 1. Registrar docente A
# ==================================================

POST {{base_url}}/api/auth/register
Content-Type: application/json
{
    "email": "docente-a-{{newUuid}}@example.com",
    "password": "{{test_password}}"
}
HTTP 201
[Captures]
email_a: jsonpath "$.data.user.email"

# Login docente A
POST {{base_url}}/api/auth/login
Content-Type: application/json
{
    "email": "{{email_a}}",
    "password": "{{test_password}}"
}
HTTP 200
[Captures]
token_a: jsonpath "$.data.accessToken"

# ==================================================
# 2. Registrar docente B
# ==================================================

POST {{base_url}}/api/auth/register
Content-Type: application/json
{
    "email": "docente-b-{{newUuid}}@example.com",
    "password": "{{test_password}}"
}
HTTP 201
[Captures]
email_b: jsonpath "$.data.user.email"

# Login docente B
POST {{base_url}}/api/auth/login
Content-Type: application/json
{
    "email": "{{email_b}}",
    "password": "{{test_password}}"
}
HTTP 200
[Captures]
token_b: jsonpath "$.data.accessToken"

# ==================================================
# 3. Docente A crea un curso
# ==================================================

POST {{base_url}}/api/cursos
Authorization: Bearer {{token_a}}
Content-Type: application/json
{
    "escuela": "Escuela Hurl A",
    "nombre_curso": "6to A",
    "materia": "Matemática",
    "anio_lectivo": 2026
}
HTTP 201
[Captures]
course_id: jsonpath "$.data.id"

# ==================================================
# 4. Rechazar curso duplicado
# ==================================================

POST {{base_url}}/api/cursos
Authorization: Bearer {{token_a}}
Content-Type: application/json
{
    "escuela": "Escuela Hurl A",
    "nombre_curso": "6to A",
    "materia": "Matemática",
    "anio_lectivo": 2026
}
HTTP 409

# ==================================================
# 5. Operaciones permitidas para A
# ==================================================

GET {{base_url}}/api/cursos
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data" exists

GET {{base_url}}/api/cursos/{{course_id}}
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data.id" == "{{course_id}}"

PUT {{base_url}}/api/cursos/{{course_id}}
Authorization: Bearer {{token_a}}
Content-Type: application/json
{
    "escuela": "Escuela Hurl A",
    "nombre_curso": "6to B",
    "materia": "Matemática",
    "anio_lectivo": 2026
}
HTTP 200

# ==================================================
# 6. Aislamiento: docente B no puede acceder
# ==================================================

GET {{base_url}}/api/cursos/{{course_id}}
Authorization: Bearer {{token_b}}
HTTP 404

PUT {{base_url}}/api/cursos/{{course_id}}
Authorization: Bearer {{token_b}}
Content-Type: application/json
{
    "escuela": "Escuela Hurl B",
    "nombre_curso": "6to C",
    "materia": "Matemática",
    "anio_lectivo": 2026
}
HTTP 404

DELETE {{base_url}}/api/cursos/{{course_id}}
Authorization: Bearer {{token_b}}
HTTP 404

# ==================================================
# 7. Verificar que A conserva el curso
# ==================================================

GET {{base_url}}/api/cursos/{{course_id}}
Authorization: Bearer {{token_a}}
HTTP 200
[Asserts]
jsonpath "$.data.nombre_curso" == "6to B"

# ==================================================
# 8. Eliminar curso propio
# ==================================================

DELETE {{base_url}}/api/cursos/{{course_id}}
Authorization: Bearer {{token_a}}
HTTP 200
