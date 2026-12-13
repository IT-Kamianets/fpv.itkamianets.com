import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';
const root=process.cwd();
const read=p=>readFileSync(resolve(root,p),'utf8');
const base='src/data/academy/verified-photos';
const manifest=JSON.parse(read(base+'/manifest.json'));
const errors=[];
const registryCode=read('src/app/academy-photos.ts');
const registry=JSON.parse(registryCode.split('export const ACADEMY_PHOTOS: Readonly<Record<string, AcademyPhoto>> = ',2)[1].split(';\n\nexport function photoUrl',1)[0]);
if(JSON.stringify(registry)!==JSON.stringify(manifest))errors.push('Manifest and TS registry differ');
for(const [key,p] of Object.entries(manifest)){
 const file=resolve(root,base,p.file);
 if(!existsSync(file)){errors.push('Missing photo: '+key);continue;}
 const bytes=readFileSync(file);
 if(bytes[0]!==0xff||bytes[1]!==0xd8)errors.push('Not a JPEG: '+key);
 if(!p.source.startsWith('https://commons.wikimedia.org/') || !p.credit || !(p.license==='Public domain'||p.licenseUrl.startsWith('https://creativecommons.org/')))errors.push('Missing image attribution: '+key);
}
const atlasCode=read('src/app/aeronix-hub/aeronix-atlas.data.ts');
const atlas=JSON.parse(atlasCode.split('export const ATLAS: AtlasEntry[] = ',2)[1].split(';\n\nexport const RELATED:',1)[0]);
for(const e of atlas){
 if(e.photo!=='data/academy/verified-photos/'+manifest[e.photoKey]?.file)errors.push('Bad catalog photo '+e.id);
 for(const t of e.types)if(t.photoKey&&!manifest[t.photoKey])errors.push('Bad subtype photo '+e.id+' / '+t.name);
 if(e.quiz.correct<0||e.quiz.correct>=e.quiz.options.length)errors.push('Bad quiz '+e.id);
}
const routes=read('src/app/app.routes.ts');
if(!/path:\s*'catalog',\s*title:[^\n]+page:\s*'atlas'/.test(routes))errors.push('Catalog route is not linked to the catalog');
if(!routes.includes("path: 'assistant'"))errors.push('Assistant route missing');
const oldRefs=[];
function walk(dir){
 if(!existsSync(dir))return;
 for(const f of readdirSync(dir)){
  const p=join(dir,f);if(statSync(p).isDirectory()){walk(p);continue;}
  if(!/\.(ts|html|json)$/.test(f))continue;
  if(/data\/academy\/(?:catalog\/)?photos\//.test(readFileSync(p,'utf8')))oldRefs.push(p);
 }
}
walk(resolve(root,'src/app'));walk(resolve(root,'src/data/academy'));
if(oldRefs.length)console.warn('Review remaining old-photo references:\n'+oldRefs.join('\n'));
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
else console.log('OK: '+Object.keys(manifest).length+' audited photos, '+atlas.length+' categories, '+atlas.reduce((n,e)=>n+e.types.length,0)+' subtype records, '+atlas.reduce((n,e)=>n+e.labels.length,0)+' glossary labels. Next: npm run build.');
