/**
 * Parsea script.sql de Sygnus Cremil y genera JSON con todas las tablas y columnas.
 * Uso: node scripts/parse-sql-schema.mjs
 * Genera: src/data/sygnus-cremil-schema.json
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const sqlPath = path.join(root, 'src/docs/bases-de-datos/script.sql');
const outPath = path.join(root, 'src/data/sygnus-cremil-schema.json');

const sql = fs.readFileSync(sqlPath, 'utf16le');

const tables = [];
const tableRegex = /CREATE TABLE\s+\[dbo\]\.\[([^\]]+)\]\s*\(/gi;
let match;
const tableStarts = [];
while ((match = tableRegex.exec(sql)) !== null) {
  tableStarts.push({ name: match[1], index: match.index });
}

for (let i = 0; i < tableStarts.length; i++) {
  const { name: tableName, index: start } = tableStarts[i];
  const end = i + 1 < tableStarts.length ? tableStarts[i + 1].index : sql.length;
  const block = sql.slice(start, end);

  const columns = [];
  const pkCols = new Set();
  const pkMatch = block.match(/CONSTRAINT\s+\[PK_[^\]]+\]\s+PRIMARY KEY[^(]+\(\s*\[([^\]]+)\]/);
  if (pkMatch) {
    const pkSection = block.slice(block.indexOf('PRIMARY KEY'));
    const bracketStart = pkSection.indexOf('(');
    const bracketEnd = pkSection.indexOf(')', bracketStart);
    const pkContent = pkSection.slice(bracketStart + 1, bracketEnd);
    const pkColMatches = pkContent.matchAll(/\[([^\]]+)\]/g);
    for (const m of pkColMatches) pkCols.add(m[1]);
  }

  const lines = block.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('CONSTRAINT') || trimmed.startsWith(')') || trimmed === '') continue;
    const colMatch = line.match(/^\s*\[([^\]]+)\]\s*\[([^\]]+)\](?:\(([^)]*)\))?\s*(IDENTITY\s*\(\s*\d+\s*,\s*\d+\s*\))?\s*(NULL|NOT NULL)?/);
    if (!colMatch) continue;
    const [, colName, typeName, typeParams, identityPart, nullPart] = colMatch;
    const type = typeParams != null && typeParams.length > 0
      ? `${typeName}(${typeParams})`
      : typeName;
    columns.push({
      name: colName,
      type,
      nullable: nullPart !== 'NOT NULL',
      identity: /IDENTITY\s*\(\s*\d+\s*,\s*\d+\s*\)/.test(line),
      primaryKey: pkCols.has(colName),
    });
  }

  if (columns.length > 0) {
    tables.push({ tableName, columns });
  }
}

const output = {
  database: 'bdsygnuscremil',
  description: 'Esquema extraído de script.sql — Sygnus Cremil',
  generatedAt: new Date().toISOString(),
  tables,
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(output, null, 2), 'utf-8');
console.log(`Generado: ${outPath} (${tables.length} tablas)`);
