// Non-destructive, narrowly scoped patch for the AeroNIX app shell.
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, copyFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
const root = process.cwd();
const tsPath = resolve(root, 'src/app/app.component.ts');
const htmlPath = resolve(root, 'src/app/app.component.html');
const support = resolve(root, 'src/app/aeronix-support/aeronix-support.component.ts');
function assert(value, message) { if (!value) throw new Error(message); }
function one(text, regex, label) {
  const matches = [...text.matchAll(regex)];
  assert(matches.length === 1, 'Unknown app shell: expected exactly one ' + label + '. No changes made.');
  return matches[0];
}
try {
  assert([tsPath, htmlPath, support].every(existsSync), 'Run this command in the project root after extracting this update.');
  const oldTs = readFileSync(tsPath, 'utf8');
  const oldHtml = readFileSync(htmlPath, 'utf8');
  const importLine = "import { AeronixSupportComponent } from './aeronix-support/aeronix-support.component';";
  const usage = '<app-aeronix-support></app-aeronix-support>';
  let ts = oldTs;
  let html = oldHtml;
  const list = one(ts, /\bimports\s*:\s*\[[^\]]*\]/g, 'component imports array');
  assert(/\bRouterOutlet\b/.test(list[0]), 'Unknown app shell imports. No changes made.');
  if (!/\bAeronixSupportComponent\b/.test(list[0])) {
    ts = ts.replace(list[0], list[0].replace(/\]$/, ', AeronixSupportComponent]'));
    // Remove a possible doubled comma if an existing array had a trailing comma.
    ts = ts.replace(/,\s*, AeronixSupportComponent\]/, ', AeronixSupportComponent]');
  }
  if (!ts.includes(importLine)) {
    assert(!/import[^;]*\bAeronixSupportComponent\b/.test(oldTs), 'A different support import already exists; check manually.');
    const anchor = one(ts, /(?:^|\n)@Component\s*\(/g, '@Component decorator');
    ts = ts.slice(0, anchor.index) + '\n' + importLine + '\n' + ts.slice(anchor.index);
  }
  if (!html.includes(usage)) {
    const anchor = one(html, /<footer\b[^>]*>/g, 'footer');
    html = html.slice(0, anchor.index) + usage + '\n' + html.slice(anchor.index);
  }
  if (ts === oldTs && html === oldHtml) { console.log('AeroNIX support is already installed.'); process.exit(0); }
  const backup = mkdtempSync(join(tmpdir(), 'aeronix-support-backup-'));
  copyFileSync(tsPath, join(backup, 'app.component.ts'));
  copyFileSync(htmlPath, join(backup, 'app.component.html'));
  try {
    writeFileSync(tsPath, ts, 'utf8');
    writeFileSync(htmlPath, html, 'utf8');
  } catch (error) {
    copyFileSync(join(backup, 'app.component.ts'), tsPath);
    copyFileSync(join(backup, 'app.component.html'), htmlPath);
    throw error;
  }
  console.log('AeroNIX support installed above the footer.');
  console.log('Backup: ' + backup);
  console.log('Set MONO_JAR_URL in src/app/aeronix-support/aeronix-support.config.ts, then run npm run build.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
