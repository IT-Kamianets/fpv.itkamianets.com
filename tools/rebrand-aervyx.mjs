/**
 * Display-name migration. Run from the existing project root.
 * Default = dry run. --apply writes validated changes and keeps backups outside Git.
 * Technical identifiers, route paths, session/storage keys and database stay unchanged.
 */
import { existsSync, lstatSync, readdirSync, readFileSync, writeFileSync, mkdirSync, mkdtempSync, copyFileSync } from 'node:fs';
import { resolve, relative, dirname, extname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const brand = 'AERVYX';
const oldBrand = /(?<![\w/@.-])(?:A[ \t]+E[ \t]+R[ \t]+O[ \t]+N[ \t]+I[ \t]+X|AeroNIX|AeroNix|Aeronix|AERONIX)(?![\w/@-]|\.[\w])/g;
export function renameDisplay(text) { return text.replace(oldBrand, brand); }
const textExt = new Set(['.ts','.html','.json','.webmanifest','.svg','.scss','.css']);
const omit = /(?:^|[\\/])(?:node_modules|\.git|private|vendor|third-party|dist|build|\.angular)(?:[\\/]|$)/i;
const credit = /(?:sources|credits|license|licence|notice|copyright)(?:[.-]|$)/i;

function replaceIndex(text) {
  let result = renameDisplay(text);
  if (/<title\b[^>]*>[\s\S]*?<\/title\s*>/i.test(result))
    result = result.replace(/<title\b[^>]*>[\s\S]*?<\/title\s*>/i, '<title>AERVYX — FPV Academy</title>');
  else if (/<\/head\s*>/i.test(result))
    result = result.replace(/<\/head\s*>/i,'<title>AERVYX — FPV Academy</title>\n</head>');
  result = result.replace(/<meta\b[^>]*>/gi, tag => {
    const name = tag.match(/\b(?:name|property)\s*=\s*["'](og:title|twitter:title|og:site_name|application-name|apple-mobile-web-app-title)["']/i)?.[1]?.toLowerCase();
    if (!name) return tag;
    const value = name === 'og:title' || name === 'twitter:title' ? 'AERVYX — FPV Academy' : brand;
    return tag.replace(/\bcontent\s*=\s*(["'])[\s\S]*?\1/i, (_, q) => 'content=' + q + value + q);
  });
  return result;
}
function replaceManifest(text) {
  // Keep all JSON formatting and IDs; only display name fields in web manifests.
  return renameDisplay(text).replace(/("(?:name|short_name)"\s*:\s*)"[^"\r\n]*"/g, '$1"AERVYX"');
}
function replaceStrings(text) {
  return renameDisplay(text).replace(/(<string\b[^>]*\bname\s*=\s*["'](?:app_name|title_activity_main)["'][^>]*>)[\s\S]*?(<\/string\s*>)/gi, '$1AERVYX$2');
}
function replaceAndroidManifest(text) {
  return text.replace(/<application\b[^>]*>/i, tag =>
    tag.replace(/\bandroid:label\s*=\s*(["'])([^"']*)\1/i, (all,q,v) => v.startsWith('@') ? all : 'android:label='+q+brand+q));
}
function replaceCapacitor(text) {
  return text.replace(/(\bappName\b["']?\s*:\s*)(["'`])([^"'\r\n`]*?)\2/g, (all,start,q) => start+q+brand+q);
}
function walk(dir, onFile) {
  if (!existsSync(dir) || !lstatSync(dir).isDirectory() || lstatSync(dir).isSymbolicLink()) return;
  for (const item of readdirSync(dir,{withFileTypes:true})) {
    const path=join(dir,item.name);
    if (item.isSymbolicLink() || omit.test(path)) continue;
    if (item.isDirectory()) walk(path,onFile);
    else if (item.isFile()) onFile(path);
  }
}
function main() {
  const root=process.cwd(), apply=process.argv.includes('--apply');
  if (!existsSync(join(root,'angular.json')) || !existsSync(join(root,'src','app','app.component.ts')))
    throw new Error('Run in the fpv-pilot-ua project root (angular.json and src/app/app.component.ts must exist).');
  const changes=new Map();
  const copies=[];
  function consider(path, transform=renameDisplay) {
    if (!existsSync(path) || lstatSync(path).isSymbolicLink() || !lstatSync(path).isFile()) return;
    const old=readFileSync(path,'utf8');
    // Reject unknown encodings rather than corrupting them.
    if (old.includes('\uFFFD') || old.includes('\0')) { console.warn('Skipped non-UTF8 file: '+relative(root,path)); return; }
    const next=transform(old);
    if (old!==next) changes.set(path,{old,next});
  }
  walk(join(root,'src'), path=>{
    const name=relative(root,path);
    if (!textExt.has(extname(path).toLowerCase()) || credit.test(path.split(/[\\/]/).at(-1))) return;
    if (name.replaceAll('\\','/')==='src/index.html') consider(path,replaceIndex);
    else if (/\.(webmanifest)$/i.test(path)||/[/\\]manifest\.json$/i.test(path)) consider(path,replaceManifest);
    else consider(path);
  });
  // Only known server source and desktop launcher, never the server/private database.
  consider(join(root,'server','aeronix-server.mjs'));
  consider(join(root,'desktop','Launcher.cs'));
  // Prevent the old browser branding helper from restoring the old visible brand.
  consider(join(root,'tools','update-aeronix-brand.ps1'));
  for (const filename of ['capacitor.config.ts','capacitor.config.json','capacitor.config.js']) consider(join(root,filename),replaceCapacitor);
  walk(join(root,'android','app','src'), path=>{
    if (/(?:[/\\])res[/\\]values(?:-[^/\\]+)?[/\\]strings\.xml$/i.test(path)) consider(path,replaceStrings);
    if (/(?:[/\\])AndroidManifest\.xml$/i.test(path)) consider(path,replaceAndroidManifest);
  });
  for (const ext of ['ico','png']) {
    const from = ['AERONIX-PC','aeronix-pc'].map(n=>join(root,'assets',n+'.'+ext)).find(existsSync);
    const to=join(root,'assets','AERVYX-PC.'+ext);
    if (from && !existsSync(to) && lstatSync(from).isFile() && !lstatSync(from).isSymbolicLink()) copies.push({from,to});
  }
  console.log(apply?'APPLY AERVYX rebrand':'AERVYX preview (no changes).');
  for (const path of changes.keys()) console.log('EDIT '+relative(root,path));
  for (const {to} of copies) console.log('ADD  '+relative(root,to));
  console.log(changes.size+' text files, '+copies.length+' icon copies.');
  if (!apply) { console.log('If correct, run: node tools/rebrand-aervyx.mjs --apply'); return; }
  if (!changes.size && !copies.length) { console.log('Nothing to change.'); return; }
  const backup=mkdtempSync(join(tmpdir(),'aervyx-rebrand-'));
  for (const path of changes.keys()) {
    const target=join(backup,relative(root,path));
    mkdirSync(dirname(target),{recursive:true});
    copyFileSync(path,target);
  }
  console.log('Backup of changed files: '+backup);
  for (const [path,{next}] of changes) writeFileSync(path,next,'utf8');
  for (const {from,to} of copies) copyFileSync(from,to);
  console.log('Done. No account database, cookies, identifiers, routes or Git branches were changed.');
  console.log('Rebuild Angular with npm run build; rebuild APK/EXE separately.');
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode=1; }
}
