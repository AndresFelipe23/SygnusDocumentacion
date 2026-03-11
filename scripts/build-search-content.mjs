/**
 * Indexa el contenido de los .md en src/docs para búsqueda full-text.
 * Genera public/search-content.json.
 * Ejecutar: node scripts/build-search-content.mjs (o npm run search:content)
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const docsDir = path.join(root, 'src/docs');
const outPath = path.join(root, 'public/search-content.json');

/** Mapeo de ruta relativa del .md → URL pública */
function pathToHref(relPath) {
  const normalized = relPath.replace(/\\/g, '/');
  if (normalized.startsWith('proyectos/cremil/')) {
    const name = path.basename(normalized, '.md');
    return `/proyectos/sygnus-cremil/${name}`;
  }
  return '/' + normalized.replace(/\.md$/, '');
}

function stripFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (match) return { front: match[1], body: match[2] };
  return { front: '', body: raw };
}

function getTitle(front) {
  const m = front.match(/title:\s*["']?([^"'\n]+)/);
  return m ? m[1].trim() : '';
}

/** Convierte markdown a texto plano para búsqueda y snippet */
function mdToPlain(md) {
  return md
    .replace(/^#+\s*(.*)$/gm, '$1\n')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]/g, '$1')
    .replace(/^[-*]\s+/gm, ' ')
    .replace(/^\d+\.\s+/gm, ' ')
    .replace(/^>\s*/gm, ' ')
    .replace(/\s*\|.+\|\s*/g, ' ')
    .replace(/\s*---+\s*/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalize(str) {
  if (!str) return '';
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function walkDir(dir, list = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    const rel = path.relative(docsDir, full).replace(/\\/g, '/');
    if (e.isDirectory()) walkDir(full, list);
    else if (e.name.endsWith('.md')) list.push({ full, rel });
  }
  return list;
}

const pages = [];
const files = walkDir(docsDir);

for (const { full, rel } of files) {
  const raw = fs.readFileSync(full, 'utf-8');
  const { front, body } = stripFrontmatter(raw);
  const title = getTitle(front) || path.basename(rel, '.md');
  const plain = mdToPlain(body);
  const contentNormalized = normalize(plain);
  const contentPlain = plain.slice(0, 3500);
  const href = pathToHref(rel);

  pages.push({
    href,
    title,
    contentNormalized,
    contentPlain,
  });
}

// Incluir esquema de BD: cada tabla con todos sus campos para buscar p. ej. "age_ruta"
const schemaPath = path.join(root, 'src/data/sygnus-cremil-schema.json');
if (fs.existsSync(schemaPath)) {
  const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf-8'));
  for (const table of schema.tables || []) {
    const tableName = table.tableName;
    const columnNames = (table.columns || []).map((c) => c.name);
    const allNames = [tableName, ...columnNames].join(' ');
    pages.push({
      href: `/bases-datos#tbl-${tableName}`,
      title: tableName,
      contentNormalized: normalize(allNames),
      contentPlain: `Tabla: ${tableName}. Campos: ${columnNames.join(', ')}`,
    });
  }
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify({ pages }, null, 0), 'utf-8');
console.log('Generado:', outPath, '(', pages.length, 'páginas)');
