// Comprueba que cada SHA-256 de los registros de evidencia DAT coincide con el archivo en artifacts/.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dir = `${root}docs/auditoria/papeles/`;
const registros = readdirSync(dir).filter((f) => /^(REGISTRO_EVIDENCIA_DAT|LC-DAT-\d\d_REGISTRO_EVIDENCIA)\.csv$/.test(f));
const campos = (l) => [...l.matchAll(/"((?:[^"]|"")*)"|([^,]+)/g)].map((m) => m[1] ?? m[2]);
const vistos = new Set();
let total = 0;
const fallos = [];

for (const f of registros) {
  const [cab, ...filas] = readFileSync(dir + f, 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter(Boolean).map(campos);
  for (const fila of filas) {
    const r = Object.fromEntries(cab.map((k, i) => [k, fila[i]]));
    total++;
    if (vistos.has(r.codigo)) fallos.push(`duplicado ${r.codigo}`);
    vistos.add(r.codigo);
    const ruta = root + r.archivo;
    if (!existsSync(ruta)) fallos.push(`falta ${r.codigo} ${r.archivo}`);
    else if (createHash('sha256').update(readFileSync(ruta)).digest('hex') !== r.sha256) fallos.push(`huella distinta ${r.codigo}`);
  }
}
console.log(`${total} evidencias en ${registros.length} registros; ${fallos.length} fallos`);
fallos.forEach((x) => console.log(' -', x));
process.exitCode = fallos.length ? 1 : 0;

// Capturas de pantalla completa: cada imagen debe conservar la huella registrada.
{
  const [cab, ...filas] = readFileSync(dir + 'REGISTRO_CAPTURAS_REALES.csv', 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter(Boolean).map(campos);
  const malas = filas.filter((f) => {
    const r = Object.fromEntries(cab.map((k, i) => [k, f[i]]));
    return !existsSync(dir + r.archivo) || createHash('sha256').update(readFileSync(dir + r.archivo)).digest('hex') !== r.sha256_imagen;
  });
  console.log(`${filas.length} capturas de pantalla completa; ${malas.length} fallos`);
  if (malas.length) process.exitCode = 1;
}
