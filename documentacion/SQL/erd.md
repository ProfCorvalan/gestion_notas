```mermaid
erDiagram
    USUARIO {
        BIGINT id PK
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR nombre
        BOOLEAN email_verificado
        DATETIME creado_en
        DATETIME actualizado_en
    }

    SESION {
        BIGINT id PK
        BIGINT usuario_id FK
        VARCHAR token_hash
        DATETIME expira_en
        DATETIME creado_en
    }

    TOKEN_EMAIL {
        BIGINT id PK
        BIGINT usuario_id FK
        VARCHAR token_hash
        ENUM tipo
        DATETIME expira_en
        DATETIME usado_en
    }

    CURSO {
        BIGINT id PK
        BIGINT usuario_id FK
        VARCHAR escuela
        VARCHAR curso
        VARCHAR materia
        SMALLINT anio_lectivo
    }

    ALUMNO {
        BIGINT id PK
        BIGINT usuario_id FK
        VARCHAR apellido
        VARCHAR nombre
        VARCHAR dni
    }

    INSCRIPCION {
        BIGINT id PK
        BIGINT alumno_id FK
        BIGINT curso_id FK
        BIGINT usuario_id FK
    }

    CUATRIMESTRE_ESTADO {
        BIGINT id PK
        BIGINT curso_id FK
        TINYINT cuatrimestre
        ENUM estado
        DATETIME cerrado_en
    }

    EVALUACION {
        BIGINT id PK
        BIGINT curso_id FK
        TINYINT cuatrimestre
        VARCHAR titulo
        DATE fecha
        SMALLINT orden
        ENUM tipo
        BIGINT evaluacion_base_id FK
    }

    NOTA {
        BIGINT id PK
        BIGINT curso_id FK
        BIGINT inscripcion_id FK
        BIGINT evaluacion_id FK
        ENUM estado
        DECIMAL valor
    }

    RITE {
        BIGINT id PK
        BIGINT inscripcion_id FK
        BIGINT curso_id FK
        TINYINT cuatrimestre
        ENUM estado
        ENUM origen
    }

    INTENSIFICACION {
        BIGINT id PK
        BIGINT inscripcion_id FK
        BIGINT curso_id FK
        TINYINT cuatrimestre
        TINYINT nota
    }

    AUDITORIA_CUATRIMESTRE {
        BIGINT id PK
        BIGINT curso_id FK
        BIGINT usuario_id FK
        TINYINT cuatrimestre
        ENUM accion
        VARCHAR motivo
        DATETIME creado_en
    }

    RITE_ANUAL_CURSO {
        BIGINT id PK
        BIGINT curso_id FK
        BIGINT usuario_id FK
        ENUM estado
        DATETIME cerrado_en
    }

    RITE_ANUAL {
        BIGINT id PK
        BIGINT inscripcion_id FK
        BIGINT curso_id FK
        ENUM estado
        ENUM origen
    }

    AUDITORIA_RITE_ANUAL {
        BIGINT id PK
        BIGINT inscripcion_id FK
        BIGINT curso_id FK
        BIGINT usuario_id FK
        ENUM accion
        ENUM estado_anterior
        ENUM estado_nuevo
        VARCHAR motivo
        DATETIME creado_en
    }

    AUDITORIA_RITE_ANUAL_CURSO {
        BIGINT id PK
        BIGINT curso_id FK
        BIGINT usuario_id FK
        ENUM accion
        VARCHAR motivo
        DATETIME creado_en
    }

    AUDITORIA_ACTIVIDAD {
        BIGINT id PK
        BIGINT usuario_id FK
        BIGINT curso_id FK
        BIGINT inscripcion_id FK
        ENUM tipo
        VARCHAR descripcion
        DATETIME creado_en
    }

    USUARIO ||--o{ SESION : tiene
    USUARIO ||--o{ TOKEN_EMAIL : genera
    USUARIO ||--o{ CURSO : crea
    USUARIO ||--o{ ALUMNO : registra

    ALUMNO ||--o{ INSCRIPCION : posee
    CURSO ||--o{ INSCRIPCION : contiene

    CURSO ||--|{ CUATRIMESTRE_ESTADO : tiene
    CURSO ||--o{ EVALUACION : define
    EVALUACION ||--o{ NOTA : recibe
    INSCRIPCION ||--o{ NOTA : obtiene

    EVALUACION o|--o| EVALUACION : recuperatorio_de

    INSCRIPCION ||--o{ RITE : tiene
    CURSO ||--o{ RITE : corresponde

    INSCRIPCION ||--o{ INTENSIFICACION : registra
    CURSO ||--o{ INTENSIFICACION : corresponde

    CURSO ||--o{ AUDITORIA_CUATRIMESTRE : registra
    USUARIO ||--o{ AUDITORIA_CUATRIMESTRE : realiza

    CURSO ||--|| RITE_ANUAL_CURSO : configura
    RITE_ANUAL_CURSO ||--o{ RITE_ANUAL : contiene
    INSCRIPCION ||--o| RITE_ANUAL : recibe

    INSCRIPCION ||--o{ AUDITORIA_RITE_ANUAL : registra
    CURSO ||--o{ AUDITORIA_RITE_ANUAL : corresponde
    USUARIO ||--o{ AUDITORIA_RITE_ANUAL : realiza

    RITE_ANUAL_CURSO ||--o{ AUDITORIA_RITE_ANUAL_CURSO : registra
    USUARIO ||--o{ AUDITORIA_RITE_ANUAL_CURSO : realiza

    USUARIO ||--o{ AUDITORIA_ACTIVIDAD : genera
    CURSO o|--o{ AUDITORIA_ACTIVIDAD : corresponde
    INSCRIPCION o|--o{ AUDITORIA_ACTIVIDAD : corresponde
```
