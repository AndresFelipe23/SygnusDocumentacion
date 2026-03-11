# Proceso de Consulta de Cupo — SYGNUS CREMIL

---

## Que es la Consulta de Cupo

La **Consulta de Cupo** es el proceso mediante el cual un tercero (operador financiero) o un usuario de entidad verifica cuanto descuento de nomina tiene disponible un beneficiario (funcionario) para adquirir nuevas obligaciones de libranza.

El **cupo disponible** (`Disponibilidad`) representa el margen economico que le queda al funcionario en su nomina para asumir nuevas cuotas, teniendo en cuenta:
- Su salario basico
- Los descuentos ya comprometidos con otras libranzas activas
- Los limites configurados por la entidad

> La consulta de cupo es un **requisito previo obligatorio** para capturar una novedad de tipo **Ingreso (I)**. Sin haberla realizado, el sistema bloquea el ingreso de la libranza.

---

## Quien puede consultar cupo

| Rol | Flujo permitido | Observacion |
|-----|----------------|-------------|
| **AdministradorTercero** | ValidaciondeCupo / Consultacupo | Segun configuracion del tercero |
| **UsuarioTercero** | ValidaciondeCupo / Consultacupo | Segun configuracion del tercero |
| **AdministradorEntidad** | ValidaciondeCupo / Consultacupo | Siempre puede consultar |
| **OperadorEntidad** | ValidaciondeCupo / Consultacupo | Siempre puede consultar |
| **UsuarioEntidad** | ValidaciondeCupo / Consultacupo | Siempre puede consultar |
| **AuditorEntidad** | Solo consulta / reportes | No captura novedades |
| **Administrador** | Reportes de consultas | Supervision general |

La diferencia entre usuarios de entidad y tercero en el flujo `ValidaciondeCupo`:
- **Usuario de entidad:** puede consultar siempre sin clave adicional
- **Usuario de tercero:** depende del campo `ter_puedeconsultarcuposinclave` del tercero o de una autorizacion individual por beneficiario

---

## Dos flujos de consulta

El sistema tiene **dos interfaces** para consultar cupo, con diferente nivel de autenticacion:

| Aspecto | ValidaciondeCupo | Consultacupo |
|---------|-----------------|--------------|
| **Ruta** | `/ValidaciondeCupo/` | `/Consultacupo/` |
| **Requiere clave de entidad** | No (si esta autorizado) | Si, siempre |
| **CAPTCHA** | Si | Si |
| **Dirigido a** | Terceros autorizados y entidades | Entidades y terceros con clave |
| **Pasos** | 2 a 3 pasos | 4 pasos |
| **Estado** | Flujo principal activo | Flujo con autenticacion adicional |

---

## Flujo ValidaciondeCupo (sin clave)

### Paso 1 — Identificacion del beneficiario

**Pagina:** `ValidaciondeCupo/frm_validaciondecupo_pasouno.aspx`

**Datos ingresados:**
- Numero de identificacion del beneficiario (`txt_identificacion`)
- Tipo de identificacion (`cmb_tipoidentificacion`): CC, CE, etc.
- Codigo CAPTCHA (`txtVerificationCode`)

**Validaciones en este paso:**

```
1. CAPTCHA debe coincidir con Session("CaptchaVerify")
2. Identificacion no puede estar vacia
3. ¿Tiene mas de una vinculacion?
      SI → redirige a frm_validaciondecupo_vinculacion.aspx
      NO → continua
4. InsertarInformacionCliente() → guarda datos en sesion
5. Validar_Bloqueo_Funcionario()
      Bloqueado → Error: "El afiliado se encuentra bloqueado"
6. EsFuncionarioNuevo() → determina si es nuevo en el sistema
7. ExisteIdentificacionEnVariablesGenerales()
      → Verifica si esta en lista de excepcion IDBeneficiariosExcepcionDeAlivios
8. Informacion personal completa:
      - inper_celular (celular)
      - inper_mail / fun_mail (correo)
      - fun_telefono (telefono)
      SI incompleta → redirige a pagina de actualizacion de datos
9. Si es funcionario nuevo:
      - Verifica si esta dentro del periodo de traslado
      - Verifica si tiene solicitud de traslado activa
      - Si ValidaRegistroEnSygnus = 1: debe estar registrado en Sygnus
```

**Resultado:** Redirige a paso 2 con parametros: `fun_identificacion`, `tipo_identificacion`, `code` (CAPTCHA session)

---

### Paso 2 — Seleccion de entidad y verificacion de autorizacion

**Pagina:** `ValidaciondeCupo/frm_validaciondecupo_pasodos.aspx`

**Logica principal:**

```
1. Validar_ConsultaEntidad() → determina que entidades puede consultar el usuario
2. TieneNovedadesPendientes()
      SI → Bloquear: "Este afiliado se encuentra con libranzas pendientes
           por ingresar; por lo tanto no tiene cupo disponible"
3. PuedeConsultarCupoSinClave(ent_id)
      SI → verificar estado del calendario:
              Calendarionovedad_List_UltimoCerrado()
              ¿Hay periodo activo?
                  SI  → frm_validaciondecupo_pasocuatro.aspx
                  NO  → frm_validaciondecupo_pasocuatro_predisponible.aspx
      NO → frm_validaciondecupo_mensajeautorizacion.aspx
           (Tercero no tiene autorizacion para consultar sin clave)
```

> Si el beneficiario tiene multiples entidades asociadas, en este paso el usuario debe seleccionar una.

---

### Paso 3 (Paso 4 en codigo) — Resultado del cupo

**Pagina:** `ValidaciondeCupo/frm_validaciondecupo_pasocuatro.aspx`

**Logica:**

```
1. Revalidar CAPTCHA
2. Determinar si es usuario de entidad o tercero
3. PuedeConsultarCupoSinClave() → ultima verificacion de autorizacion
4. Verificar estado del calendario (activo vs predisponible)
5. sp_calcular_disponivilidad_nueca(ent_id, ter_id, fun_identificacion, con_id=0, tno_id)
      → Calcula y retorna Disponibilidad (cupo disponible)
6. consultacupo_insert() → registra la consulta en auditoria
7. Cargar info de la entidad (logo, nombre)
8. Mostrar resultado al usuario
```

---

### Diagrama completo del flujo ValidaciondeCupo

```mermaid
flowchart TD
    START(["👤 Usuario ingresa\nidentificación + CAPTCHA\npasouno.aspx"])

    START --> CAP{"CAPTCHA\ncorrecto?"}
    CAP -->|NO| E1["❌ Error de verificación"]
    CAP -->|SÍ| VIN{"¿Múltiples\nvinculaciones?"}

    VIN -->|SÍ| SEL["Seleccionar vinculación\nfrm_validaciondecupo_vinculacion.aspx"]
    VIN -->|NO| SES
    SEL --> SES["InsertarInformacionCliente()\nGuardar datos en sesión"]

    SES --> BLO{"¿Funcionario\nbloqueado?"}
    BLO -->|SÍ| E2["❌ El afiliado se\nencuentra bloqueado"]
    BLO -->|NO| INF{"¿Info personal\ncompleta?\ncelular · email · tel"}

    INF -->|NO| ACT["Redirige a actualizar\ndatos personales"]
    INF -->|SÍ| NEW{"¿Es funcionario\nnuevo?"}

    NEW -->|SÍ| TRA{"¿Dentro del\nperiodo de traslado?\nfn_valida_tiempoparatraslado()"}
    TRA -->|NO| E3["❌ Fuera del periodo\nde traslado"]
    TRA -->|SÍ| PASO2
    NEW -->|NO| PASO2

    PASO2(["📋 PASO 2\nSelección de entidad\npasodos.aspx"])

    PASO2 --> PEN{"¿Novedades\npendientes?\nTieneNovedadesPendientes()"}
    PEN -->|SÍ| E4["❌ Sin cupo disponible\nLibranzas pendientes\npor ingresar"]
    PEN -->|NO| AUTH{"PuedeConsultarCupoSinClave()\n¿Autorizado sin clave?"}

    AUTH -->|NO| E5["⚠️ Tercero no autorizado\nfrm_validaciondecupo_mensajeautorizacion.aspx"]
    AUTH -->|SÍ| PER{"¿Periodo de\nnómina activo?\nCalendarionovedad_List_UltimoCerrado()"}

    PER -->|SÍ| RES(["✅ RESULTADO\nfrm_validaciondecupo_pasocuatro.aspx\nsp_calcular_disponivilidad_nueca()\nconsultacupo_insert()"])
    PER -->|NO| PRE(["📊 RESULTADO PREDISPONIBLE\nfrm_validaciondecupo_pasocuatro_predisponible.aspx\nÚltimo periodo cerrado"])

    style START fill:#dbeafe,stroke:#3b82f6,color:#1e3a8a
    style PASO2 fill:#dbeafe,stroke:#3b82f6,color:#1e3a8a
    style RES fill:#dcfce7,stroke:#16a34a,color:#14532d
    style PRE fill:#fef9c3,stroke:#ca8a04,color:#713f12
    style E1 fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    style E2 fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    style E3 fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    style E4 fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    style E5 fill:#fff7ed,stroke:#ea580c,color:#7c2d12
    style SEL fill:#ede9fe,stroke:#7c3aed,color:#3b0764
    style ACT fill:#ede9fe,stroke:#7c3aed,color:#3b0764
```

---

## Flujo Consultacupo (con clave de entidad)

### Paso 1 — Identificacion del beneficiario

**Pagina:** `Consultacupo/frm_consultarcupo_pasouno.aspx`

Similar al paso 1 de ValidaciondeCupo: ingreso de identificacion y CAPTCHA.

---

### Paso 2 — Seleccion de entidad

**Pagina:** `Consultacupo/frm_consultarcupo_pasodos.aspx`

Si el beneficiario pertenece a mas de una entidad, selecciona cual consultar.

---

### Paso 3 — Validacion de clave de entidad

**Pagina:** `Consultacupo/frm_consultarcupo_pasotres.aspx`

**Logica de autenticacion:**

```
ValidarClaveFuncionario():
  1. Consulta clavesentidad_list con la clave ingresada
  2. Si AutenticacionCrm = 0: valida contra BD local
     Si AutenticacionCrm != 0: valida contra CRM externo
  3. Si clave valida → procede al paso 4
  4. Si invalida → error de autenticacion
```

---

### Paso 4 — Resultado del cupo

**Pagina:** `Consultacupo/frm_consultarcupo_pasocuatro.aspx`

Identico al paso de resultado de ValidaciondeCupo:
- Llama a `sp_calcular_disponivilidad_nueca`
- Registra en auditoria via `consultacupo_insert`
- Muestra disponibilidad al usuario

---

## Autorizacion sin clave: ter_puedeconsultarcuposinclave

Este campo de la tabla `tercero` controla si un operador puede consultar cupo de sus beneficiarios **sin necesidad de ingresar clave de entidad**.

### Comportamiento segun el valor

| Valor | Comportamiento |
|-------|---------------|
| `TRUE (1)` | El tercero tiene permiso general para consultar cupo sin clave para **cualquier** beneficiario |
| `FALSE (0)` o `NULL` | Se evalua autorizacion individual por beneficiario via `fn_ValidaAutorizacionConsultaCupoSinClave` |

### Logica de la funcion `PuedeConsultarCupoSinClave(ent_id)`

```vb
1. Obtener ter_puedeconsultarcuposinclave del tercero actual
2. Si = TRUE:
       Retornar TRUE (puede consultar)
3. Si = FALSE o NULL:
       Llamar fn_ValidaAutorizacionConsultaCupoSinClave(fun_id, ent_id, ter_id)
       Si retorna 1 → Retornar TRUE
       Si retorna 0 → Retornar FALSE → mostrar frm_validaciondecupo_mensajeautorizacion.aspx
```

### Quien configura este campo

El **Administrador** del sistema puede activar o desactivar este permiso para cada tercero desde la administracion de terceros/operadores.

---

## Validaciones aplicadas

Resumen de todas las validaciones en orden de ejecucion:

| # | Validacion | Funcion/SP | Resultado si falla |
|---|-----------|-----------|-------------------|
| 1 | CAPTCHA correcto | `Session("CaptchaVerify")` | Error de verificacion |
| 2 | Identificacion ingresada | Campo requerido | Error de campo vacio |
| 3 | Beneficiario no bloqueado | `Validar_Bloqueo_Funcionario()` / `funcionariosbloqueados_list` | "El afiliado se encuentra bloqueado" |
| 4 | Informacion personal completa | Campos: celular, email, telefono | Redirige a actualizar datos |
| 5 | No tiene novedades pendientes | `TieneNovedadesPendientes()` / `pendientenovedades_list_porfuncionarioentidad` | "Sin cupo disponible - libranzas pendientes" |
| 6 | Autorizacion sin clave | `PuedeConsultarCupoSinClave()` / `fn_ValidaAutorizacionConsultaCupoSinClave` | Redirige a mensaje de autorizacion requerida |
| 7 | Periodo de nomina (activo o predisponible) | `Calendarionovedad_List_UltimoCerrado()` | Flujo predisponible |
| 8 | Funcionario nuevo — validacion traslado | `fn_valida_funcionarionuevo()`, `fn_valida_tiempoparatraslado()` | Segun config ValidaRegistroEnSygnus |

---

## Calculo del cupo disponible

El cupo disponible es calculado por el stored procedure:

### `sp_calcular_disponivilidad_nueca`

**Parametros de entrada:**

| Parametro | Descripcion |
|-----------|-------------|
| `ent_id` | ID de la entidad |
| `ter_id` | ID del tercero (0 si es usuario de entidad) |
| `fun_identificacion` | Cedula del beneficiario |
| `con_id` | ID del concepto (0 = consulta general) |
| `tno_id` | ID del tipo de novedad |

**Que calcula:**

El SP toma como base:
- **Salario basico** del funcionario (`fun_basico`)
- **Descuentos ya comprometidos** en novedades activas aprobadas
- **Configuracion de limites** de la entidad (porcentaje maximo del salario comprometible)

```
Disponibilidad = Limite maximo permitido por entidad
                 - Total de descuentos ya comprometidos activos
```

**Datos retornados:**

| Campo | Descripcion |
|-------|-------------|
| `fun_identificacion` | Cedula del beneficiario |
| `fun_nombre` | Nombre completo |
| `fun_cargo` | Cargo o posicion |
| `fun_basico` | Salario basico |
| `fun_fechaingreso` | Fecha de ingreso a la entidad |
| `fun_tipocontratacion` | Tipo de contrato (fijo, temporal, etc.) |
| `fuen_basico` | Basico desde funcionarioentidad |
| `ent_id` | Entidad |
| **`Disponibilidad`** | **Cupo disponible para nuevas libranzas** |
| `fun_telefono` | Telefono del beneficiario |
| `fun_mail` | Correo del beneficiario |

---

## Resultado de la consulta

Al finalizar el proceso, el sistema muestra al usuario consultante:

| Dato mostrado | Campo fuente |
|---------------|-------------|
| Nombre del beneficiario | `fun_nombre` |
| Cargo | `fun_cargo` |
| Fecha de ingreso | `fun_fechaingreso` |
| Tipo de contratacion | `fun_tipocontratacion` |
| Salario basico | `fun_basico` |
| **Cupo disponible** | **`Disponibilidad`** |
| Logo de la entidad | `ent_logo` |
| Nombre de la entidad | `ent_nombre` |
| Texto de aviso/consentimiento | Variable: `"Texto Consulta de Cupo"` |

> El **texto de aviso** es configurable por entidad en la tabla `variables_generales` con la llave `"Texto Consulta de Cupo"`. Tipicamente contiene el texto de consentimiento o descargo de responsabilidad de la consulta.

---

## Integracion con captura de novedad

La consulta de cupo es un **prerequisito obligatorio** para ingresar una novedad de tipo **Ingreso (I)**.

### Donde se valida

**Pagina:** `Terceros/CapturarNovedad/frm_tercero_capturanovedad_pasodos.aspx.vb`

**Funcion:** `ValidarConsultaCupo()`

### Logica de validacion previa a libranza

```
Al intentar capturar novedad tipo "I" (Ingreso):
    fn_valida_consultacupo_previoalibranza(identificacion, tercero, entidad)
        |
        Retorna TRUE  → El cupo fue consultado recientemente → Puede proceder
        Retorna FALSE → El cupo NO fue consultado → Bloqueado, debe consultar primero
```

### Tipos de novedad y requerimiento de cupo

| Tipo novedad | Requiere consulta previa de cupo |
|-------------|----------------------------------|
| **I — Ingreso** | **SI, obligatorio** |
| A — Actualizacion | No |
| R — Retiro | No |
| T — Traslado | No |
| S — Sustitucion | No |
| Embargo | No |

### Diagrama de integración

```mermaid
flowchart TD
    NOV(["📝 Capturar Novedad\nPaso 2\nfrm_tercero_capturanovedad_pasodos.aspx"])

    NOV --> TIPO{"¿Tipo de novedad\n= Ingreso I?"}

    TIPO -->|NO| OK(["✅ Continúa con\ncaptura de la novedad"])

    TIPO -->|SÍ| FN["fn_valida_consultacupo_previoalibranza()\nidentificacion · tercero · entidad"]

    FN --> RES{"¿Cupo consultado\nrecientemente?"}

    RES -->|TRUE| OK
    RES -->|FALSE| BLK["❌ Bloqueado\n'Debe consultar cupo antes\nde ingresar esta libranza'"]

    style NOV fill:#dbeafe,stroke:#3b82f6,color:#1e3a8a
    style FN fill:#f1f5f9,stroke:#64748b,color:#1e293b
    style OK fill:#dcfce7,stroke:#16a34a,color:#14532d
    style BLK fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
```

---

## Multiples vinculaciones del beneficiario

Un beneficiario puede estar vinculado a **mas de una entidad** en el sistema. En ese caso, el flujo de consulta de cupo tiene un paso adicional.

### Cuando ocurre

La funcion `TieneMasVinculaciones()` detecta si la cedula del beneficiario aparece en mas de una entidad activa.

### Flujo con multiples vinculaciones

**Pagina adicional:** `ValidaciondeCupo/frm_validaciondecupo_vinculacion.aspx`

```mermaid
flowchart LR
    A(["👤 Beneficiario\ningresa cédula"]) --> B{"TieneMasVinculaciones()\n¿Más de una entidad?"}

    B -->|NO| C(["Flujo normal\nPaso 2"])

    B -->|SÍ| D["frm_validaciondecupo_vinculacion.aspx\nLlenarVinculacion() →\ncarga dropdown de entidades"]

    D --> E["Usuario selecciona\nentidad a consultar"]

    E --> F["ID almacenado como\n'cedula(entidad)'\nEj: 12345678(3)"]

    F --> C

    style A fill:#dbeafe,stroke:#3b82f6,color:#1e3a8a
    style C fill:#dcfce7,stroke:#16a34a,color:#14532d
    style D fill:#ede9fe,stroke:#7c3aed,color:#3b0764
    style E fill:#f1f5f9,stroke:#64748b,color:#1e293b
    style F fill:#f1f5f9,stroke:#64748b,color:#1e293b
```

---

## Periodo predisponible

Cuando **no hay un periodo de nomina activo** (`cano_activo = 0`) pero si existe un ultimo periodo cerrado, el sistema ofrece una consulta en modo **predisponible**.

### Que es el modo predisponible

Es una consulta de cupo basada en el **ultimo periodo cerrado**, no en un periodo activo. Sirve para dar una referencia del cupo disponible incluso cuando el periodo no esta abierto.

### Paginas del modo predisponible

| Flujo | Pagina predisponible |
|-------|---------------------|
| ValidaciondeCupo | `frm_validaciondecupo_pasocuatro_predisponible.aspx` |
| ValidaciondeCupo (preview) | `frm_valodaciondecupo_pasocuatro_predisponible_previw.aspx` |

### SP utilizado

`Calendarionovedad_List_UltimoCerrado()` → Obtiene el ultimo periodo cerrado para usar como referencia en el calculo.

---

## Configuracion del sistema

### Campo `ter_puedeconsultarcuposinclave` (tabla `tercero`)

Controla el acceso sin clave por tercero. Ver seccion dedicada arriba.

### Variables generales (`variables_generales`)

| Llave | Alcance | Descripcion |
|-------|---------|-------------|
| `"Texto Consulta de Cupo"` | Por entidad (`ent_id`) | Texto de aviso/consentimiento mostrado al consultar |
| `"IDBeneficiariosExcepcionDeAlivios"` | Por entidad | IDs de beneficiarios exentos de reglas especiales (separados por coma) |
| `"ValidaRegistroEnSygnus"` | Global (Web.config) | `1` = el beneficiario debe estar registrado en Sygnus para poder consultar |

### Configuracion en `Web.config`

```xml
<!-- Requiere que el beneficiario este registrado en Sygnus (1=Si, 0=No) -->
<add key="ValidaRegistroEnSygnus" value="0" />

<!-- Fuente de autenticacion de clave (0=BD local, otro=CRM) -->
<add key="AutenticacionCrm" value="0" />
```

---

## Stored Procedures y Funciones

### Calculo de cupo

| SP / Funcion | Tipo | Descripcion |
|-------------|------|-------------|
| `sp_calcular_disponivilidad_nueca` | SP | Calculo principal del cupo disponible |
| `Calendarionovedad_List_UltimoCerrado` | SP | Obtiene el ultimo periodo cerrado (para predisponible) |

### Validaciones

| SP / Funcion | Tipo | Descripcion |
|-------------|------|-------------|
| `fn_valida_consultacupo_previoalibranza` | Funcion escalar | Verifica si se consulto cupo antes de capturar libranza tipo I |
| `fn_ValidaAutorizacionConsultaCupoSinClave` | Funcion escalar | Verifica autorizacion individual de beneficiario para consulta sin clave |
| `fn_valida_funcionarionuevo` | Funcion escalar | Determina si el beneficiario es nuevo en el sistema |
| `fn_valida_tiempoparatraslado` | Funcion escalar | Verifica si esta dentro del periodo de traslado |
| `fn_valida_solicitudtraslxter_y_fun` | Funcion escalar | Verifica si tiene solicitud de traslado activa |
| `pendientenovedades_list_porfuncionarioentidad` | SP | Verifica novedades pendientes por ingresar del beneficiario |
| `funcionariosbloqueados_list` | SP | Verifica si el beneficiario esta bloqueado |
| `variables_generales_lista` | SP | Obtiene configuraciones (textos, excepciones, limites) |

### Auditoria

| SP / Funcion | Tipo | Descripcion |
|-------------|------|-------------|
| `consultacupo_insert` | SP | Registra la consulta realizada para auditoria |
| `rpt_consultacupo_list_porentidadytercero` | SP | Datos para reporte de consultas por entidad y tercero |

### Reportes

| SP | Descripcion |
|----|-------------|
| `rpt_consultasdecupoporoperador` | Consultas de cupo agrupadas por operador |
| `rpt_consultasdecupogeneral` | Reporte general de todas las consultas |

---

## Vistas y Paginas ASPX

### Flujo ValidaciondeCupo (sin clave)

| Pagina | Descripcion |
|--------|-------------|
| `ValidaciondeCupo/frm_validaciondecupo_pasouno.aspx` | Paso 1: Identificacion del beneficiario + CAPTCHA |
| `ValidaciondeCupo/frm_validaciondecupo_pasodos.aspx` | Paso 2: Seleccion de entidad y verificacion de autorizacion |
| `ValidaciondeCupo/frm_validaciondecupo_pasocuatro.aspx` | Paso 3: Resultado — cupo disponible (periodo activo) |
| `ValidaciondeCupo/frm_validaciondecupo_pasocuatro_predisponible.aspx` | Paso 3 alt: Resultado en modo predisponible (sin periodo activo) |
| `ValidaciondeCupo/frm_validaciondecupo_vinculacion.aspx` | Selector de vinculacion (beneficiario con multiples entidades) |
| `ValidaciondeCupo/frm_validaciondecupo_mensaje.aspx` | Pagina de mensaje de error o bloqueo |
| `ValidaciondeCupo/frm_validaciondecupo_mensajeautorizacion.aspx` | Mensaje: tercero no autorizado para consultar sin clave |
| `ValidaciondeCupo/frm_valodaciondecupo_pasocuatro_previw.aspx` | Preview del resultado (periodo activo) |
| `ValidaciondeCupo/frm_valodaciondecupo_pasocuatro_predisponible_previw.aspx` | Preview del resultado (predisponible) |

### Flujo Consultacupo (con clave de entidad)

| Pagina | Descripcion |
|--------|-------------|
| `Consultacupo/frm_consultarcupo_pasouno.aspx` | Paso 1: Identificacion del beneficiario + CAPTCHA |
| `Consultacupo/frm_consultarcupo_pasodos.aspx` | Paso 2: Seleccion de entidad |
| `Consultacupo/frm_consultarcupo_pasotres.aspx` | Paso 3: Ingreso y validacion de clave de entidad |
| `Consultacupo/frm_consultarcupo_pasocuatro.aspx` | Paso 4: Resultado — cupo disponible |

### Reportes y consultas administrativas

| Pagina | Descripcion |
|--------|-------------|
| `Administrador/Informes/ConsultasCupo/` | Reportes de auditoria de consultas (solo Administrador) |
| `Terceros/Reporteador/ConsultasDeCupo/` | Reporte de consultas desde el rol Tercero |

---

## Auditoria de consultas

Cada consulta de cupo realizada queda registrada en la base de datos para auditoria y trazabilidad.

### Tabla `consultacupo`

| Campo | Descripcion |
|-------|-------------|
| `concu_id` | ID autogenerado de la consulta |
| `concu_fecha` | Fecha y hora de la consulta |
| `ent_id` | Entidad sobre la que se consulto |
| `ter_id` | Tercero que realizo la consulta (0 si fue entidad) |
| `UserName` | Usuario del sistema que hizo la consulta |
| `concu_esentidad` | `1` si fue un usuario de entidad, `0` si fue tercero |
| `fun_identificacion` | Cedula del beneficiario consultado |
| `cano_id` | Periodo de calendario activo al momento de la consulta |

### SP de registro

```
consultacupo_insert(
    ent_id,
    ter_id,
    UserName,
    concu_esentidad,     -- bit: True=entidad, False=tercero
    fun_identificacion,
    cano_id
)
```

---

## Reportes

### Reporte: Consultas de Cupo por Operador

- **Archivo Crystal Reports:** `rpt_consultasdecupoporoperador.rpt`
- **Ubicacion:** `Administrador/Informes/ConsultasCupo/`
- **SP:** `rpt_consultacupo_list_porentidadytercero()`
- **Acceso:** Administrador

### Reporte: Consultas de Cupo General

- **Archivo Crystal Reports:** `rpt_consultasdecupogeneral.rpt`
- **Ubicacion:** `Administrador/Informes/ConsultasCupo/`
- **Acceso:** Administrador

### Reporte desde Tercero

- **Ubicacion:** `Terceros/Reporteador/ConsultasDeCupo/`
- **Acceso:** AdministradorTercero
- Permite al tercero ver el historial de sus propias consultas de cupo

---

*Documentacion generada para la Plataforma SYGNUS CREMIL — Proceso Consulta de Cupo v1.0*
