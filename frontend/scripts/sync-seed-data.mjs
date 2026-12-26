import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sourceDir = resolve(__dirname, '..', '..', 'data', 'verified-seed');
const targetDir = resolve(__dirname, '..', 'public', 'data');

mkdirSync(targetDir, { recursive: true });

for (const file of readdirSync(sourceDir)) {
  if (file.endsWith('.json')) {
    copyFileSync(resolve(sourceDir, file), resolve(targetDir, file));
  }
}

console.log('[sync-seed-data] Synced verified JSON seed files to frontend/public/data/');
