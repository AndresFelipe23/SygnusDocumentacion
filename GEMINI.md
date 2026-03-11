# SygnusDocumentacion - Contexto de Gemini

Este archivo proporciona contexto técnico e instrucciones para Gemini CLI en el proyecto **SygnusDocumentacion**.

## Descripción del Proyecto
SygnusDocumentacion es el centro de documentación técnica interna y personal para la empresa. Está construido con **Astro 6** y **Tailwind CSS 4**, utilizando **Bun** como motor principal.

### Alcance de la Documentación
El proyecto está diseñado para centralizar y organizar información crítica sobre:
- **Infraestructura:** Servicios y proyectos.
- **Bases de Datos:** Esquemas, diccionarios de datos y procedimientos almacenados.
- **Operaciones:** Guías paso a paso, procedimientos de procesos y definiciones técnicas.
- **Conocimiento:** Documentación técnica general y manuales de usuario.

### Tecnologías Principales
- **Framework:** [Astro v6.x](https://astro.build/)
- **Estilos:** [Tailwind CSS v4.x](https://tailwindcss.com/)
- **Runtime/Package Manager:** [Bun](https://bun.sh/)
- **Lenguaje:** TypeScript / Astro Components / Markdown / MDX (Recomendado para documentación)

## Estructura del Proyecto
```text
/
├── src/
│   ├── components/    # Componentes reutilizables (.astro)
│   ├── layouts/       # Plantillas de página principales
│   ├── pages/         # Rutas del sitio (index.astro, etc.)
│   ├── styles/        # Archivos CSS globales (global.css)
│   └── assets/        # Recursos estáticos procesados por Vite
├── public/            # Archivos estáticos servidos directamente
├── astro.config.mjs   # Configuración de Astro y Vite
└── tsconfig.json      # Configuración de TypeScript
```

## Comandos de Desarrollo
Todos los comandos deben ejecutarse preferiblemente con `bun`:

- **Instalar dependencias:** `bun install`
- **Servidor de desarrollo:** `bun dev` (Inicia en `localhost:4321`)
- **Construir para producción:** `bun build` (Genera salida en `./dist/`)
- **Previsualizar construcción:** `bun preview`
- **Comandos de Astro CLI:** `bun astro [comando]`

## Convenciones de Desarrollo
- **Componentes:** Utilizar componentes de Astro (`.astro`) para la estructura UI y lógica de servidor (frontmatter).
- **Estilos:** Tailwind CSS 4 está configurado como plugin de Vite. Los estilos globales se encuentran en `src/styles/global.css` y se importan en `src/pages/index.astro`.
- **Layouts:** Usar `src/layouts/Layout.astro` como base para todas las páginas nuevas.
- **Tipado:** Seguir las definiciones de TypeScript configuradas en el proyecto.

## Notas Adicionales
- El proyecto utiliza la nueva integración de Tailwind 4 mediante `@tailwindcss/vite`.
- Evitar el uso de librerías de UI externas a menos que se solicite explícitamente.
