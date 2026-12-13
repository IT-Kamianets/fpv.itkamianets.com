import {existsSync,readFileSync,writeFileSync,copyFileSync,mkdtempSync,mkdirSync} from 'node:fs';
import {resolve,join,relative,dirname} from 'node:path';
import {tmpdir} from 'node:os';
const root=process.cwd(),changes=new Map();
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
const read=f=>{const p=resolve(root,f);assert(existsSync(p),'Missing '+f+'. Install previous updates.');return changes.get(p)??readFileSync(p,'utf8').replace(/\r\n/g,'\n');};
const set=(f,s)=>changes.set(resolve(root,f),s);
function edit(f,marker,fn){const s=read(f);if(s.includes(marker))return;const n=fn(s);assert(n!==s&&n.includes(marker),'Unexpected structure: '+f);set(f,n);}
function replace(s,a,b){assert(s.indexOf(a)>=0&&s.indexOf(a)===s.lastIndexOf(a),'Unexpected structure: '+a.slice(0,90));return s.replace(a,b);}
try{
 assert(existsSync(resolve(root,'angular.json'))&&existsSync(resolve(root,'src/app/aervyx-dashboard/dashboard.component.ts')),'Extract archive into project root.');
 // No changes to backend, authentication or lesson files.
 edit('src/app/app.routes.ts',"path: 'dashboard'",s=>replace(s,"    path: '**',","    path: 'dashboard',\n    title: 'AERVYX | Dashboard',\n    loadComponent: () => import('./aervyx-dashboard/dashboard.component').then(m=>m.AervyxDashboardComponent),\n  },\n  {\n    path: '**',"));
 edit('src/app/aervyx-localization/language-picker.component.ts','routerLink="/dashboard"',s=>replace(s,'<a routerLink="/settings">','<a routerLink="/dashboard">{{\'Моя панель\'|aervyxT}}</a><a routerLink="/settings">'));
 edit('src/app/aeronix-account/aeronix-account.component.html','routerLink="/dashboard"',s=>{
  const link='<a routerLink="/dashboard">{{\'Моя панель\'|aervyxT}}</a>';
  return replace(s,'  <a routerLink="/account"','  '+link+'\n  <a routerLink="/account"');
 });
 const hub='src/app/aeronix-hub/aeronix-hub.data.ts';
 if(existsSync(resolve(root,hub))){
  const s=read(hub);
  if(!s.includes("path:'/dashboard'")&&s.includes(" {title:'Мій профіль',items:["))set(hub,replace(s," {title:'Мій профіль',items:["," {title:'Мій профіль',items:[\n  {path:'/dashboard',title:'Моя панель',description:'Твій прогрес, XP та особиста бібліотека'},"));
  else if(!s.includes("path:'/dashboard'"))console.log('Menu data differs: dashboard remains accessible from header and account.');
 }
 const search='src/data/academy/aervyx-search-pages.json',pages=JSON.parse(read(search));
 assert(Array.isArray(pages),'Invalid search index');
 if(!pages.some(x=>x.path==='/dashboard')){pages.push({path:'/dashboard',title:'Моя панель'});set(search,JSON.stringify(pages,null,2)+'\n');}
 // Merge rather than overwrite the existing six-language dictionary.
 const locales='src/app/aervyx-localization/translations.tsv';
 const rows=read(locales).split('\n').filter(x=>x.trim()).map(x=>x.split('\t'));
 const extra=read('src/app/aervyx-dashboard/dashboard-translations.tsv').split('\n').filter(x=>x.trim()).map(x=>x.split('\t'));
 const dictionary=Object.create(null);
 for(const row of rows){
  assert(row.length===6&&row.every(x=>x.trim())&&!Object.hasOwn(dictionary,row[0]),'Bad existing dictionary: '+row[0]);
  dictionary[row[0]]=row.slice(1);
 }
 const merged=[...rows];
 for(const row of extra){
  assert(row.length===6&&row.every(x=>x.trim()),'Bad dashboard dictionary: '+row[0]);
  if(!Object.hasOwn(dictionary,row[0])){dictionary[row[0]]=row.slice(1);merged.push(row);}
 }
 set(locales,merged.map(r=>r.join('\t')).join('\n')+'\n');
 const generated='src/app/aervyx-localization/translations.generated.ts';
 read(generated);set(generated,'// Generated from translations.tsv; edit TSV and regenerate.\nexport const TRANSLATIONS: Readonly<Record<string, readonly string[]>> = '+JSON.stringify(dictionary,null,1)+';\n');
 const real=[...changes].filter(([p,next])=>readFileSync(p,'utf8').replace(/\r\n/g,'\n')!==next);
 if(!real.length){console.log('Already installed.');process.exit(0);}
 const backup=mkdtempSync(join(tmpdir(),'aervyx-dashboard-backup-'));
 for(const [p] of real){const target=join(backup,relative(root,p));mkdirSync(dirname(target),{recursive:true});copyFileSync(p,target);}
 try{for(const [p,s] of real)writeFileSync(p,s,'utf8');}catch(e){for(const [p] of real)copyFileSync(join(backup,relative(root,p)),p);throw e;}
 console.log('Integrated '+real.length+' files, '+merged.length+' translations. Backup: '+backup);
 console.log('Run node tools/verify-aervyx-dashboard.mjs, then npm run build.');
}catch(e){console.error(e.message);console.error('If your project differs, send the error.');process.exitCode=1;}
