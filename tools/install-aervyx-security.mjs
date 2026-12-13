import {existsSync,readFileSync,writeFileSync,copyFileSync,mkdtempSync,mkdirSync} from 'node:fs';
import {resolve,join,relative,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
const root=process.cwd(),changes=[];
const assert=(v,m)=>{if(!v)throw Error(m);};
function replace(s,a,b){assert(s.indexOf(a)>=0&&s.indexOf(a)===s.lastIndexOf(a),'Unexpected structure: '+a.slice(0,110));return s.replace(a,b);}
function edit(file,marker,fn){
 const p=resolve(root,file);assert(existsSync(p),'Missing '+file+'. Install previous updates.');
 const old=readFileSync(p,'utf8');if(old.includes(marker)){console.log('Already integrated: '+file);return;}
 const next=fn(old.replace(/\r\n/g,"\n"));assert(next.includes(marker)&&old!==next,'Could not integrate '+file);changes.push({p,next});
}
try{
 assert(existsSync(join(root,'angular.json'))&&existsSync(join(root,'server/aervyx-security.mjs')),'Extract the full archive into the project root.');
 const tracked=spawnSync('git',['ls-files','--','server/private'],{cwd:root,encoding:'utf8'});
 assert(tracked.status!==0||!tracked.stdout.trim(),'STOP: server/private contains tracked files. Do not push. Protect that directory first.');
 edit('server/aeronix-server.mjs',"import {initSecuritySchema,recordSession,createSecurityApi}",s=>{
  s="import {initSecuritySchema,recordSession,createSecurityApi} from './aervyx-security.mjs';\nimport {createBackupManager} from './aervyx-backups.mjs';\n"+s;
  s=replace(s,' initLibrarySchema(db);',' initLibrarySchema(db);\n initSecuritySchema(db);');
  s=replace(s,'export function createApp({db,staticRoot,port=PORT,secure=false}){','export function createApp({db,staticRoot,port=PORT,secure=false,backupManager=null}){');
  s=replace(s,"  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(token),u.id,Date.now()+SESSION_SEC*1000);",
   "  db.exec('BEGIN');\n  try{const tokenHash=hash(token);db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(tokenHash,u.id,Date.now()+SESSION_SEC*1000);recordSession(db,tokenHash);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}");
  s=replace(s,' const handleAdmin=createAdminApi({db,reply,json,check,rate,requireUser,requireAdmin});',
   ' const handleSecurity=createSecurityApi({db,reply,json,check,rate,requireUser,requireAdmin,cookieValue,hash,matches,passwordHash,validPassword,validEmail,secure,backupManager});\n const handleAdmin=createAdminApi({db,reply,json,check,rate,requireUser,requireAdmin});');
  s=replace(s,'  if(handleLearning(req,res,path))return;','  if(await handleSecurity(req,res,path))return;\n  if(handleLearning(req,res,path))return;');
  s=replace(s,"    return newSession(req,res,u);","    const fresh=db.prepare('SELECT * FROM accounts WHERE id=?').get(u.id);\n    check(fresh&&fresh.password_hash===u.password_hash,401,'Неправильний email або пароль.');\n    return newSession(req,res,fresh);");
  s=replace(s,"   if(status===500)console.error('Server error:',e?.message);","   if(status===500){backupManager?.record('request_error');console.error('AERVYX: internal request error');}");
  const brand=s.includes("console.log(`AERVYX:")?"AERVYX":"AeroNIX";
  return replace(s," const server=createApp({db,staticRoot:resolve(here,'../dist/app/browser'),port:PORT});\n server.listen(PORT,'127.0.0.1',()=>console.log(`"+brand+": http://127.0.0.1:${PORT} (тільки локально)`));",
   " const backupManager=createBackupManager({db,dir:resolve(dir,'backups')});\n const server=createApp({db,staticRoot:resolve(here,'../dist/app/browser'),port:PORT,backupManager});\n server.on('close',()=>backupManager.stop());\n server.listen(PORT,'127.0.0.1',()=>{backupManager.start();console.log(`AERVYX: http://127.0.0.1:${PORT} (тільки локально)`);});");
 });
 edit('src/app/app.routes.ts',"path: 'security'",s=>replace(s,"    path: '**',","    path: 'security',\n    title: 'Безпека акаунта | AERVYX',\n    loadComponent: () => import('./aervyx-security/security.component').then(m=>m.AervyxSecurityComponent),\n  },\n  {\n    path: '**',"));
 edit('src/app/aeronix-account/aeronix-account.component.html','routerLink="/security"',s=>{
  s=replace(s,'  <a routerLink="/community" [class.active]="section===\'community\'">Спільнота</a>','  <a routerLink="/community" [class.active]="section===\'community\'">Спільнота</a>\n  <a routerLink="/security">Безпека</a>');
  s=replace(s,'    <p class="muted">Профіль зберігається','    <p><a routerLink="/security">Забув пароль? Відновити доступ →</a></p>\n    <p class="muted">Профіль зберігається');
  return s;
 });
 edit('src/data/academy/aervyx-search-pages.json','"/security"',s=>{
  const pages=JSON.parse(s);assert(Array.isArray(pages),'Invalid search index.');
  pages.push({path:'/security',title:'Безпека акаунта'});return JSON.stringify(pages,null,2)+'\n';
 });
 // Account Stage 1 already excludes its private directory, reinforce without replacing other rules.
 const ignore=resolve(root,'server/.gitignore');assert(existsSync(ignore),'Missing server/.gitignore. Install Account Stage 1.');
 if(!readFileSync(ignore,'utf8').split(/\r?\n/).some(l=>l.trim()==='private/'||l.trim()==='/private/')){
  edit('server/.gitignore','/private/',s=>s+'\n/private/\n');
 }
 if(!changes.length){console.log('Already installed.');process.exit(0);}
 const saved=mkdtempSync(join(tmpdir(),'aervyx-security-backup-'));
 for(const {p} of changes){const target=join(saved,relative(root,p));mkdirSync(dirname(target),{recursive:true});copyFileSync(p,target);}
 try{for(const {p,next} of changes)writeFileSync(p,next,'utf8');}
 catch(e){for(const {p} of changes)copyFileSync(join(saved,relative(root,p)),p);throw e;}
 console.log('Integrated '+changes.length+' files. Backup: '+saved);
 console.log('Run node tools/verify-aervyx-security.mjs, then npm run build.');
}catch(e){console.error(e.message);console.error('If project structure differs, send the error.');process.exitCode=1;}
