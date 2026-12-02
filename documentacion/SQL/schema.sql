
-- =====================================================================
-- GESTION DE NOTAS
-- Base de datos: MySQL 8.0.16+
-- Motor: InnoDB
-- Charset: utf8mb4
-- =====================================================================

CREATE DATABASE IF NOT EXISTS gestion_notas
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

USE gestion_notas;


-- =====================================================================
-- 1. USUARIOS
-- =====================================================================

CREATE TABLE usuario (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(254) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email_verificado BOOLEAN NOT NULL DEFAULT FALSE,
    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY uq_usuario_email (email)
) ENGINE = InnoDB;


-- =====================================================================
-- 2. SESIONES
-- =====================================================================

CREATE TABLE sesion (
    id CHAR(64) PRIMARY KEY,
    usuario_id BIGINT UNSIGNED NOT NULL,
    csrf_hash CHAR(64) NOT NULL,
    creada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ultimo_uso DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_sesion_usuario (usuario_id),
    INDEX idx_sesion_ultimo_uso (ultimo_uso),

    CONSTRAINT fk_sesion_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuario(id)
        ON DELETE CASCADE
) ENGINE = InnoDB;


-- =====================================================================
-- 3. TOKENS DE EMAIL Y RECUPERACION
-- =====================================================================

CREATE TABLE token_email (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    usuario_id BIGINT UNSIGNED NOT NULL,
    token_hash CHAR(64) NOT NULL,

    tipo ENUM('verificacion', 'reset_password') NOT NULL,

    expira_en DATETIME NOT NULL,
    usado_en DATETIME NULL,
    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY uq_token_email_hash (token_hash),
    INDEX idx_token_usuario_tipo (usuario_id, tipo),
    INDEX idx_token_expiracion (expira_en),

    CONSTRAINT fk_token_email_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuario(id)
        ON DELETE CASCADE
) ENGINE = InnoDB;


-- =====================================================================
-- 4. CURSOS
-- =====================================================================

CREATE TABLE curso (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    usuario_id BIGINT UNSIGNED NOT NULL,

    escuela VARCHAR(150) NOT NULL,
    nombre_curso VARCHAR(80) NOT NULL,
    materia VARCHAR(120) NOT NULL,
    anio_lectivo SMALLINT UNSIGNED NOT NULL,

    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY uq_curso_docente (
        usuario_id,
        escuela,
        nombre_curso,
        materia,
        anio_lectivo
    ),

    UNIQUE KEY uq_curso_id_usuario (id, usuario_id),

    INDEX idx_curso_anio (
        usuario_id,
        anio_lectivo
    ),

    CONSTRAINT fk_curso_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuario(id)
        ON DELETE RESTRICT
) ENGINE = InnoDB;


-- =====================================================================
-- 5. ALUMNOS
-- =====================================================================

CREATE TABLE alumno (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    usuario_id BIGINT UNSIGNED NOT NULL,

    apellido VARCHAR(100) NOT NULL,
    nombre VARCHAR(100) NOT NULL,

    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY uq_alumno_id_usuario (
        id,
        usuario_id
    ),

    INDEX idx_alumno_nombre (
        usuario_id,
        apellido,
        nombre
    ),

    CONSTRAINT fk_alumno_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuario(id)
        ON DELETE RESTRICT
) ENGINE = InnoDB;


-- =====================================================================
-- 6. INSCRIPCIONES
-- =====================================================================

CREATE TABLE inscripcion (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    usuario_id BIGINT UNSIGNED NOT NULL,
    alumno_id BIGINT UNSIGNED NOT NULL,
    curso_id BIGINT UNSIGNED NOT NULL,

    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY uq_inscripcion_alumno_curso (
        alumno_id,
        curso_id
    ),

    UNIQUE KEY uq_inscripcion_id_curso (
        id,
        curso_id
    ),

    UNIQUE KEY uq_inscripcion_id_curso_usuario (
        id,
        curso_id,
        usuario_id
    ),

    INDEX idx_inscripcion_curso (curso_id),
    INDEX idx_inscripcion_alumno (alumno_id),

    CONSTRAINT fk_inscripcion_alumno
        FOREIGN KEY (alumno_id, usuario_id)
        REFERENCES alumno(id, usuario_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_inscripcion_curso
        FOREIGN KEY (curso_id, usuario_id)
        REFERENCES curso(id, usuario_id)
        ON DELETE RESTRICT
) ENGINE = InnoDB;


-- =====================================================================
-- 7. ESTADO DE LOS CUATRIMESTRES
-- =====================================================================

CREATE TABLE cuatrimestre_estado (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    curso_id BIGINT UNSIGNED NOT NULL,
    cuatrimestre TINYINT UNSIGNED NOT NULL,

    estado ENUM('abierto', 'cerrado')
        NOT NULL DEFAULT 'abierto',

    cerrado_en DATETIME NULL,

    UNIQUE KEY uq_cuatrimestre_curso (
        curso_id,
        cuatrimestre
    ),

    CONSTRAINT chk_cuatrimestre_numero
        CHECK (cuatrimestre IN (1, 2)),

    CONSTRAINT chk_cuatrimestre_fecha
        CHECK (
            (estado = 'abierto' AND cerrado_en IS NULL)
            OR
            (estado = 'cerrado' AND cerrado_en IS NOT NULL)
        ),

    CONSTRAINT fk_cuatrimestre_curso
        FOREIGN KEY (curso_id)
        REFERENCES curso(id)
        ON DELETE RESTRICT
) ENGINE = InnoDB;


-- =====================================================================
-- 8. EVALUACIONES
-- =====================================================================

CREATE TABLE evaluacion (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    curso_id BIGINT UNSIGNED NOT NULL,
    cuatrimestre TINYINT UNSIGNED NOT NULL,

    titulo VARCHAR(150) NOT NULL,
    fecha DATE NOT NULL,
    orden SMALLINT UNSIGNED NOT NULL DEFAULT 1,

    tipo ENUM('original', 'recuperatorio')
        NOT NULL DEFAULT 'original',

    evaluacion_base_id BIGINT UNSIGNED NULL,

    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY uq_evaluacion_id_curso (
        id,
        curso_id
    ),

    UNIQUE KEY uq_evaluacion_id_curso_cuatri (
        id,
        curso_id,
        cuatrimestre
    ),

    UNIQUE KEY uq_evaluacion_recuperatorio (
        evaluacion_base_id
    ),

    INDEX idx_evaluacion_curso_cuatri (
        curso_id,
        cuatrimestre,
        fecha,
        orden
    ),

    CONSTRAINT chk_evaluacion_cuatrimestre
        CHECK (cuatrimestre IN (1, 2)),

    CONSTRAINT chk_evaluacion_tipo_base
        CHECK (
            (tipo = 'original' AND evaluacion_base_id IS NULL)
            OR
            (tipo = 'recuperatorio' AND evaluacion_base_id IS NOT NULL)
        ),

    CONSTRAINT chk_evaluacion_orden
        CHECK (orden >= 1),

    CONSTRAINT fk_evaluacion_curso
        FOREIGN KEY (curso_id)
        REFERENCES curso(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_evaluacion_cuatrimestre
        FOREIGN KEY (curso_id, cuatrimestre)
        REFERENCES cuatrimestre_estado(curso_id, cuatrimestre)
        ON DELETE RESTRICT,

    CONSTRAINT fk_evaluacion_base
        FOREIGN KEY (
            evaluacion_base_id,
            curso_id,
            cuatrimestre
        )
        REFERENCES evaluacion (
            id,
            curso_id,
            cuatrimestre
        )
        ON DELETE RESTRICT
) ENGINE = InnoDB;


-- TRIGGER: VALIDAR RECUPERATORIO AL INSERTAR

DELIMITER //

CREATE TRIGGER trg_evaluacion_base_original_insert
BEFORE INSERT ON evaluacion
FOR EACH ROW
BEGIN
    IF NEW.tipo = 'recuperatorio' THEN

        IF NOT EXISTS (
            SELECT 1
            FROM evaluacion
            WHERE id = NEW.evaluacion_base_id
              AND tipo = 'original'
              AND curso_id = NEW.curso_id
              AND cuatrimestre = NEW.cuatrimestre
        ) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT =
                    'El recuperatorio debe referenciar una evaluacion original del mismo curso y cuatrimestre';
        END IF;

    END IF;
END //


-- TRIGGER: VALIDAR RECUPERATORIO AL ACTUALIZAR

CREATE TRIGGER trg_evaluacion_base_original_update
BEFORE UPDATE ON evaluacion
FOR EACH ROW
BEGIN
    -- Impedir autorreferencia.
    IF NEW.evaluacion_base_id IS NOT NULL
       AND NEW.evaluacion_base_id = NEW.id THEN

        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT =
                'Una evaluacion no puede referenciarse a si misma';

    END IF;

    -- Proteger originales que ya tienen recuperatorio.
    IF OLD.tipo = 'original' AND NEW.tipo <> 'original' THEN

        IF EXISTS (
            SELECT 1
            FROM evaluacion
            WHERE evaluacion_base_id = OLD.id
        ) THEN

            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT =
                    'No se puede modificar el tipo de una evaluacion que tiene un recuperatorio asociado';

        END IF;

    END IF;

    -- Validar la evaluación original referenciada.
    IF NEW.tipo = 'recuperatorio' THEN

        IF NOT EXISTS (
            SELECT 1
            FROM evaluacion
            WHERE id = NEW.evaluacion_base_id
              AND tipo = 'original'
              AND curso_id = NEW.curso_id
              AND cuatrimestre = NEW.cuatrimestre
        ) THEN

            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT =
                    'El recuperatorio debe referenciar una evaluacion original del mismo curso y cuatrimestre';

        END IF;

    END IF;
END //

DELIMITER ;


-- =====================================================================
-- 9. NOTAS
-- =====================================================================

CREATE TABLE nota (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    curso_id BIGINT UNSIGNED NOT NULL,
    inscripcion_id BIGINT UNSIGNED NOT NULL,
    evaluacion_id BIGINT UNSIGNED NOT NULL,

    estado ENUM('calificada', 'ausente', 'sin_nota')
        NOT NULL DEFAULT 'sin_nota',

    valor DECIMAL(4,2) NULL,

    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_nota_inscripcion_evaluacion (
        inscripcion_id,
        evaluacion_id
    ),

    INDEX idx_nota_evaluacion (evaluacion_id),
    INDEX idx_nota_curso (curso_id),

    CONSTRAINT chk_nota_estado_valor
        CHECK (
            (
                estado = 'calificada'
                AND valor IS NOT NULL
                AND valor >= 1.00
                AND valor <= 10.00
            )
            OR
            (
                estado IN ('ausente', 'sin_nota')
                AND valor IS NULL
            )
        ),

    CONSTRAINT fk_nota_inscripcion
        FOREIGN KEY (inscripcion_id, curso_id)
        REFERENCES inscripcion(id, curso_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_nota_evaluacion
        FOREIGN KEY (evaluacion_id, curso_id)
        REFERENCES evaluacion(id, curso_id)
        ON DELETE RESTRICT
) ENGINE = InnoDB;


-- =====================================================================
-- 10. RITE CUATRIMESTRAL
-- =====================================================================

CREATE TABLE rite (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    inscripcion_id BIGINT UNSIGNED NOT NULL,
    curso_id BIGINT UNSIGNED NOT NULL,
    cuatrimestre TINYINT UNSIGNED NOT NULL,

    estado ENUM('TEA', 'TEP', 'TED') NOT NULL,

    origen ENUM('automatico', 'manual') NOT NULL,

    actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_rite_inscripcion_cuatrimestre (
        inscripcion_id,
        cuatrimestre
    ),

    INDEX idx_rite_curso_cuatrimestre (
        curso_id,
        cuatrimestre
    ),

    CONSTRAINT chk_rite_ted_manual
        CHECK (estado <> 'TED' OR origen = 'manual'),

    CONSTRAINT fk_rite_inscripcion
        FOREIGN KEY (inscripcion_id, curso_id)
        REFERENCES inscripcion(id, curso_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_rite_cuatrimestre
        FOREIGN KEY (curso_id, cuatrimestre)
        REFERENCES cuatrimestre_estado(curso_id, cuatrimestre)
        ON DELETE RESTRICT
) ENGINE = InnoDB;


-- =====================================================================
-- 11. INTENSIFICACION
-- =====================================================================

CREATE TABLE intensificacion (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    inscripcion_id BIGINT UNSIGNED NOT NULL,
    curso_id BIGINT UNSIGNED NOT NULL,
    cuatrimestre TINYINT UNSIGNED NOT NULL,

    nota TINYINT UNSIGNED NULL,

    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_intensificacion_inscripcion (
        inscripcion_id,
        cuatrimestre
    ),

    CONSTRAINT chk_intensificacion_nota
        CHECK (nota IS NULL OR nota BETWEEN 1 AND 10),

    CONSTRAINT fk_intensificacion_inscripcion
        FOREIGN KEY (inscripcion_id, curso_id)
        REFERENCES inscripcion(id, curso_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_intensificacion_cuatrimestre
        FOREIGN KEY (curso_id, cuatrimestre)
        REFERENCES cuatrimestre_estado(curso_id, cuatrimestre)
        ON DELETE RESTRICT
) ENGINE = InnoDB;


-- =====================================================================
-- 12. AUDITORIA DE CUATRIMESTRES
-- =====================================================================

CREATE TABLE auditoria_cuatrimestre (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    curso_id BIGINT UNSIGNED NOT NULL,
    usuario_id BIGINT UNSIGNED NOT NULL,
    cuatrimestre TINYINT UNSIGNED NOT NULL,

    accion ENUM('cierre', 'reapertura') NOT NULL,

    motivo VARCHAR(500) NULL,

    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_auditoria_cuatrimestre (
        curso_id,
        cuatrimestre,
        creado_en
    ),

    CONSTRAINT chk_auditoria_cuatrimestre_numero
        CHECK (cuatrimestre IN (1, 2)),

    CONSTRAINT chk_auditoria_reapertura_motivo
        CHECK (
            accion <> 'reapertura'
            OR (
                motivo IS NOT NULL
                AND CHAR_LENGTH(TRIM(motivo)) >= 5
            )
        ),

    CONSTRAINT fk_auditoria_cuatrimestre_curso
        FOREIGN KEY (curso_id, usuario_id)
        REFERENCES curso(id, usuario_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_auditoria_cuatrimestre_estado
        FOREIGN KEY (curso_id, cuatrimestre)
        REFERENCES cuatrimestre_estado(curso_id, cuatrimestre)
        ON DELETE RESTRICT
) ENGINE = InnoDB;


-- =====================================================================
-- 13. ESTADO DE CIERRE DEL RITE ANUAL POR CURSO
-- =====================================================================

CREATE TABLE rite_anual_curso (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    curso_id BIGINT UNSIGNED NOT NULL,
    usuario_id BIGINT UNSIGNED NOT NULL,

    estado ENUM('abierto', 'cerrado')
        NOT NULL DEFAULT 'abierto',

    cerrado_en DATETIME NULL,

    UNIQUE KEY uq_rite_anual_curso (curso_id),

    CONSTRAINT chk_rite_anual_curso_fecha
        CHECK (
            (estado = 'abierto' AND cerrado_en IS NULL)
            OR
            (estado = 'cerrado' AND cerrado_en IS NOT NULL)
        ),

    CONSTRAINT fk_rite_anual_curso
        FOREIGN KEY (curso_id, usuario_id)
        REFERENCES curso(id, usuario_id)
        ON DELETE RESTRICT
) ENGINE = InnoDB;


-- =====================================================================
-- 14. RITE ANUAL DEFINITIVO
-- =====================================================================

CREATE TABLE rite_anual (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    inscripcion_id BIGINT UNSIGNED NOT NULL,
    curso_id BIGINT UNSIGNED NOT NULL,

    estado ENUM('TEA', 'TEP', 'TED') NOT NULL,

    origen ENUM('manual') NOT NULL DEFAULT 'manual',

    actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_rite_anual_inscripcion (
        inscripcion_id
    ),

    INDEX idx_rite_anual_curso (curso_id),

    CONSTRAINT fk_rite_anual_inscripcion
        FOREIGN KEY (inscripcion_id, curso_id)
        REFERENCES inscripcion(id, curso_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_rite_anual_estado_curso
        FOREIGN KEY (curso_id)
        REFERENCES rite_anual_curso(curso_id)
        ON DELETE RESTRICT
) ENGINE = InnoDB;


-- =====================================================================
-- 15. AUDITORIA DE MODIFICACIONES DEL RITE ANUAL
-- =====================================================================

CREATE TABLE auditoria_rite_anual (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    inscripcion_id BIGINT UNSIGNED NOT NULL,
    curso_id BIGINT UNSIGNED NOT NULL,
    usuario_id BIGINT UNSIGNED NOT NULL,

    accion ENUM('modificacion')
        NOT NULL DEFAULT 'modificacion',

    estado_anterior ENUM('TEA', 'TEP', 'TED') NULL,
    estado_nuevo ENUM('TEA', 'TEP', 'TED') NULL,

    motivo VARCHAR(500) NULL,

    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_auditoria_rite_inscripcion (
        inscripcion_id,
        creado_en
    ),

    CONSTRAINT fk_auditoria_rite_inscripcion
        FOREIGN KEY (inscripcion_id, curso_id, usuario_id)
        REFERENCES inscripcion(id, curso_id, usuario_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_auditoria_rite_curso_abierto
        FOREIGN KEY (curso_id)
        REFERENCES rite_anual_curso(curso_id)
        ON DELETE RESTRICT
) ENGINE = InnoDB;


-- =====================================================================
-- 16. AUDITORIA DE CIERRE Y REAPERTURA DEL RITE ANUAL
-- =====================================================================

CREATE TABLE auditoria_rite_anual_curso (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    curso_id BIGINT UNSIGNED NOT NULL,
    usuario_id BIGINT UNSIGNED NOT NULL,

    accion ENUM('cierre', 'reapertura') NOT NULL,

    motivo VARCHAR(500) NULL,

    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_auditoria_rite_curso (
        curso_id,
        creado_en
    ),

    CONSTRAINT chk_auditoria_rite_reapertura_motivo
        CHECK (
            accion <> 'reapertura'
            OR (
                motivo IS NOT NULL
                AND CHAR_LENGTH(TRIM(motivo)) >= 5
            )
        ),

    CONSTRAINT fk_auditoria_rite_curso
        FOREIGN KEY (curso_id, usuario_id)
        REFERENCES curso(id, usuario_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_auditoria_rite_curso_estado
        FOREIGN KEY (curso_id)
        REFERENCES rite_anual_curso(curso_id)
        ON DELETE RESTRICT
) ENGINE = InnoDB;


-- =====================================================================
-- 17. ACTIVIDAD RECIENTE DEL DASHBOARD
-- =====================================================================

CREATE TABLE auditoria_actividad (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    usuario_id BIGINT UNSIGNED NOT NULL,
    curso_id BIGINT UNSIGNED NOT NULL,
    inscripcion_id BIGINT UNSIGNED NULL,

    tipo ENUM(
        'evaluacion_creada',
        'nota_cargada',
        'nota_modificada',
        'intensificacion_cargada',
        'cuatrimestre_cerrado',
        'cuatrimestre_reabierto',
        'rite_anual_modificado',
        'rite_anual_cerrado',
        'rite_anual_reabierto'
    ) NOT NULL,

    descripcion VARCHAR(300) NOT NULL,

    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_actividad_usuario_fecha (
        usuario_id,
        creado_en
    ),

    INDEX idx_actividad_curso (curso_id),

    CONSTRAINT fk_actividad_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuario(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_actividad_curso
        FOREIGN KEY (curso_id, usuario_id)
        REFERENCES curso(id, usuario_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_actividad_inscripcion
        FOREIGN KEY (inscripcion_id, curso_id, usuario_id)
        REFERENCES inscripcion(id, curso_id, usuario_id)
        ON DELETE RESTRICT
) ENGINE = InnoDB;


-- =====================================================================
-- FIN DEL SCHEMA
-- =====================================================================
