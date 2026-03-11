# Documentacion del Sistema de Creacion de Usuarios - Plataforma SYGNUS CREMIL

## Tabla de Contenidos

1. [Modelo de Usuario](#modelo-de-usuario)
2. [Quien Crea a Quien](#quien-crea-a-quien)
3. [Flujos de Creacion por Rol](#flujos-de-creacion-por-rol)
4. [Opciones de Menu por Rol](#opciones-de-menu-por-rol)
5. [Vistas y Paginas ASPX](#vistas-y-paginas-aspx)
6. [Tablas de Base de Datos](#tablas-de-base-de-datos)
7. [Stored Procedures](#stored-procedures)
8. [Flujo Tecnico de Creacion](#flujo-tecnico-de-creacion)
9. [Gestion de Bloqueo y Restauracion](#gestion-de-bloqueo-y-restauracion)
10. [Carga Masiva de Usuarios](#carga-masiva-de-usuarios)
11. [Autenticacion de Doble Factor (2FA)](#autenticacion-de-doble-factor-2fa)
12. [Mapa de Archivos del Sistema](#mapa-de-archivos-del-sistema)

---

## Modelo de Usuario

El sistema tiene un modelo de usuario de **dos capas**:

### Capa 1 — Membership Provider (ASP.NET)

Gestiona autenticacion y seguridad. Usa las tablas estandar de ASP.NET Membership:

| Tabla | Contenido |
|-------|-----------|
| `aspnet_Users` | Registro del usuario (username, GUID, fechas) |
| `aspnet_Membership` | Credenciales (password hash, email, preguntas de seguridad, bloqueos) |
| `aspnet_Roles` | Definicion de roles del sistema |
| `aspnet_UsersInRoles` | Asignacion de rol a usuario |

**Campos almacenados en Membership:**

| Campo | Descripcion |
|-------|-------------|
| `UserName` | Nombre de usuario (PK) |
| `UserId` | GUID unico del usuario |
| `Email` | Correo electronico |
| `PasswordQuestion` | Pregunta de seguridad |
| `PasswordAnswer` | Respuesta de seguridad |
| `IsApproved` | Si el usuario esta habilitado para ingresar |
| `IsLockedOut` | Si el usuario esta bloqueado por intentos fallidos |
| `LastLockoutDate` | Ultima fecha de bloqueo |
| `CreateDate` | Fecha de creacion |
| `LastLoginDate` | Ultimo inicio de sesion |
| `FailedPasswordAttemptCount` | Contador de intentos de contrasena fallidos |

### Capa 2 — Tablas de Negocio (bdsygnuscremil)

Vinculan el usuario de Membership con las entidades del negocio:

| Tabla | Contenido |
|-------|-----------|
| `usuarioentidad` | Vinculacion usuario → entidad/tercero |
| `usuarioentidad_detallessusuario` | Auditoria: quien creo el usuario, cuando, con que rol |
| `usuariopagina` | Permisos individuales denegados por pagina |

---

## Quien Crea a Quien

La siguiente tabla define la jerarquia de creacion de usuarios:

| Rol que crea | Tipos de usuario que puede crear | Contexto |
|-------------|----------------------------------|---------|
| **Administrador** | Todos los roles excepto AdministradorTercero y UsuarioTercero (desde seguridad global) | Global, sin restriccion de entidad |
| **AdministradorEntidad** | `OperadorEntidad`, `AuditorEntidad`, `UsuarioEntidad` (usuarios de su entidad) | Solo dentro de su entidad |
| **AdministradorEntidad** | `AdministradorTercero` (creacion masiva de operadores) | Para todos los terceros de su entidad |
| **AdministradorTercero** | `UsuarioTercero`, `AdministradorTercero` adicionales | Solo dentro de su tercero |
| **OperadorEntidad** | Puede crear usuarios de entidad en algunos flujos | Dentro de su entidad |

### Resumen visual

```
Administrador
   |
   |--crea--> AdministradorEntidad
   |--crea--> OperadorEntidad
   |--crea--> AuditorEntidad
   |--crea--> UsuarioEntidad
   |--crea--> (cualquier rol global)

AdministradorEntidad
   |--crea--> OperadorEntidad (de su entidad)
   |--crea--> AuditorEntidad (de su entidad)
   |--crea--> UsuarioEntidad (de su entidad)
   |--crea masiva--> AdministradorTercero (uno por cada tercero vinculado)

AdministradorTercero
   |--crea--> UsuarioTercero (de su tercero)
   |--crea--> AdministradorTercero adicionales (de su tercero)
   |--crea (self-service, primera vez)--> su propio primer usuario
```

### Nota sobre `AdministradorTercero`

Al crear usuarios desde el modulo global de seguridad (`/Administrador/Seguridad/`), los roles `AdministradorTercero`, `UsuarioTercero` y `AuditorEntidad` estan **excluidos del dropdown**, ya que estos usuarios deben ser creados desde el contexto de su tercero o entidad respectiva.

---

## Flujos de Creacion por Rol

### Flujo 1 — Administrador crea usuario global

**Ruta:** `/Administrador/Seguridad/frm_usuarios_new.aspx`

**Pasos:**
1. Administrador accede al modulo de seguridad
2. Ingresa: usuario, contrasena, email, pregunta y respuesta de seguridad
3. El sistema valida que el usuario no exista en `usuarioentidad`
4. Llama a `Membership.CreateUser()`
5. Registra el evento en el log (`cls_log.logger`)
6. Redirige a asignacion de rol (`frm_usuarios_rol.aspx`)

**Paso de asignacion de rol:**
1. Selecciona rol del dropdown (excluye AdministradorTercero, UsuarioTercero, AuditorEntidad)
2. Valida que el usuario no tenga ya un rol asignado
3. Si el rol es `Administrador`: inserta en `usuarioentidad` con entidad=0, tercero=0
4. Para otros roles: inserta normalmente en `usuarioentidad`
5. Llama a `Roles.AddUserToRole(username, rol)`
6. Registra la asignacion en `Usuarioentidad_detallessusuario`

---

### Flujo 2 — AdministradorEntidad crea usuario de entidad

**Ruta:** `/Entidad/AdministrarUsuarios/frm_usuario_new.aspx`

**Pasos:**
1. Ingresa: usuario, contrasena, email, pregunta y respuesta de seguridad
2. El sistema llama a `Membership.CreateUser()`
3. **AsignarEntidad():**
   - `usuarioentidad_insert(username, ent_id, ent_id, False)` — False = NO es tercero
   - `Usuarioentidad_DetallesUsuario_Insert()` — guarda auditoria
4. **AsignarRol():**
   - `Roles.AddUserToRole(username, rol_seleccionado)`
   - Actualiza `Usuarioentidad_detallessusuario` con el rol
5. Registra en log y redirige al listado

**Roles disponibles para asignar desde entidad:** OperadorEntidad, AuditorEntidad, UsuarioEntidad

---

### Flujo 3 — AdministradorEntidad crea usuario de tercero (desde entidad)

**Ruta:** `/Entidad/AdministrarUsuarios/AdministrarUsuariosTerceros/frm_usuario_new.aspx`

Similar al flujo de entidad, pero:
- El usuario queda vinculado al tercero seleccionado (`usen_tercero = True`)
- El rol asignado es `AdministradorTercero` o `UsuarioTercero`
- Se puede asignar a que entidades tiene acceso el usuario del tercero

---

### Flujo 4 — AdministradorTercero crea usuario de su tercero

**Ruta:** `/Terceros/AdministrarUsuarios/frm_usuario_new.aspx`

**Pasos:**
1. Ingresa: usuario, contrasena, email, pregunta y respuesta de seguridad
2. El sistema obtiene el tercero del usuario actual via `cls_sygnus.Obtener_Entidad(My.User.Name, 1)`
3. Crea el usuario en Membership
4. **AsignarEntidad():**
   - `usuarioentidad_insert(username, ter_id, ent_id, True)` — True = ES tercero
   - Registra auditoria
5. **AsignarRol():**
   - Asigna rol (tipicamente `AdministradorTercero`)
   - Actualiza auditoria con el rol
6. Registra en log y redirige

---

### Flujo 5 — AdministradorTercero crea su primer usuario (self-service)

**Ruta:** `/Terceros/CrearUsuario/frm_crearusuario.aspx`

Este flujo es para cuando el tercero acaba de ser activado y necesita crear su primer usuario administrador.

**Pasos:**
1. Valida que todos los campos esten completos
2. Crea usuario en Membership
3. Asigna entidad del tercero actual
4. Asigna rol `AdministradorTercero`
5. Registra con accion: `"Crear usuario primera vez por operador"`

---

### Flujo 6 — Creacion masiva de usuarios por tercero (desde entidad)

**Ruta:** `/Entidad/AdicionUsuarios/frm_adicionarusuariosenmenbership.aspx`

**Proposito:** Crear automaticamente un usuario `AdministradorTercero` para cada tercero vinculado a una entidad.

**Pasos:**
1. AdministradorEntidad selecciona la entidad
2. Ingresa un correo para recibir las credenciales
3. El sistema obtiene todos los terceros de la entidad
4. **Por cada tercero** (si aun no tiene usuario):
   - Genera usuario: `"admin" + ter_id + ter_id + ter_id`
   - Genera contrasena: `"admin" + ter_id + ter_id + ter_id + "01."`
   - `usuarioentidad_insert(username, ter_id, ent_id, True)`
   - `Membership.CreateUser()`
   - `Roles.AddUserToRole(username, "AdministradorTercero")`
   - Registra auditoria
5. Construye tabla HTML con todas las credenciales
6. Envia correo con las credenciales via `cls_sygnus.send_mail_clavesdetercero()`

> **Nota de seguridad:** Las credenciales generadas son predecibles. Se recomienda que cada operador cambie su contrasena en el primer ingreso.

---

## Opciones de Menu por Rol

El menu se construye dinamicamente en `Default.aspx.vb` segun el rol del usuario autenticado.

### Menu del Administrador

```
Inicio
|
+-- Seguridad
|     |-- Usuarios del sistema (lista todos)
|     |-- Nuevo usuario
|     |-- Asignar rol
|     |-- Asignar entidad/tercero a usuario
|     |-- Cambiar contrasena de usuario
|     |-- Eliminar usuario
|     |-- Restaurar usuario
|
+-- Control de Usuarios
|     |-- Usuarios del sistema (vista administracion)
|     |-- Bloquear / Desbloquear usuarios
|     |-- Permisos por usuario
|     |-- Restaurar usuarios eliminados
|
+-- Paginas y Permisos
|     |-- Lista de paginas del sistema
|     |-- Configurar permisos por pagina
|
+-- Entidades
|-- Terceros
|-- Facturacion
|-- Auditoria
|-- Terminos y Condiciones
|-- Configuracion Regional
|-- ... (todos los modulos)
```

### Menu del AdministradorEntidad

```
Inicio
|
+-- Administrar Usuarios
|     |-- Nuevo usuario de entidad
|     |-- Listado de usuarios de la entidad
|     |-- Bloquear / Desbloquear usuarios
|     |-- Usuarios de terceros vinculados
|     |-- Crear usuario para tercero
|
+-- Administrar Terceros de la Entidad
+-- Administrar Funcionarios
+-- Administrar Novedades
+-- Aprobar Paz y Salvos
+-- Embargos
+-- Exportar Planos
+-- Abrir / Cerrar Periodo
+-- Configuracion de Conceptos
|
+-- Cambiar mi contrasena       (visible para Administrador, AdmEntidad, AdmTercero)
+-- Cambiar mi correo           (visible para Administrador, AdmEntidad, AdmTercero)
```

### Menu del AdministradorTercero

```
Inicio
|
+-- Administrar Usuarios
|     |-- Nuevo usuario del tercero
|     |-- Listado de usuarios del tercero
|     |-- Bloquear / Desbloquear usuarios
|     |-- Carga masiva de usuarios (archivo .txt)
|
+-- Capturar Novedad
+-- Novedades Periodicas
+-- Novedades Pendientes
+-- Libranzas Autorizadas
+-- Paz y Salvo
+-- Embargos
+-- Carga Masiva de Novedades
+-- Cesion de Cartera
+-- Facturacion del Tercero
+-- Validacion de Cupo
|
+-- Cambiar mi contrasena
+-- Cambiar mi correo
```

### Menu del OperadorEntidad

```
Inicio
|
+-- Administrar Funcionarios
+-- Administrar Novedades
+-- Aprobar Paz y Salvos
+-- Embargos
+-- Exportar Planos
+-- (funciones operativas de la entidad, sin administracion de usuarios ni seguridad)
```

### Menu del AuditorEntidad

```
Inicio
|
+-- Consultas y Reportes (solo lectura)
+-- Novedades (solo consulta)
+-- Embargos (solo consulta)
+-- Informes de auditoria
```

### Menu del UsuarioTercero

```
Inicio
|
+-- Consulta de Novedades (limitado)
+-- Consulta de Cupo
+-- (acceso basico a funciones del tercero)
```

---

## Vistas y Paginas ASPX

### Modulo Seguridad — Solo Administrador

| Pagina | Descripcion |
|--------|-------------|
| `Administrador/Seguridad/frm_usuarios_new.aspx` | Crear nuevo usuario del sistema |
| `Administrador/Seguridad/frm_usuarios_list.aspx` | Listar y eliminar usuarios del sistema |
| `Administrador/Seguridad/frm_usuarios_rol.aspx` | Asignar rol a un usuario |
| `Administrador/Seguridad/frm_usuarios_entidad.aspx` | Asignar entidad/tercero a un usuario |
| `Administrador/Seguridad/frm_usuarios_update.aspx` | Cambiar contrasena de un usuario |
| `Administrador/Seguridad/frm_usuarios_delete.aspx` | Eliminar usuario del sistema |
| `Administrador/Seguridad/frm_usuarios_restaurar.aspx` | Restaurar usuario eliminado |

### Modulo Control de Usuarios — Solo Administrador

| Pagina | Descripcion |
|--------|-------------|
| `Administrador/ControldeUsuarios/frm_usuariosdelsistema.aspx` | Vista general de usuarios del sistema |
| `Administrador/ControldeUsuarios/frm_usuariosdelsistema_administracion.aspx` | Aprobar, bloquear y gestionar usuarios |
| `Administrador/ControldeUsuarios/frm_usuariosdelsistema_bloquear.aspx` | Bloquear / desbloquear usuario |
| `Administrador/ControldeUsuarios/PermisosUsuarios/frm_usuarios_entidad.aspx` | Asignar entidades a usuarios |
| `Administrador/ControldeUsuarios/PermisosUsuarios/frm_administrarpermisos_usuario.aspx` | Gestionar permisos de paginas por usuario |
| `Administrador/ControldeUsuarios/PermisosUsuarios/frm_permisos_usuario.aspx` | Ver permisos asignados al usuario |
| `Administrador/ControldeUsuarios/RestaurarUsuarios/frm_restaurar_usuarios.aspx` | Restaurar usuarios eliminados |
| `Administrador/PermisosUsuarios/frm_usuarios_list.aspx` | Listado para gestion de permisos |

### Modulo Entidad — AdministradorEntidad / OperadorEntidad

| Pagina | Descripcion |
|--------|-------------|
| `Entidad/AdministrarUsuarios/frm_usuario_new.aspx` | Crear nuevo usuario de la entidad |
| `Entidad/AdministrarUsuarios/frm_administrar_usuarios.aspx` | Listar y gestionar usuarios de la entidad |
| `Entidad/AdministrarUsuarios/frm_bloqueo_usuarios.aspx` | Bloquear / desbloquear usuarios de la entidad |
| `Entidad/AdministrarUsuarios/AdministrarUsuariosTerceros/frm_usuario_new.aspx` | Crear usuario para un tercero (desde entidad) |
| `Entidad/AdministrarUsuarios/AdministrarUsuariosTerceros/frm_administrar_usuarios.aspx` | Gestionar usuarios de terceros (desde entidad) |
| `Entidad/AdministrarUsuarios/AdministrarUsuariosTerceros/frm_usuarios_entidad.aspx` | Asignar entidades a usuarios de tercero |
| `Entidad/AdicionUsuarios/frm_adicionarusuariosenmenbership.aspx` | Crear masivamente usuarios AdministradorTercero |
| `Entidad/AdicionUsuarios/frm_adicionarusuarios_mail.aspx` | Configurar correo para envio de credenciales |

### Modulo Terceros — AdministradorTercero

| Pagina | Descripcion |
|--------|-------------|
| `Terceros/AdministrarUsuarios/frm_usuario_new.aspx` | Crear nuevo usuario del tercero |
| `Terceros/AdministrarUsuarios/frm_administrar_usuarios.aspx` | Listar y gestionar usuarios del tercero |
| `Terceros/AdministrarUsuarios/frm_bloqueo_usuarios.aspx` | Bloquear / desbloquear usuarios del tercero |
| `Terceros/AdministrarUsuarios/frm_cargue_masivo_usuarios.aspx` | Preparar carga masiva desde archivo .txt |
| `Terceros/AdministrarUsuarios/frm_cargue_masivo_usuarios_cargar.aspx` | Procesar carga masiva de usuarios |
| `Terceros/CrearUsuario/frm_crearusuario.aspx` | Primer usuario del tercero (self-service) |

### Modulo Seguridad General — Todos los roles (autenticados)

| Pagina | Descripcion |
|--------|-------------|
| `SeguridadGeneral/frm_cambiarpassword.aspx` | Cambiar propia contrasena |
| `SeguridadGeneral/frm_usuarios_restaurar.aspx` | Restaurar usuario propio |

### Modulo Administrar Seguridad — Acceso especial

| Pagina | Descripcion |
|--------|-------------|
| `AdministrarSeguridad/frm_administrarusuarios_new.aspx` | Crear usuarios administradores |
| `AdministrarSeguridad/frm_administrarusuarios_list.aspx` | Listar usuarios administradores |
| `AdministrarSeguridad/frm_administrarusuarios_usuariosderol.aspx` | Ver usuarios por rol |

---

## Tablas de Base de Datos

### `usuarioentidad` — Vinculo usuario con entidad/tercero

| Campo | Tipo | Descripcion |
|-------|------|-------------|
| `usen_id` | INT (PK) | Identificador interno del usuario en el negocio |
| `UserName` | VARCHAR | Nombre de usuario (FK a aspnet_Users) |
| `usen_ent_id` | INT | ID del tercero (cuando el usuario es de tercero) |
| `usen_entidad` | INT | ID de la entidad a la que pertenece |
| `usen_tercero` | BIT | `True` si el usuario pertenece a un tercero, `False` si es de entidad |

> **Caso especial — Administrador:** Cuando el rol es `Administrador`, se inserta con `usen_ent_id=0`, `usen_entidad=0`, indicando que no pertenece a ninguna entidad especifica.

### `usuarioentidad_detallessusuario` — Auditoria de usuarios

| Campo | Tipo | Descripcion |
|-------|------|-------------|
| `usen_id` | INT | ID del usuario en negocio |
| `UserName` | VARCHAR | Nombre de usuario |
| `ter_id` | INT | Tercero asociado |
| `created_by_usen_id` | INT | ID del usuario que lo creo |
| `created_by_username` | VARCHAR | Nombre del usuario que lo creo |
| `creation_date` | DATETIME | Fecha de creacion |
| `rol` | VARCHAR | Rol asignado al usuario |
| `last_update_date` | DATETIME | Ultima modificacion |
| `action` | VARCHAR | Tipo de accion: `AsignacionDeRol`, `EliminacionDeUsuario`, `Crear usuario primera vez por operador`, etc. |

### `usuariopagina` — Permisos individuales por pagina

| Campo | Tipo | Descripcion |
|-------|------|-------------|
| `usen_id` | INT | Usuario al que aplica el permiso |
| `pag_id` | INT | Pagina restringida |
| `denegado` | BIT | Si la pagina esta denegada para ese usuario |

> Este mecanismo permite **denegarle paginas especificas a un usuario** incluso si su rol tendria acceso. Es una capa adicional de control por encima del rol.

### Tablas del Membership Provider (ASP.NET)

| Tabla | Descripcion |
|-------|-------------|
| `aspnet_Users` | Usuarios registrados |
| `aspnet_Membership` | Datos de autenticacion (password hash, bloqueos) |
| `aspnet_Roles` | Roles disponibles |
| `aspnet_UsersInRoles` | Asignacion usuario → rol |
| `aspnet_Applications` | Aplicaciones (contexto de Membership) |

---

## Stored Procedures

### Gestion de usuarioentidad

| Stored Procedure | Descripcion |
|-----------------|-------------|
| `usuarioentidad_insert` | Crear vinculo usuario-entidad/tercero |
| `usuarioentidad_delete` | Eliminar vinculo usuario-entidad |
| `usuarioentidad_list` | Listar entidades/terceros de un usuario |
| `usuarioentidad_list_usuario` | Listar todas las entidades del usuario |
| `usuarioentidad_list_porentidadyusuario` | Validar si un usuario ya existe en la entidad |
| `usuarioentidad_list_porusuarioyentidad` | Obtener relacion usuario-entidad especifica |
| `usuarioentidad_list_tercero` | Listar terceros del usuario |
| `UsuarioEntidad_List_Por_UserName_Tercero_Entidad` | Obtener combinacion usuario-tercero-entidad |
| `usuarioentidad_list_entidad_all` | Listar todos los registros usuario-entidad |
| `usuarioentidad_list_por_tercero` | Listar usuarios de un tercero |
| `UsuarioEntidad_ValidaEliminacion` | Verificar si el usuario puede ser eliminado |

### Auditoria de usuarios

| Stored Procedure | Descripcion |
|-----------------|-------------|
| `Usuarioentidad_DetallesUsuario_Insert` | Insertar registro de auditoria de usuario |
| `Usuarioentidad_detallesusuario_Update` | Actualizar auditoria (nuevo rol, accion, etc.) |

### Permisos de paginas

| Stored Procedure | Descripcion |
|-----------------|-------------|
| `usuariopagina_insert` | Asignar permiso de pagina a usuario |
| `usuariopagina_delete` | Eliminar permiso de pagina a usuario |
| `usuariopagina_list_porusuarioypagina` | Consultar permiso especifico usuario-pagina |
| `paginas_por_rol_list` | Listar paginas disponibles para un rol |
| `paginas_list_porrolypagina` | Consultar pagina por rol y pagina especifica |

### Validaciones y otros

| Stored Procedure | Descripcion |
|-----------------|-------------|
| `validar_usuario` | Verificar si el usuario esta bloqueado |
| `variables_generales_lista` | Obtener limites configurados (usuarios maximos por operador) |
| `proceso_insert` | Registrar inicio de proceso de carga masiva |
| `proceso_update_estado` | Actualizar estado del proceso de carga masiva |
| `tmp_usuarioporoperador_list` | Listar usuarios del archivo temporal de importacion |
| `logmensaje_insert` | Insertar registro en el log del sistema |

---

## Flujo Tecnico de Creacion

El siguiente diagrama muestra la secuencia de llamadas tecnicas al crear un usuario:

```
[Formulario ASPX]
       |
       | Membership.CreateUser(username, password, email, question, answer, isApproved)
       |
[aspnet_Users + aspnet_Membership]
       |
       | usuarioentidad_insert(username, ter_id, ent_id, esT ercero)
       |
[usuarioentidad]
       |
       | Usuarioentidad_DetallesUsuario_Insert(username, ter_id, created_by, date)
       |
[usuarioentidad_detallessusuario]
       |
       | Roles.AddUserToRole(username, rol)
       |
[aspnet_UsersInRoles]
       |
       | Usuarioentidad_detallesusuario_Update(username, rol, action="AsignacionDeRol")
       |
[usuarioentidad_detallessusuario actualizado]
       |
       | cls_log.logger(evento, username, detalle)
       |
[logmensaje]
```

---

## Gestion de Bloqueo y Restauracion

### Tipos de bloqueo

| Tipo | Causa | Como se desbloquea |
|------|-------|-------------------|
| **Bloqueo por intentos fallidos** | El usuario falla la contrasena repetidamente | `MembershipUser.UnlockUser()` desde administracion |
| **Bloqueo manual** | Administrador deshabilita el usuario | `MembershipUser.IsApproved = False` → `Membership.UpdateUser()` |
| **Bloqueo de beneficiario** | Bloqueo a nivel de negocio para no adquirir creditos | Gestionado en `/Entidad/BloquearBeneficiario/` |

### Paginas de bloqueo/desbloqueo

| Pagina | Quien accede | Descripcion |
|--------|-------------|-------------|
| `Administrador/ControldeUsuarios/frm_usuariosdelsistema_bloquear.aspx` | Administrador | Bloquear/desbloquear cualquier usuario |
| `Administrador/ControldeUsuarios/frm_usuariosdelsistema_administracion.aspx` | Administrador | Ver detalles y gestionar estado del usuario |
| `Entidad/AdministrarUsuarios/frm_bloqueo_usuarios.aspx` | AdministradorEntidad | Bloquear usuarios de su entidad |
| `Terceros/AdministrarUsuarios/frm_bloqueo_usuarios.aspx` | AdministradorTercero | Bloquear usuarios de su tercero |

### Restauracion de usuarios

Cuando un usuario es eliminado del sistema, puede ser restaurado:

| Pagina | Descripcion |
|--------|-------------|
| `Administrador/Seguridad/frm_usuarios_restaurar.aspx` | Restaurar desde modulo de seguridad |
| `Administrador/ControldeUsuarios/RestaurarUsuarios/frm_restaurar_usuarios.aspx` | Restaurar desde control de usuarios |
| `SeguridadGeneral/frm_usuarios_restaurar.aspx` | Restaurar usuario propio |

**Proceso de eliminacion de usuario (antes de que se pueda restaurar):**
1. Elimina registros de `usuariopagina`
2. Elimina registros de `usuarioentidad`
3. Marca `usuarioentidad_detallessusuario` con accion `EliminacionDeUsuario`
4. Valida via `UsuarioEntidad_ValidaEliminacion` que no haya registros dependientes

---

## Carga Masiva de Usuarios

### Desde Tercero (archivo .txt)

**Paginas involucradas:**
1. `Terceros/AdministrarUsuarios/frm_cargue_masivo_usuarios.aspx` — Preparacion y subida
2. `Terceros/AdministrarUsuarios/frm_cargue_masivo_usuarios_cargar.aspx` — Procesamiento

**Formato del archivo .txt:**

```
ter_id,username,email,pregunta_seguridad,respuesta_seguridad
1234,juanperez,juan@empresa.com,mascota,firulais
1234,mariagomez,maria@empresa.com,ciudad,bogota
```

**Validaciones aplicadas:**

| Validacion | Detalle |
|-----------|---------|
| Extension del archivo | Solo `.txt` |
| Tamano maximo | 4 MB |
| Campos por linea | Exactamente 5 separados por coma |
| Longitud del username | Maximo 25 caracteres |
| Espacios en username | No permitidos |
| Formato del email | Debe ser email valido |
| ter_id en archivo | Debe coincidir con el tercero del usuario autenticado |
| Usuario duplicado | No puede existir en `usuarioentidad` |
| Limite de usuarios | Verificado via `variables_generales_lista` |

**Proceso de carga (asincrono en hilo de fondo):**

```
Para cada linea del archivo:
  1. Generar contrasena via fn_generaclave()
  2. Validar username (longitud, espacios, duplicados)
  3. usuarioentidad_insert()
  4. Membership.CreateUser(username, password, email, question, answer)
  5. Roles.AddUserToRole(username, rol_seleccionado)
  6. Usuarioentidad_DetallesUsuario_Insert()
  7. Agregar credenciales a lista de correo

Al terminar:
  - Enviar correo con todas las credenciales
  - Si hubo errores: crear archivo ErroresCreacionMasivaUsuarios[fecha][ter_id][proceso_id].txt
  - Actualizar proceso_update_estado()
  - Registrar en log
```

### Desde Entidad (masiva por terceros vinculados)

**Pagina:** `Entidad/AdicionUsuarios/frm_adicionarusuariosenmenbership.aspx`

- No requiere archivo: el sistema toma la lista de terceros de la entidad automaticamente
- Genera credenciales predecibles basadas en `ter_id`
- Crea un `AdministradorTercero` por cada tercero que no tenga usuario aun
- Envia todas las credenciales al correo configurado

---

## Autenticacion de Doble Factor (2FA)

El sistema tiene soporte para **doble factor de autenticacion (2FA)** configurable.

**Configuracion en Web.config:**

```xml
<add key="Auth2FA" value="NO" />
<add key="TiemppoCodigo2FA" value="5" />
```

**Flujo cuando Auth2FA = "SI":**

```
Login exitoso (usuario + contrasena correctos)
        |
        | ¿Auth2FA = "SI"?
       / \
     SI   NO
      |    |
  Redirige  Acceso
  a pagina  directo
  de 2FA    al sistema
      |
  Ingresa codigo
  de verificacion
      |
  Codigo valido y
  dentro de los
  [TiemppoCodigo2FA] minutos
      |
  Acceso al sistema
```

**Archivos relacionados con 2FA:**
- `login.aspx.vb` — Verifica el flag y redirige si aplica
- La implementacion completa de 2FA esta en la rama `Ajustes/AndresEspitia-Ticket1138-AjustesIngresoDobleFactorDeValidacion` (rama actual)

---

## Mapa de Archivos del Sistema

### Archivos de logica de negocio (App_Code)

| Archivo | Proposito |
|---------|-----------|
| `App_Code/cls_sygnus.vb` | Utilidades del negocio: obtener entidad/tercero del usuario, envio de correos, validaciones |
| `App_Code/cls_log.vb` | Registro de eventos y auditoria del sistema |
| `App_Code/bdsygnus.dbml` | Definicion del DataContext LINQ-to-SQL (800+ SPs) |
| `App_Code/bdsygnus.designer.vb` | Codigo generado automaticamente para acceso a datos |

### Archivos de configuracion

| Archivo | Proposito |
|---------|-----------|
| `Web.config` | Configuracion global: Membership, RoleManager, cadenas de conexion, llaves de app |
| `login.aspx.vb` | Autenticacion, obtencion de rol, flujo de 2FA |
| `Default.aspx.vb` | Construccion del menu de navegacion segun el rol |

### Estructura completa de directorios de usuarios

```
/
|-- Administrador/
|   |-- Seguridad/                          <- Solo Administrador
|   |   |-- frm_usuarios_new.aspx
|   |   |-- frm_usuarios_list.aspx
|   |   |-- frm_usuarios_rol.aspx
|   |   |-- frm_usuarios_entidad.aspx
|   |   |-- frm_usuarios_update.aspx
|   |   |-- frm_usuarios_delete.aspx
|   |   |-- frm_usuarios_restaurar.aspx
|   |
|   |-- ControldeUsuarios/                  <- Solo Administrador
|   |   |-- frm_usuariosdelsistema.aspx
|   |   |-- frm_usuariosdelsistema_administracion.aspx
|   |   |-- frm_usuariosdelsistema_bloquear.aspx
|   |   |-- PermisosUsuarios/
|   |   |   |-- frm_usuarios_entidad.aspx
|   |   |   |-- frm_administrarpermisos_usuario.aspx
|   |   |   |-- frm_permisos_usuario.aspx
|   |   |-- RestaurarUsuarios/
|   |       |-- frm_restaurar_usuarios.aspx
|   |
|   |-- PermisosUsuarios/                   <- Solo Administrador
|       |-- frm_usuarios_list.aspx
|
|-- Entidad/
|   |-- AdministrarUsuarios/                <- AdministradorEntidad
|   |   |-- frm_usuario_new.aspx
|   |   |-- frm_administrar_usuarios.aspx
|   |   |-- frm_bloqueo_usuarios.aspx
|   |   |-- AdministrarUsuariosTerceros/
|   |       |-- frm_usuario_new.aspx
|   |       |-- frm_administrar_usuarios.aspx
|   |       |-- frm_usuarios_entidad.aspx
|   |
|   |-- AdicionUsuarios/                    <- AdministradorEntidad
|       |-- frm_adicionarusuariosenmenbership.aspx
|       |-- frm_adicionarusuarios_mail.aspx
|
|-- Terceros/
|   |-- AdministrarUsuarios/                <- AdministradorTercero
|   |   |-- frm_usuario_new.aspx
|   |   |-- frm_administrar_usuarios.aspx
|   |   |-- frm_bloqueo_usuarios.aspx
|   |   |-- frm_cargue_masivo_usuarios.aspx
|   |   |-- frm_cargue_masivo_usuarios_cargar.aspx
|   |
|   |-- CrearUsuario/                       <- AdministradorTercero (primer usuario)
|       |-- frm_crearusuario.aspx
|
|-- AdministrarSeguridad/                   <- Acceso especial
|   |-- frm_administrarusuarios_new.aspx
|   |-- frm_administrarusuarios_list.aspx
|   |-- frm_administrarusuarios_usuariosderol.aspx
|
|-- SeguridadGeneral/                       <- Todos los usuarios autenticados
    |-- frm_cambiarpassword.aspx
    |-- frm_usuarios_restaurar.aspx
```

---

*Documentacion generada para la Plataforma SYGNUS CREMIL — Sistema de Usuarios v1.0*
