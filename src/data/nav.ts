export interface NavLink {
  href: string;
  label: string;
  color: string;
  dot?: boolean;
  indent?: boolean;
}

export interface NavSection {
  heading?: string;
  links: NavLink[];
}

export const navSections: NavSection[] = [
  {
    links: [
      { href: '/', label: 'Resumen general', dot: true, color: 'bg-cyan-400' },
    ],
  },
  {
    heading: 'Arquitectura técnica',
    links: [
      { href: '/servicios',          label: 'Servicios y APIs',            color: 'text-cyan-500' },
      { href: '/bases-datos',        label: 'Bases de datos',              color: 'text-emerald-500' },
      { href: '/stored-procedures',  label: 'Procedimientos almacenados',  color: 'text-amber-500' },
    ],
  },
  {
    heading: 'Proyectos',
    links: [
      { href: '/proyectos/sygnus-cremil',              label: 'Sygnus Cremil',          color: 'text-indigo-500' },
      { href: '/proyectos/sygnus-cremil/roles',        label: 'Sistema de Roles',       color: 'text-indigo-300', indent: true },
      { href: '/proyectos/sygnus-cremil/conceptos',    label: 'Conceptos del Dominio',  color: 'text-indigo-300', indent: true },
      { href: '/proyectos/sygnus-cremil/usuarios',     label: 'Sistema de Usuarios',    color: 'text-indigo-300', indent: true },
      { href: '/proyectos/sygnus-cremil/consulta-cupo', label: 'Proceso Consulta de Cupo', color: 'text-indigo-300', indent: true },
      { href: '/proyectos/sygnus-cremil/base-datos',   label: 'Base de datos Sygnus Cremil', color: 'text-indigo-300', indent: true },
      { href: '/proyectos/sygnus-humano',              label: 'Sygnus humano',          color: 'text-indigo-500' },
      { href: '/proyectos/portal-cremil',              label: 'Portal del beneficiario CREMIL',          color: 'text-indigo-500' },
      { href: '/proyectos/portal-humano',              label: 'Portal del beneficiario HUMANO',          color: 'text-indigo-500' },

    ],
  },
  {
    heading: 'Conocimiento',
    links: [
      { href: '/procesos', label: 'Procesos y guías', color: 'text-fuchsia-500' },
      { href: '/glosario', label: 'Glosario',         color: 'text-slate-400' },
    ],
  },
];

export interface SearchItem {
  label: string;
  href: string;
  section?: string;
  /** Palabras clave adicionales para la búsqueda (ej: "bd", "tablas", "cremil") */
  keywords?: string[];
}

export const searchIndex: SearchItem[] = [
  { label: 'Resumen general',            href: '/', keywords: ['inicio', 'home'] },
  { label: 'Sygnus Cremil',              href: '/proyectos/sygnus-cremil',           section: 'Proyectos', keywords: ['cremil', 'sygnus', 'plataforma'] },
  { label: 'Sistema de Roles',           href: '/proyectos/sygnus-cremil/roles',     section: 'Sygnus Cremil', keywords: ['roles', 'rbac', 'permisos', 'administrador'] },
  { label: 'Conceptos del Dominio',      href: '/proyectos/sygnus-cremil/conceptos', section: 'Sygnus Cremil', keywords: ['conceptos', 'dominio', 'entidad', 'tercero', 'novedad', 'libranza'] },
  { label: 'Sistema de Usuarios',       href: '/proyectos/sygnus-cremil/usuarios',  section: 'Sygnus Cremil', keywords: ['usuarios', 'crear usuario', 'membership'] },
  { label: 'Proceso Consulta de Cupo',   href: '/proyectos/sygnus-cremil/consulta-cupo', section: 'Sygnus Cremil', keywords: ['cupo', 'consulta cupo', 'validacion', 'disponibilidad'] },
  { label: 'Base de datos Sygnus Cremil', href: '/proyectos/sygnus-cremil/base-datos',  section: 'Sygnus Cremil', keywords: ['er', 'diagrama', 'cremil'] },
  { label: 'Servicios y APIs',           href: '/servicios',                         section: 'Arquitectura técnica', keywords: ['api', 'servicios'] },
  { label: 'Bases de datos',             href: '/bases-datos',                       section: 'Arquitectura técnica', keywords: ['bd', 'base de datos', 'tablas', 'esquema', 'sql', 'bdsygnuscremil'] },
  { label: 'Procedimientos almacenados', href: '/stored-procedures',                 section: 'Arquitectura técnica', keywords: ['sp', 'stored procedure', 'procedimientos'] },
  { label: 'Procesos y guías',           href: '/procesos',                         section: 'Conocimiento', keywords: ['procesos', 'guias'] },
  { label: 'Glosario',                   href: '/glosario',                          section: 'Conocimiento', keywords: ['glosario', 'terminos'] },
];
