import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const localPhp=fileURLToPath(new URL('../runtime/tools/php/php.exe',import.meta.url));
const windowsPhp=process.platform==='win32'
 ? [localPhp,'C:/xampp/php/php.exe'].find(path=>existsSync(path))
 : undefined;
export const php=process.env.PHP_BIN||windowsPhp||'php';
