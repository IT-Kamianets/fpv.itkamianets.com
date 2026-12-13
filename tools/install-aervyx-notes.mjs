import {existsSync,readFileSync,writeFileSync,copyFileSync,mkdtempSync,mkdirSync} from 'node:fs';
import {resolve,join,relative,dirname} from 'node:path';
import {tmpdir} from 'node:os';
const root=process.cwd(),changes=new Map();
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
function read(f){const p=resolve(root,f);check(existsSync(p),'Missing '+f+'. Install previous updates.');return changes.get(p)??readFileSync(p,'utf8').replace(/\r\n/g,'\n');}
function set(f,s){changes.set(resolve(root,f),s);}
function replace(s,a,b){check(s.indexOf(a)>=0&&s.indexOf(a)===s.lastIndexOf(a),'Unexpected structure: '+a.slice(0,90));return s.replace(a,b);}
function edit(f,marker,fn){const s=read(f);if(s.includes(marker))return;const n=fn(s);check(n!==s&&n.includes(marker),'Could not integrate '+f);set(f,n);}
try{
 check(existsSync(resolve(root,'angular.json'))&&existsSync(resolve(root,'server/aervyx-notes.mjs')),'Extract the complete archive in project root.');
 edit('server/aeronix-server.mjs','import {initNotesSchema,createNotesApi}',s=>{
  s="import {initNotesSchema,createNotesApi} from './aervyx-notes.mjs';\n"+s;
  s=replace(s,' initSecuritySchema(db);',' initSecuritySchema(db);\n initNotesSchema(db);');
  s=replace(s,' const handleLibrary=createLibraryApi({db,staticRoot,reply,json,check,rate,requireUser});',' const handleLibrary=createLibraryApi({db,staticRoot,reply,json,check,rate,requireUser});\n const handleNotes=createNotesApi({db,catalog:learningCatalog,reply,json,check,rate,requireUser});');
  return replace(s,'  if(await handleLibrary(req,res,path))return;','  if(await handleNotes(req,res,path))return;\n  if(await handleLibrary(req,res,path))return;');
 });
 edit('src/app/app.routes.ts',"path: 'notes'",s=>replace(s,"    path: '**',","    path: 'notes',\n    title: 'AERVYX | Notes',\n    canDeactivate: [(component: {canLeave():boolean})=>component.canLeave()],\n    loadComponent: () => import('./aervyx-notes/notes.component').then(m=>m.AervyxNotesComponent),\n  },\n  {\n    path: '**',"));
 edit('src/app/aervyx-dashboard/dashboard.component.html','routerLink="/notes"',s=>replace(s,'<nav class="quick"','<article class="panel notes-link"><div class="heading"><h2>{{\'Мої конспекти\'|aervyxT}}</h2><a routerLink="/notes">{{\'Нотатки\'|aervyxT}} →</a></div><p class="muted">{{\'Особисті записи та конспекти\'|aervyxT}}</p></article>\n  <nav class="quick"'));
 edit('src/app/aervyx-dashboard/dashboard.component.scss','.notes-link',s=>s+'\n.notes-link{margin:10px 0}\n');
 edit('src/app/aeronix-account/aeronix-account.component.html','routerLink="/notes"',s=>replace(s,'  <a routerLink="/dashboard"','  <a routerLink="/notes">{{\'Мої конспекти\'|aervyxT}}</a>\n  <a routerLink="/dashboard"'));
 edit('src/app/academy-content/academy-content.component.html','routerLink="/notes"',s=>replace(s,'<app-aervyx-lesson-progress [courseId]="c.id" [lessonId]="l.id"></app-aervyx-lesson-progress>','<app-aervyx-lesson-progress [courseId]="c.id" [lessonId]="l.id"></app-aervyx-lesson-progress>\n            <p><a class="aervyx-note-link" routerLink="/notes" [queryParams]="{course:c.id,lesson:l.id}">{{\'Створити конспект\'|aervyxT}} →</a></p>'));
 const academy='src/app/academy-content/academy-content.component.ts';
 let ts=read(academy);
 if(!/\bimports\s*:\s*\[[^\]]*\bRouterLink\b/.test(ts)){
  if(!/import[^;]*\bRouterLink\b[^;]*from\s*['"]@angular\/router['"]/.test(ts))ts="import {RouterLink} from '@angular/router';\n"+ts;
  check(/imports\s*:\s*\[/.test(ts),'Academy standalone imports missing');
  ts=ts.replace(/imports\s*:\s*\[/,m=>m+'RouterLink,');set(academy,ts);
 }
 const hub='src/app/aeronix-hub/aeronix-hub.data.ts';
 if(existsSync(resolve(root,hub))){
  const s=read(hub);
  if(!s.includes("path:'/notes'")&&s.includes(" {title:'Мій профіль',items:["))set(hub,replace(s," {title:'Мій профіль',items:["," {title:'Мій профіль',items:[\n  {path:'/notes',title:'Мої конспекти',description:'Особисті записи та конспекти'},"));
 }
 // Public search can find the notes PAGE, not any private titles or contents.
 const pagesFile='src/data/academy/aervyx-search-pages.json',pages=JSON.parse(read(pagesFile));
 check(Array.isArray(pages),'Invalid search index');
 if(!pages.some(p=>p.path==='/notes')){pages.push({path:'/notes',title:'Мої конспекти'});set(pagesFile,JSON.stringify(pages,null,2)+'\n');}
 const locale='src/app/aervyx-localization/translations.tsv',rows=read(locale).split('\n').filter(x=>x.trim()).map(l=>l.split('\t'));
 const dict=Object.create(null),extra=read('src/app/aervyx-notes/notes-translations.tsv').split('\n').filter(x=>x.trim()).map(l=>l.split('\t'));
 for(const r of rows){check(r.length===6&&r.every(x=>x.trim())&&!Object.hasOwn(dict,r[0]),'Invalid locale row '+r[0]);dict[r[0]]=r.slice(1);}
 for(const r of extra){check(r.length===6&&r.every(x=>x.trim()),'Invalid notes locale row '+r[0]);if(!Object.hasOwn(dict,r[0])){dict[r[0]]=r.slice(1);rows.push(r);}}
 set(locale,rows.map(r=>r.join('\t')).join('\n')+'\n');
 const gen='src/app/aervyx-localization/translations.generated.ts';read(gen);
 set(gen,'// Generated from translations.tsv; edit TSV and regenerate.\nexport const TRANSLATIONS: Readonly<Record<string, readonly string[]>> = '+JSON.stringify(dict,null,1)+';\n');
 const real=[...changes].filter(([p,n])=>readFileSync(p,'utf8').replace(/\r\n/g,'\n')!==n);
 if(!real.length){console.log('Already installed.');process.exit(0);}
 const backup=mkdtempSync(join(tmpdir(),'aervyx-notes-backup-'));
 for(const [p] of real){const to=join(backup,relative(root,p));mkdirSync(dirname(to),{recursive:true});copyFileSync(p,to);}
 try{for(const [p,s] of real)writeFileSync(p,s,'utf8');}catch(e){for(const [p] of real)copyFileSync(join(backup,relative(root,p)),p);throw e;}
 console.log('Integrated '+real.length+' files, '+rows.length+' UI messages. Backup: '+backup);
 console.log('Run node tools/verify-aervyx-notes.mjs, then npm run build.');
}catch(e){console.error(e.message);console.error('If structure differs, send the error.');process.exitCode=1;}
