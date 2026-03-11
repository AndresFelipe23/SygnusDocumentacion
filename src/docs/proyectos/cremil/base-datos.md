---
title: Base de datos Sygnus Cremil — bdsygnuscremil
---

# Base de datos Sygnus Cremil

Base de datos **bdsygnuscremil** (SQL Server) que soporta la Plataforma SYGNUS CREMIL. Contiene las tablas de negocio (entidades, terceros, funcionarios, novedades, libranzas, usuarios, auditoría) además de tablas del ecosistema ASP.NET Membership.

Los diagramas siguientes muestran las entidades y relaciones principales. El script completo de creación está en `src/docs/bases-de-datos/script.sql`.

---

## Diagrama general — Núcleo del negocio

Entidades centrales: **entidad**, **tercero**, **funcionario**, **concepto**, **calendario de novedades**, **novedad periódica** y **usuario-entidad**.

```mermaid
erDiagram
    entidad {
        int ent_id PK
        varchar ent_nombre
        varchar ent_nit
        varchar ent_logo
    }
    tercero {
        int ter_id PK
        varchar ter_nombre
        bit ter_activo
        bit ter_puedeconsultarcuposinclave
    }
    terceroentidad {
        int teren_id PK
        int ent_id FK
        int ter_id FK
    }
    funcionario {
        varchar fun_identificacion PK
        varchar fun_nombre
        money fun_basico
    }
    funcionarioentidad {
        int fuen_id PK
        int ent_id FK
        varchar fun_identificacion FK
        money fuen_basico
    }
    concepto {
        int con_id PK
        int ent_id FK
        int ter_id FK
        varchar con_descripcion
    }
    configuracionentidad {
        int conen_id PK
        int ent_id FK
    }
    calendarionovedad {
        int cano_id PK
        int conen_id FK
        bit cano_activo
        bit cano_cerrado
    }
    novedadperiodica {
        int novp_id PK
        int ent_id FK
        int ter_id FK
        varchar fun_identificacion FK
        int con_id FK
        int cano_id FK
        money novp_valor
        bit novp_aprobada
    }
    usuarioentidad {
        int usen_id PK
        varchar UserName FK
        int usen_ent_id
        int usen_entidad
        bit usen_tercero
    }
    paginas {
        int pag_id PK
        varchar pag_rol
        varchar pag_ruta
    }
    usuariopagina {
        int usupag_id PK
        int usen_id FK
        int pag_id FK
    }
    consultacupo {
        int concu_id PK
        int ent_id FK
        int ter_id FK
        varchar fun_identificacion FK
        int cano_id FK
    }

    entidad ||--o{ terceroentidad : "tiene"
    tercero ||--o{ terceroentidad : "vinculado"
    entidad ||--o{ funcionarioentidad : "empleados"
    funcionario ||--o{ funcionarioentidad : "vinculado"
    entidad ||--o{ concepto : "conceptos"
    tercero ||--o{ concepto : "conceptos"
    entidad ||--o{ configuracionentidad : "config"
    configuracionentidad ||--o{ calendarionovedad : "periodos"
    calendarionovedad ||--o{ novedadperiodica : "novedades"
    funcionario ||--o{ novedadperiodica : "beneficiario"
    concepto ||--o{ novedadperiodica : "concepto"
    usuarioentidad }o--|| entidad : "entidad"
    usuarioentidad }o--o| tercero : "tercero"
    usuariopagina }o--|| usuarioentidad : "usuario"
    usuariopagina }o--|| paginas : "pagina"
    calendarionovedad ||--o{ consultacupo : "periodo"
    funcionario ||--o{ consultacupo : "consultado"
```

---

## Dominio: Seguridad y usuarios

Tablas de **usuarios del sistema**, **permisos por página** y **auditoría de usuarios**. Se complementan con las tablas de ASP.NET Membership (`aspnet_Users`, `aspnet_Roles`, etc.) en la misma base.

```mermaid
erDiagram
    usuarioentidad {
        int usen_id PK
        varchar UserName
        int usen_ent_id
        int usen_entidad
        bit usen_tercero
    }
    UsuarioEntidad_DetallesUsuario {
        int usudet_id PK
        int usen_id FK
        varchar usudet_RolAsignado
        datetime usudet_FechaCreacionDelUsuario
    }
    paginas {
        int pag_id PK
        varchar pag_nombre
        varchar pag_rol
        varchar pag_ruta
    }
    usuariopagina {
        int usupag_id PK
        int usen_id FK
        int pag_id FK
        bit usupag_permiso
    }
    TerminosYCondicionesPorRol {
        int tycxr_id PK
        varchar tycxr_rol
    }
    AceptacionDeTerminosYCondiciones {
        bigint atyc_id PK
        int tycxr_id FK
        varchar username
        datetime atyc_fechaaceptacion
    }

    usuarioentidad ||--o{ UsuarioEntidad_DetallesUsuario : "auditoria"
    usuarioentidad ||--o{ usuariopagina : "permisos"
    paginas ||--o{ usuariopagina : "pagina"
    TerminosYCondicionesPorRol ||--o{ AceptacionDeTerminosYCondiciones : "aceptacion"
```

---

## Dominio: Entidades, terceros y conceptos

**Entidad**, **tercero**, **tercero-entidad**, **concepto**, **configuración** y catálogos auxiliares (**ciudad**, **departamento**, **pais**, **tipo_documento**).

```mermaid
erDiagram
    pais {
        varchar pai_codigo PK
        varchar pai_nombre
    }
    departamento {
        varchar dep_codigo PK
        varchar pai_codigo FK
    }
    ciudad {
        varchar ciu_codigo PK
        varchar dep_codigo FK
        varchar ciu_nombre
    }
    entidad {
        int ent_id PK
        varchar ent_nombre
        varchar ciu_codigo FK
    }
    tipotercero {
        int tter_id PK
        varchar tter_nombre
    }
    tercero {
        int ter_id PK
        varchar ter_nombre
        int tter_id FK
        varchar ciu_codigo FK
        bit ter_activo
    }
    terceroentidad {
        int teren_id PK
        int ent_id FK
        int ter_id FK
    }
    concepto {
        int con_id PK
        int ent_id FK
        int ter_id FK
        int teren_id FK
        varchar con_descripcion
        bit con_activo
    }
    configuracionentidad {
        int conen_id PK
        int ent_id FK
    }

    pais ||--o{ departamento : "departamentos"
    departamento ||--o{ ciudad : "ciudades"
    ciudad ||--o{ entidad : "sede"
    ciudad ||--o{ tercero : "sede"
    tipotercero ||--o{ tercero : "tipo"
    entidad ||--o{ terceroentidad : "convenios"
    tercero ||--o{ terceroentidad : "entidades"
    entidad ||--o{ concepto : "conceptos"
    tercero ||--o{ concepto : "conceptos"
    terceroentidad ||--o{ concepto : "tercero-entidad"
    entidad ||--|| configuracionentidad : "config"
```

---

## Dominio: Novedades, periodos y consulta de cupo

**Calendario de novedad** (periodos), **novedad periódica** (libranzas), **pendientenovedades**, **consultacupo**, **autorizaciones** y **paz y salvo**.

```mermaid
erDiagram
    entidad {
        int ent_id PK
        varchar ent_nombre
    }
    tercero {
        int ter_id PK
        varchar ter_nombre
    }
    funcionario {
        varchar fun_identificacion PK
        varchar fun_nombre
    }
    configuracionentidad {
        int conen_id PK
        int ent_id FK
    }
    calendarionovedad {
        int cano_id PK
        int conen_id FK
        varchar cano_descripcion
        bit cano_activo
        bit cano_cerrado
    }
    novedadperiodica {
        int novp_id PK
        int ent_id FK
        int ter_id FK
        varchar fun_identificacion FK
        int con_id FK
        int cano_id FK
        money novp_valor
        bit novp_aprobada
        bit novp_procesada
    }
    pendientenovedades {
        int pen_id PK
        varchar fun_identificacion FK
        int ent_id FK
        int cano_id FK
    }
    consultacupo {
        int concu_id PK
        int ent_id FK
        int ter_id FK
        varchar fun_identificacion FK
        int cano_id FK
        datetime concu_fecha
    }
    autorizaciones {
        int aut_id PK
        varchar fun_identificacion FK
        int ent_id FK
        int ter_id FK
        bit aut_consulta_cupo
    }
    pazysalvo {
        int pys_id PK
        varchar fun_identificacion FK
        int ent_id FK
        int ter_id FK
        bit pys_estado
    }

    configuracionentidad ||--o{ calendarionovedad : "periodos"
    calendarionovedad ||--o{ novedadperiodica : "novedades"
    calendarionovedad ||--o{ pendientenovedades : "pendientes"
    calendarionovedad ||--o{ consultacupo : "auditoria"
    funcionario ||--o{ autorizaciones : "autorizacion"
    entidad ||--o{ autorizaciones : "entidad"
    tercero ||--o{ autorizaciones : "tercero"
    funcionario ||--o{ pazysalvo : "paz y salvo"
```

---

## Listado de tablas

Tablas principales del script (sin tablas temporales `tmp_*` ni tablas históricas `TH_*`). Las marcadas como *NO_USADA* pueden estar deprecadas.

| Tabla | Descripción |
|-------|-------------|
| **AceptacionDeTerminosYCondiciones** | Registro de aceptación de TyC por usuario y rol |
| **AlivioFinanciero** | Alivios financieros (periodos de gracia, reinserción) |
| **archivogenerado** | Archivos generados por periodo (planos, reportes) |
| **autorizaciones** | Autorización por beneficiario: consulta cupo sin clave, procesos en línea |
| **AutorizacionesAlivioFinanciero** | Autorizaciones asociadas a alivios |
| **bancavirtual** | Datos de banca virtual por funcionario/entidad |
| **calendarionovedad** | Periodos de nómina (apertura/cierre, activo) |
| **cardapox** | Tarjetas asignadas a entidad/tercero |
| **cesiondecartera** | Cabecera de cesión de cartera |
| **cesiondecarteradetalle** | Detalle de novedades en cesión de cartera |
| **ciudad** | Catálogo de ciudades (por departamento) |
| **claveentidad** | Clave por funcionario/entidad (consulta cupo con clave) |
| **clavesentidad** | Credenciales por entidad (CRM, webservices) |
| **CompraDeCarteraReasignada** | Reasignación de compra de cartera por novedad |
| **concepto** | Conceptos de descuento (por entidad/tercero) |
| **ConceptosPorPorcentajeDeRecaudo** | Porcentaje de recaudo por concepto |
| **configuracion** | Configuración global del sistema |
| **configuracionentidad** | Configuración por entidad (periodos, formatos) |
| **consultacupo** | Auditoría de consultas de cupo |
| **ControlToken** | Tokens de control por funcionario |
| **datos** | Datos de plano/cargue de nómina |
| **departamento** | Catálogo de departamentos (por país) |
| **embargos** | Embargos judiciales por beneficiario |
| **entidad** | Entidades (instituciones militares/organizaciones) |
| **funcionario** | Beneficiarios/afiliados (identificación, nombre, básico) |
| **funcionarioentidad** | Vinculación funcionario–entidad (cargo, básico por entidad) |
| **funcionariosbloqueados** | Bloqueo de funcionarios por entidad/tercero |
| **informacionpersonal** | Información personal del funcionario (celular, email, etc.) |
| **novedadperiodica** | Novedades de libranza (ingreso, actualización, retiro, etc.) |
| **pais** | Catálogo de países |
| **paginas** | Páginas del sistema y rol asociado |
| **pazysalvo** | Paz y salvo por beneficiario/entidad/tercero |
| **pendientenovedades** | Novedades pendientes por ingresar en periodo |
| **tercero** | Terceros (cooperativas, fondos, entidades financieras) |
| **terceroentidad** | Vinculación tercero–entidad (convenios) |
| **tiponovedad** | Tipos de novedad (I, A, R, T, S, etc.) |
| **tipo_documento** | Tipos de documento de identidad |
| **usuarioentidad** | Usuarios del sistema vinculados a entidad/tercero |
| **UsuarioEntidad_DetallesUsuario** | Auditoría de creación/rol/permisos de usuarios |
| **usuariopagina** | Permisos/denegaciones por usuario y página |
| **variables_generales** | Variables de configuración por entidad (textos, excepciones) |

Otras tablas del script: auditoría (AuditoriaDatosdeRegistroClientes, ConsultasLog, logmensaje), plantillas, facturación, traslados (solicitudesdetraslado, procesosdetrasladosyrecuperaciones), jobs (parametrosjob_*), tablas temporales (tmp_*) e históricas (TH_*).

---

*Documentación generada para la Plataforma SYGNUS CREMIL — Base de datos bdsygnuscremil v1.0*
