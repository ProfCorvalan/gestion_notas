# GestionApp · Guía de pasos (OpenAPI por objetivos)

Trabajá **un archivo por vez, en orden**. Cada YAML empieza con una cabecera
de comentarios: objetivo, tablas a crear, qué programar en backend y front,
y un checklist **LISTO CUANDO**. No pases al siguiente hasta tildar todo.

Stack: Node + Express (API), MySQL, React (front).

## Orden de los pasos

| # | Archivo | Objetivo | Depende de |
|---|---------|----------|------------|
| 00 | `00-common.yaml` | Convenciones y piezas compartidas (solo leer) | - |
| 01 | `01-sesion.yaml` | Registro, login, logout, sesión por inactividad | - |
| 02 | `02-email.yaml` | Verificar email y recuperar contraseña | 01 |
| 03 | `03-cursos.yaml` | Dashboard: crear/editar/borrar cursos | 01-02 |
| 04 | `04-alumnos.yaml` | Alumnos: alta, edición, baja, copiar matrícula | 03 |
| 05 | `05-importacion-csv.yaml` | Importar alumnos desde CSV | 04 |
| 06 | `06-evaluaciones.yaml` | Columnas de evaluación por cuatrimestre | 03 |
| 07 | `07-notas.yaml` | Notas, recuperatorio, estados, nota vigente | 04, 06 |
| 08 | `08-cierre-evaluacion-y-planilla.yaml` | Cerrar/reabrir evaluación + planilla con promedios | 07 |
| 09 | `09-cuatrimestre-y-rite.yaml` | Cuatrimestral, intensificación, cierre, RITE | 08 |
| 10 | `10-grafico.yaml` | Gráfico de barras por evaluación | 08 |
| 11 | `11-exportacion-pdf.yaml` | PDF: planilla + gráfico | 08-10 |

## Ritmo de cada paso

1. Leer la cabecera del YAML completa.
2. Crear las tablas indicadas.
3. Implementar los endpoints (el YAML es el contrato: rutas, cuerpos, códigos).
4. Probar con el checklist (Thunder Client, Postman o curl).
5. Armar la pantalla del front.
6. `git commit -m "paso NN completo"`.

## Cómo ver/validar los YAML

Los pasos usan `$ref: './00-common.yaml#/...'`, así que **los archivos deben
estar en la misma carpeta**. El editor web de Swagger NO resuelve archivos
locales; usá Redocly:

```bash
npx @redocly/cli lint 01-sesion.yaml
npx @redocly/cli preview-docs 01-sesion.yaml
# opcional, al final: un único archivo unificado
npx @redocly/cli bundle 01-sesion.yaml -o bundle-01.yaml
```

## Decisiones tomadas al bajar el diseño a API (vetá lo que no cierre)

1. **Fila inexistente = nota pendiente.** No se crean filas vacías; el GET las completa.
2. **No se puede inscribir un alumno si el curso tiene evaluaciones cerradas** (409). Flujo: reabrir -> cargar alumno -> cargar sus notas (o exento) -> cerrar. Garantiza que "cerrada" siempre significa "sin pendientes".
3. **Con el cuatrimestre cerrado**, reabrir una evaluación o cambiar notas/cuatrimestral/intensificación/modo lo marca `desactualizado`; `POST .../cerrar` otra vez = recierre. **Reabrir el cuatrimestre** pone en null los RITE automáticos y conserva los manuales.
4. **Sesiones en una tabla del servidor** (no JWT): inactividad 1 h, tope absoluto 12 h.
5. **Gráfico:** una `nota_recu` cuenta aunque la prueba figure ausente; el ausente sin recu no cuenta.
6. **Alumno sin promedio** (todas sus evaluaciones exentas): el cierre no le asigna RITE (queda null; lo decide el docente).

## Reglas de cálculo (referencia única)

Todo en **centésimas enteras** (6,5 = 650). Sea `S` la suma de notas vigentes
(ausente = 0, exento no cuenta), `n` las evaluaciones cerradas donde el alumno
no está exento, `C` la cuatrimestral.

| Modo | Promedio | TEA si (comparación exacta, `> 6,5`) |
|------|----------|--------------------------------------|
| sin cuatrimestral | `S / n` | `2·S > 1300·n` |
| `nota_mas` | `(S + C) / (n + 1)` | `2·(S + C) > 1300·(n + 1)` |
| `porcentaje_50` | `(S/n + C) / 2` | `S + n·C > 1300·n` |

- Intensificación `>= 7` fuerza TEA sin cambiar el promedio. TED es siempre manual.
- Lo que se muestra se redondea a 2 decimales (mitad hacia arriba), pero la decisión usa el valor exacto.
- RITE final: aprobado si ambos cuatrimestres son TEA; desaprobado si alguno ya es TEP/TED; si no, pendiente.
