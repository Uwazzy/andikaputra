import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from '../db/database.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function escapeSqlValue(value: unknown): string {
  if (value === null || value === undefined) {
    return 'NULL';
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : 'NULL';
  }
  if (typeof value === 'boolean') {
    return value ? '1' : '0';
  }
  const str = String(value)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
  return `'${str}'`;
}

function buildInsertStatements(
  tableName: string,
  rows: Array<Record<string, unknown>>
): string {
  if (rows.length === 0) {
    return `-- Tidak ada data pada tabel \`${tableName}\`\n`;
  }
  const columns = Object.keys(rows[0]);
  const colList = columns.map((c) => `\`${c}\``).join(', ');
  const lines = rows.map((row) => {
    const vals = columns.map((col) => escapeSqlValue(row[col])).join(', ');
    return `INSERT INTO \`${tableName}\` (${colList}) VALUES (${vals});`;
  });
  return `-- Data tabel \`${tableName}\` (${rows.length} baris)\n${lines.join('\n')}\n`;
}

export function generatePhpMyAdminSqlDump(): string {
  const schemaPath = path.resolve(__dirname, '..', 'db', 'mysql_schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');

  const tablesToDump = [
    'categories',
    'districts',
    'facilities',
    'barbershops',
    'barbershop_facilities',
    'services',
    'photos',
    'reviews',
  ];

  const dumpSections: string[] = [
    '-- Export SQL Siap Import ke phpMyAdmin / MySQL',
    '-- Sistem Informasi Barbershop Kota Pangkalpinang (PangkalBarber)',
    `-- Dihasilkan pada: ${new Date().toISOString()}`,
    '',
    'SET FOREIGN_KEY_CHECKS = 0;',
    '',
    schemaSql,
    '',
  ];

  for (const table of tablesToDump) {
    const rows = db
      .prepare(`SELECT * FROM ${table} ORDER BY id ASC`)
      .all() as Array<Record<string, unknown>>;
    dumpSections.push(buildInsertStatements(table, rows));
  }

  dumpSections.push('SET FOREIGN_KEY_CHECKS = 1;');
  dumpSections.push('');
  return dumpSections.join('\n');
}
