---
title: Conceptos del Dominio — Plataforma SYGNUS CREMIL
---

# Conceptos del Dominio — SYGNUS CREMIL

Glosario funcional de los conceptos clave que operan en la plataforma. Entender estas entidades es fundamental para interpretar los flujos, las bases de datos y los procedimientos del sistema.

---

## Entidad

Una **entidad** representa una institución o dependencia militar registrada en el sistema (por ejemplo, un batallón, brigada o unidad). Es el nivel organizacional principal al que pertenecen los usuarios operativos.

- Cada entidad tiene sus propios usuarios: `AdministradorEntidad`, `OperadorEntidad`, `AuditorEntidad`, `UsuarioEntidad`
- Los datos de vinculación usuario-entidad se almacenan en la tabla `usuarioentidad`
- Un usuario solo puede pertenecer a una entidad a la vez

---

## Tercero

Un **tercero** es una organización externa vinculada al sistema (cooperativas, fondos de empleados, entidades financieras). Los terceros pueden tener sus propios administradores y usuarios.

- Roles asociados: `AdministradorTercero`, `UsuarioTercero`
- Un tercero puede tener múltiples convenios activos con CREMIL
- La tabla `usuarioentidad` también gestiona la vinculación usuario-tercero

---

## Novedad

Una **novedad** es cualquier evento o cambio en la situación financiera o laboral de un afiliado que debe ser reportado al sistema. Es el concepto central del flujo operativo de la plataforma.

### Tipos de novedad

| Tipo | Descripción |
|------|-------------|
| Libranza | Descuento periódico autorizado por el afiliado a favor de un tercero |
| Embargo | Descuento ordenado judicialmente |
| Cuota de manejo | Cargo administrativo por productos financieros |
| Novedad de ingreso | Registro de un nuevo afiliado o beneficiario |
| Novedad de retiro | Salida de un afiliado del sistema |

### Estados de una novedad

- **Pendiente** — registrada pero no procesada
- **Bloqueada** — en espera de validación o resolución
- **Procesada** — incluida en el plano del periodo
- **Rechazada** — no cumple las reglas de validación

---

## Libranza

Una **libranza** es una autorización del afiliado para que CREMIL descuente de su mesada una cuota a favor de un tercero (banco, cooperativa, etc.).

- Tiene una vigencia definida por número de cuotas o fecha de vencimiento
- Requiere aprobación del afiliado mediante firma o código de autorización
- Se procesa en cada periodo de nómina
- Puede bloquearse si el afiliado tiene paz y salvo pendiente o si supera el tope de descuento

---

## Periodo

Un **periodo** es el ciclo de nómina en el que se liquidan y procesan todas las novedades activas. Generalmente corresponde a un mes calendario.

- Cada periodo tiene una fecha de apertura y cierre
- Durante el cierre se genera el **plano** con los descuentos de ese mes
- No se pueden modificar novedades de un periodo ya cerrado

---

## Plano

Un **plano** es el archivo estructurado que se genera al cierre de cada periodo. Contiene los descuentos de todos los afiliados agrupados por tercero.

- Cada tercero recibe su propio plano con los registros que le corresponden
- El formato puede variar por convenio con el tercero
- Es el insumo que usan los terceros para aplicar los pagos o débitos

---

## Paz y Salvo

El **paz y salvo** certifica que un afiliado no tiene obligaciones pendientes con un tercero o con CREMIL.

- Puede ser requerido antes de aprobar nuevas libranzas
- Se consulta automáticamente en ciertos flujos del sistema
- Un afiliado sin paz y salvo puede tener sus novedades bloqueadas

---

## Embargo

Un **embargo** es un descuento de origen judicial que CREMIL está obligado a aplicar sobre la mesada del afiliado. A diferencia de la libranza, no requiere autorización del afiliado.

- Tiene prelación legal sobre las libranzas voluntarias
- El monto embargable está limitado por ley (generalmente hasta el 50% de la mesada)
- Se registra con la resolución o auto judicial de respaldo

---

## Afiliado

Un **afiliado** es el militar retirado o en actividad que recibe beneficios de CREMIL y sobre cuya mesada se aplican los descuentos del sistema.

- Es la entidad central de todos los procesos de nómina
- Puede tener múltiples novedades activas simultáneamente

---

## Mesada

La **mesada** es el pago periódico (pensión o asignación de retiro) que recibe el afiliado. Es la base sobre la que se calculan todos los descuentos.

- El valor de la mesada determina el tope máximo de descuentos aplicables
- Los descuentos se priorizan: embargos primero, luego libranzas por antigüedad

---

## Convenio

Un **convenio** es el acuerdo formal entre CREMIL y un tercero que habilita la operación de libranzas a través del sistema.

- Define los términos operativos: formatos de plano, fechas de corte, tasas máximas
- Un tercero puede tener varios convenios activos
- Se configura desde el módulo administrativo

---

*Documentación generada para la Plataforma SYGNUS CREMIL — Conceptos del Dominio v1.0*
