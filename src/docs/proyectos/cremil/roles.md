---
title: Documentación del Sistema de Roles - Plataforma SYGNUS CREMIL
---

# Sistema de Roles — Plataforma SYGNUS CREMIL

La plataforma utiliza **ASP.NET Membership/Roles Provider** para el control de acceso basado en roles (RBAC). Los roles se gestionan a través del `RoleManager` habilitado en `Web.config` y se validan en cada página mediante `User.IsInRole()` y `Roles.GetRolesForUser()`.

El sistema cuenta con **7 roles** que abarcan desde el administrador del sistema hasta el usuario final de terceros.

---

## Resumen del Sistema

El modelo de seguridad opera en dos capas complementarias:

- **Capa 1 — Web.config por directorio:** Cada módulo sensible tiene su propio `web.config` con reglas `<authorization>` que permiten o deniegan acceso por rol.
- **Capa 2 — Base de datos:** La tabla `paginas` y `usuariopagina` permiten control granular por usuario, sobreescribiendo las reglas del rol si es necesario.

Adicionalmente, el sistema soporta **autenticación de doble factor (2FA)** configurable por usuario.

---

## Roles Definidos

### 1. `Administrador`

**Descripción:** Administrador del sistema con acceso total y sin restricciones.

**Responsabilidades:**
- Gestión completa de usuarios del sistema
- Configuración de seguridad global
- Asignación y revocación de roles a cualquier usuario
- Acceso a todas las secciones administrativas
- Configuración de términos y condiciones por rol
- Gestión de páginas y permisos del sistema

**Acceso exclusivo:**
- `/Administrador/Seguridad/` — Módulo completo de seguridad de usuarios
- `/Administrador/ControldeUsuarios/frm_usuariosdelsistema.aspx` — Usuarios del sistema
- `frm_usuarios_rol.aspx` — Configuración de roles

---

### 2. `AdministradorEntidad`

**Descripción:** Administrador con alcance limitado a la entidad a la que pertenece.

**Responsabilidades:**
- Gestión de usuarios dentro de su entidad
- Administración de terceros asociados a la entidad
- Configuración de funciones operativas de la entidad
- Cambio de correo electrónico de usuarios de la entidad

**Restricciones:**
- No puede acceder al módulo de seguridad general (`/Administrador/Seguridad/`)
- No puede ver ni gestionar usuarios de otras entidades
- No puede asignar roles de sistema

---

### 3. `AdministradorTercero`

**Descripción:** Administrador para organizaciones terceras vinculadas al sistema.

**Responsabilidades:**
- Gestión de usuarios dentro de su organización tercera
- Operaciones administrativas propias del tercero
- Administración de información del tercero

**Restricciones:**
- No puede acceder a páginas de administración de entidades
- No puede acceder al módulo de seguridad general
- Alcance estrictamente limitado a su tercero

---

### 4. `OperadorEntidad`

**Descripción:** Usuario operativo de una entidad. Realiza tareas del día a día sin funciones administrativas avanzadas.

**Responsabilidades:**
- Ejecución de tareas operativas dentro de la entidad
- Acceso a formularios y funciones operacionales
- Consulta de información operativa

**Restricciones:**
- Sin acceso a módulos de seguridad
- Sin capacidad de crear o eliminar usuarios
- Capacidades administrativas limitadas

---

### 5. `AuditorEntidad`

**Descripción:** Rol de solo lectura para funciones de auditoría y cumplimiento dentro de una entidad.

**Responsabilidades:**
- Revisión y consulta de información de la entidad
- Generación de informes de auditoría
- Verificación de cumplimiento normativo

**Restricciones:**
- Acceso de solo lectura (sin modificaciones)
- Sin acceso a módulos de seguridad
- Sin capacidad de gestión de usuarios

---

### 6. `UsuarioEntidad`

**Descripción:** Usuario estándar perteneciente a una entidad. Nivel básico de acceso dentro del contexto de entidad.

**Responsabilidades:**
- Acceso básico a las funciones disponibles para usuarios de entidad
- Consulta de información propia de la entidad

**Restricciones:**
- Sin acceso a módulos administrativos del sistema
- Sin acceso a módulos de auditoría (`AuditoriaLog`, `AuditoriaRegistroCambiosTercero`)
- Sin acceso a configuración regional ni bloqueo de novedades
- Sin gestión de usuarios ni permisos

> **Nota:** Este rol aparece en las reglas de denegación de `web.config` junto a los demás roles no-administrador, pero no está incluido en las claves `tyc_rol` / `ptdp_rol` del `Web.config` raíz. Puede ser un rol heredado o de uso interno.

---

### 7. `UsuarioTercero`

**Descripción:** Usuario estándar de una organización tercera. Nivel de privilegios más bajo del sistema.

**Responsabilidades:**
- Acceso básico a las funciones disponibles para terceros
- Consulta de información propia del tercero

**Restricciones:**
- Sin acceso a administración del sistema
- Sin gestión de usuarios
- Sin configuración de permisos
- Acceso muy limitado a reportes

---

## Jerarquía de Roles

```mermaid
flowchart TD
  A["🔑 Administrador\nnivel 1 — acceso total"]

  A --> B["AdministradorEntidad\nnivel 2 — scope: entidad"]
  A --> C["AdministradorTercero\nnivel 2 — scope: tercero"]

  B --> D["OperadorEntidad\nnivel 3 — operativo"]
  B --> E["AuditorEntidad\nnivel 3 — solo lectura"]
  B --> F["UsuarioEntidad\nnivel 4 — usuario básico"]

  C --> G["UsuarioTercero\nnivel 3 — usuario final"]

  style A fill:#dbeafe,stroke:#3b82f6,color:#1e3a8a
  style B fill:#ede9fe,stroke:#7c3aed,color:#3b0764
  style C fill:#ede9fe,stroke:#7c3aed,color:#3b0764
  style D fill:#f0fdf4,stroke:#16a34a,color:#14532d
  style E fill:#fefce8,stroke:#ca8a04,color:#713f12
  style F fill:#f1f5f9,stroke:#64748b,color:#1e293b
  style G fill:#f1f5f9,stroke:#64748b,color:#1e293b
```

---

## Permisos por Rol

| Módulo / Acción | Administrador | AdmEntidad | AdmTercero | OperadorEntidad | AuditorEntidad | UsuarioTercero |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| Seguridad — Usuarios sistema | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| Crear / Editar usuarios | ✓ | Entidad | Tercero | ✗ | ✗ | ✗ |
| Asignar roles | ✓ | Limitado | ✗ | ✗ | ✗ | ✗ |
| Gestión de entidad | ✓ | ✓ | ✗ | ✓ | Solo lectura | ✗ |
| Gestión de tercero | ✓ | ✓ | ✓ | ✗ | ✗ | Propio |
| Reportes | Todos | Entidad | Tercero | Operativos | Auditoría | Limitados |
| Términos y Condiciones | Configurar | Ver | Ver | Ver | Ver | Ver |
| Configuración del sistema | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| Cambio de correo usuarios | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ |
| Permisos por usuario | ✓ | Entidad | Tercero | ✗ | ✗ | ✗ |

---

## Control de Acceso por Página

El control de acceso se implementa en dos niveles:

### Nivel 1: `<authorization>` en Web.config por directorio

Cada directorio o página sensible tiene su propio `web.config` con reglas de autorización. Ejemplo del módulo de Seguridad:

```xml
<authorization>
  <allow roles="Administrador" />
  <deny users="*" />
</authorization>
```

### Nivel 2: Permisos individuales en base de datos

- Tabla `paginas` — define qué páginas existen y a qué rol pertenecen (`pag_rol`)
- Tabla `usuariopagina` — almacena denegaciones específicas por usuario
- SP `paginas_por_rol_list` — consulta páginas disponibles según rol
- SP `paginas_list_porrolypagina` — filtra páginas por rol y página

### Módulos exclusivos de `Administrador`

Los siguientes módulos deniegan explícitamente todos los demás roles:

| Módulo | Ruta |
|--------|------|
| Log de Auditoría | `Administrador/AuditoriaLog/` |
| Auditoría Registro Cambios Tercero | `Administrador/AuditoriaRegistroCambiosTercero/` |
| Bloqueo Novedad Pendiente | `Administrador/BloqueoNovedadPendiente/` |
| Configuración Regional | `Administrador/CinfuguracionRegional/` |

### Páginas de acceso exclusivo `Administrador`

| Página | Descripción |
|--------|-------------|
| `frm_usuarios_list.aspx` | Listado de usuarios del sistema |
| `frm_usuarios_new.aspx` | Creación de nuevos usuarios |
| `frm_usuarios_update.aspx` | Actualización de usuarios |
| `frm_usuarios_rol.aspx` | Asignación de roles |
| `frm_usuarios_delete.aspx` | Eliminación de usuarios |
| `frm_usuariosdelsistema.aspx` | Control general de usuarios del sistema |

---

## Flujo de Autenticación

```mermaid
flowchart TD
  A["👤 Usuario ingresa credenciales\nlogin.aspx"] --> B["Validación\nASP.NET Membership"]
  B --> C["Roles.GetRolesForUser()\nobtiene roles asignados"]
  C --> D{"¿2FA habilitado?\nAuth2FA = SI"}
  D -->|SÍ| E["Verificación de\ndoble factor"]
  D -->|NO| F["Acceso al sistema\nsegún rol"]
  E --> F
  F --> G["Session almacena\nrol + entidad/tercero"]
  G --> H["Default.aspx\nconstruye navegación"]

  style A fill:#dbeafe,stroke:#3b82f6,color:#1e3a8a
  style B fill:#f1f5f9,stroke:#64748b,color:#1e293b
  style C fill:#f1f5f9,stroke:#64748b,color:#1e293b
  style D fill:#fefce8,stroke:#ca8a04,color:#713f12
  style E fill:#fef2f2,stroke:#dc2626,color:#7f1d1d
  style F fill:#f0fdf4,stroke:#16a34a,color:#14532d
  style G fill:#f1f5f9,stroke:#64748b,color:#1e293b
  style H fill:#ede9fe,stroke:#7c3aed,color:#3b0764
```

---

## Gestión de Roles

### Asignación de Roles

- **Archivo:** `Administrador/Seguridad/frm_usuarios_rol.aspx.vb`
- **Método:** `Roles.AddUserToRole(usuario, rol)`
- **Restricción:** Al asignar roles normales se excluyen automáticamente: `AdministradorTercero`, `UsuarioTercero`, `AuditorEntidad`

### Consulta de Roles

```vb
' Obtener roles del usuario actual
Dim roles() As String = Roles.GetRolesForUser()

' Verificar si el usuario tiene un rol específico
If User.IsInRole("Administrador") Then
    ' acceso permitido
End If
```

### Configuración en Web.config

```xml
<appSettings>
  <add key="tyc_rol"  value="Administrador,AdministradorEntidad,AdministradorTercero,AuditorEntidad,OperadorEntidad,UsuarioTercero" />
  <add key="ptdp_rol" value="Administrador,AdministradorEntidad,AdministradorTercero,AuditorEntidad,OperadorEntidad,UsuarioTercero" />
</appSettings>

<system.web>
  <roleManager enabled="true" />
</system.web>
```

---

## Base de Datos

### Tablas Relacionadas con Roles

| Tabla | Descripción |
|-------|-------------|
| `paginas` | Definición de páginas del sistema con campo `pag_rol` que indica el rol requerido |
| `usuariopagina` | Denegaciones de acceso específicas por usuario (override de rol) |
| `usuarioentidad` | Vinculación de usuarios con entidades y terceros |

### Stored Procedures

| Stored Procedure | Descripción |
|-----------------|-------------|
| `paginas_por_rol_list` | Retorna las páginas/funciones disponibles para un rol |
| `paginas_list_porrolypagina` | Lista páginas filtradas por rol y página específica |
| `rol_list` | Retorna la jerarquía de roles disponibles |

---

## Archivos Clave

| Archivo | Ruta | Descripción |
|---------|------|-------------|
| `Web.config` | `/` | Configuración global: roles habilitados, TyC y PTDP |
| `login.aspx.vb` | `/` | Autenticación, obtención de roles y flujo 2FA |
| `Default.aspx.vb` | `/` | Construcción del menú según el rol del usuario |
| `frm_usuarios_rol.aspx.vb` | `Administrador/Seguridad/` | Asignación de roles a usuarios |
| `frm_administrarpermisos_usuario.aspx.vb` | `Administrador/ControldeUsuarios/PermisosUsuarios/` | Gestión de permisos por usuario |
| `frm_pagina_list.aspx.vb` | `Administrador/Paginas/` | Administración de páginas del sistema |
| `frm_pagina_permisos.aspx.vb` | `Administrador/Paginas/` | Configuración de permisos por página |
| `frm_terminosycondicionesporrol.aspx.vb` | `Administrador/TerminosYCondiciones/` | Términos y condiciones por rol |

---

*Documentación generada para la Plataforma SYGNUS CREMIL — Sistema de Roles v1.0*
