import {existsSync,readFileSync,writeFileSync,copyFileSync,mkdtempSync,mkdirSync} from 'node:fs';
import {resolve,join,relative,dirname} from 'node:path';
import {tmpdir} from 'node:os';
const arg=process.argv[2]??'--all',limit=arg==='--all'?3:Number(arg),root=process.cwd(),changes=new Map();
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
function read(f){const p=resolve(root,f);check(existsSync(p),'Missing '+f+'. Extract the complete archive; install earlier updates.');return changes.get(p)??readFileSync(p,'utf8').replace(/\r\n/g,'\n');}
function set(f,s){changes.set(resolve(root,f),s);}
function replace(s,a,b){check(s.indexOf(a)>=0&&s.indexOf(a)===s.lastIndexOf(a),'Unexpected structure: '+a.slice(0,90));return s.replace(a,b);}
function edit(f,marker,fn){const s=read(f);if(s.includes(marker))return;const n=fn(s);check(n!==s&&n.includes(marker),'Could not integrate '+f);set(f,n);}
try{
 check(['1','2','3','--all'].includes(arg),'Use 1, 2, 3 or --all. Stages include previous stages.');
 for(const f of ['angular.json','server/aervyx-study.mjs','server/aervyx-notes.mjs','src/app/aervyx-final/study.component.ts','src/assets/aervyx-study-terms.json','src/assets/aervyx-offline/index.html','src/assets/aervyx-release.json'])read(f);
 edit('server/aeronix-server.mjs','import {initStudySchema,createStudyApi}',s=>{
  s="import {initStudySchema,createStudyApi} from './aervyx-study.mjs';\n"+s;
  s=replace(s,' initNotesSchema(db);',' initNotesSchema(db);\n initStudySchema(db);');
  s=replace(s,' const handleNotes=createNotesApi({db,catalog:learningCatalog,reply,json,check,rate,requireUser});',' const handleNotes=createNotesApi({db,catalog:learningCatalog,reply,json,check,rate,requireUser});\n const handleStudy=createStudyApi({db,staticRoot,reply,json,check,rate,requireUser,requireAdmin});');
  return replace(s,'  if(await handleNotes(req,res,path))return;','  if(await handleStudy(req,res,path))return;\n  if(await handleNotes(req,res,path))return;');
 });
 const routes=[['glossary','Словник і картки','Пошук і повторення термінів',1],['planner','Навчальний планер','Календар, завдання та щоденник',2],['feedback','Відгуки про сайт','Відгуки з модерацією',2],['release','Офлайн та оновлення','Матеріали без інтернету та версія',3]];
 const pagesFile='src/data/academy/aervyx-search-pages.json',pages=JSON.parse(read(pagesFile));check(Array.isArray(pages),'Invalid search index');
 for(const [path,title,description,phase] of routes){
  if(phase>limit)continue;
  edit('src/app/app.routes.ts',"path: '"+path+"'",s=>replace(s,"    path: '**',","    path: '"+path+"',\n    title: 'AERVYX | "+title+"',\n    data: {page:'"+path+"'},\n    loadComponent: () => import('./aervyx-final/study.component').then(m=>m.AervyxStudyComponent),\n  },\n  {\n    path: '**',"));
  edit('src/app/aeronix-hub/aeronix-hub.data.ts',"path:'/"+path+"'",s=>replace(s," {title:'Мій профіль',items:["," {title:'Мій профіль',items:[\n  {path:'/"+path+"',title:'"+title+"',description:'"+description+"'},"));
  if(!pages.some(p=>p.path==='/'+path))pages.push({path:'/'+path,title});
  edit('src/app/aervyx-dashboard/dashboard.component.html','routerLink="/'+path+'"',s=>replace(s,'<nav class="quick"','<p><a routerLink="/'+path+'">{{\''+title+'\'|aervyxT}} →</a></p>\n  <nav class="quick"'));
 }
 if(limit>=2){
  edit('src/app/aervyx-dashboard/dashboard.component.ts','import {AervyxStudyRemindersComponent}',s=>{
   s="import {AervyxStudyRemindersComponent} from '../aervyx-final/study-reminders.component';\n"+s;
   return replace(s,'imports:[RouterLink,AervyxTranslatePipe]','imports:[RouterLink,AervyxTranslatePipe,AervyxStudyRemindersComponent]');
  });
  edit('src/app/aervyx-dashboard/dashboard.component.html','<app-aervyx-study-reminders',s=>replace(s,'<nav class="quick"','<app-aervyx-study-reminders></app-aervyx-study-reminders>\n  <nav class="quick"'));
 }
 set(pagesFile,JSON.stringify(pages,null,2)+'\n');
 const locale='src/app/aervyx-localization/translations.tsv',rows=read(locale).split('\n').filter(x=>x.trim()).map(l=>l.split('\t'));
 const dict=Object.create(null),extra=read('src/app/aervyx-final/final-translations.tsv').split('\n').filter(x=>x.trim()).map(l=>l.split('\t'));
 for(const r of rows){check(r.length===6&&r.every(x=>x.trim())&&!Object.hasOwn(dict,r[0]),'Invalid locale row '+r[0]);dict[r[0]]=r.slice(1);}
 for(const r of extra){check(r.length===6&&r.every(x=>x.trim()),'Invalid new locale row '+r[0]);if(!Object.hasOwn(dict,r[0])){dict[r[0]]=r.slice(1);rows.push(r);}}
 set(locale,rows.map(r=>r.join('\t')).join('\n')+'\n');
 const gen='src/app/aervyx-localization/translations.generated.ts';read(gen);set(gen,'// Generated from translations.tsv; edit TSV and regenerate.\nexport const TRANSLATIONS: Readonly<Record<string, readonly string[]>> = '+JSON.stringify(dict,null,1)+';\n');
 const real=[...changes].filter(([p,n])=>readFileSync(p,'utf8').replace(/\r\n/g,'\n')!==n);
 if(!real.length){console.log('Stages 1–'+limit+' already installed.');process.exit(0);}
 const backup=mkdtempSync(join(tmpdir(),'aervyx-final-backup-'));
 for(const [p] of real){const to=join(backup,relative(root,p));mkdirSync(dirname(to),{recursive:true});copyFileSync(p,to);}
 try{for(const [p,s] of real)writeFileSync(p,s,'utf8');}catch(e){for(const [p] of real)copyFileSync(join(backup,relative(root,p)),p);throw e;}
 console.log('Installed stages 1–'+limit+', '+real.length+' changed files, '+rows.length+' UI messages.');
 console.log('Backup: '+backup+'\nNext: node tools/verify-aervyx-final.mjs '+limit+'; npm run build');
}catch(e){console.error(e.message);console.error('No changes written if validation failed. Send the exact error.');process.exitCode=1;}
