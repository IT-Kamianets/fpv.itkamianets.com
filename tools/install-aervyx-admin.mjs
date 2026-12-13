import {existsSync,readFileSync,writeFileSync,copyFileSync,mkdtempSync,mkdirSync} from 'node:fs';
import {join,resolve,relative,dirname} from 'node:path';
import {tmpdir} from 'node:os';
const root=process.cwd(),changes=[];
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
function replace(s,a,b){assert(s.indexOf(a)>=0&&s.indexOf(a)===s.lastIndexOf(a),'Unexpected project structure: '+a.slice(0,100));return s.replace(a,b);}
function edit(file,marker,fn){
 const p=resolve(root,file);assert(existsSync(p),'Missing '+file+'. Install previous account/profile/learning update first.');
 const old=readFileSync(p,'utf8');if(old.includes(marker)){console.log('Already integrated: '+file);return;}
 const next=fn(old);assert(next.includes(marker)&&next!==old,'Could not integrate '+file);changes.push({p,next});
}
try{
 assert(existsSync(join(root,'angular.json'))&&existsSync(join(root,'server/aervyx-admin.mjs')),'Extract the archive and run from the project root.');
 edit('server/aeronix-server.mjs','import {initAdminSchema,accountBlocked,createAdminApi,insertPendingArticle,finishArticleReview}',s=>{
  s="import {initAdminSchema,accountBlocked,createAdminApi,insertPendingArticle,finishArticleReview} from './aervyx-admin.mjs';\n"+s;
  s=replace(s,' initLearningSchema(db);',' initLearningSchema(db);\n initAdminSchema(db);');
  s=replace(s,'WHERE s.token_hash=? AND s.expires>?','WHERE s.token_hash=? AND s.expires>? AND NOT EXISTS (SELECT 1 FROM account_blocks b WHERE b.account_id=a.id)');
  s=replace(s,' const newSession=(req,res,u)=>{',' const newSession=(req,res,u)=>{\n  check(!accountBlocked(db,u.id),403,\'Доступ до акаунта обмежено. Звернися до адміністратора.\');');
  s=replace(s,' const handleProfile=createProfileApi({db,staticRoot,reply,json,check,rate,requireUser});',' const handleAdmin=createAdminApi({db,reply,json,check,rate,requireUser,requireAdmin});\n const handleProfile=createProfileApi({db,staticRoot,reply,json,check,rate,requireUser});');
  s=replace(s,'  if(await handleProfile(req,res,path))return;','  if(await handleAdmin(req,res,path))return;\n  if(await handleProfile(req,res,path))return;');
  s=replace(s,`   db.prepare("INSERT INTO articles(id,account_id,title,body,source,status,created) VALUES(?,?,?,?,?,'pending',?)").run(randomUUID(),u.id,title,body,source,Date.now());`,`   db.exec('BEGIN');
   try{insertPendingArticle(db,u,title,body,source);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}`);
  s=replace(s,"   requireAdmin(req);const b=await json(req);","   const reviewer=requireAdmin(req);const b=await json(req);");
  s=replace(s,`   const updated=db.prepare("UPDATE articles SET status=?,review=?,published=? WHERE id=? AND status='pending'").run(b.status,b.review.trim(),b.status==='approved'?Date.now():null,b.id);
   check(updated.changes===1,404,'Матеріал вже розглянуто або не знайдено.');return reply(res,200,{ok:true});`,`   finishArticleReview(db,reviewer,b,check);return reply(res,200,{ok:true});`);
  s=replace(s,`  const x=db.prepare("UPDATE accounts SET role='admin' WHERE email=?").run(email);`,`  const candidate=db.prepare('SELECT id FROM accounts WHERE email=?').get(email);
  check(candidate&&!accountBlocked(db,candidate.id),400,'Акаунт не знайдено або доступ обмежено.');
  const x=db.prepare("UPDATE accounts SET role='admin' WHERE email=?").run(email);`);
  return s;
 });
 edit('src/app/aeronix-account/aeronix-account.component.ts','import {AervyxAdminConsoleComponent}',s=>{
  s="import {AervyxAdminConsoleComponent} from '../aervyx-admin/admin-console.component';\nimport {AervyxInboxComponent} from '../aervyx-admin/inbox.component';\nimport {AervyxDraftEditorComponent} from '../aervyx-admin/draft-editor.component';\n"+s;
  s=replace(s,'imports:[RouterLink,AervyxProfilePanelComponent,AervyxLearningStatsComponent]','imports:[RouterLink,AervyxProfilePanelComponent,AervyxLearningStatsComponent,AervyxAdminConsoleComponent,AervyxInboxComponent,AervyxDraftEditorComponent]');
  return replace(s,' private async loadCommunity(){',' async onDraftSubmitted(){\n  try{this.myArticles.set((await this.api<{articles:Article[]}>(\'/my-articles\')).articles);}catch(e){this.error.set(this.describe(e));}\n }\n private async loadCommunity(){');
 });
 edit('src/app/aeronix-account/aeronix-account.component.html','<app-aervyx-admin-console',s=>{
  s=replace(s,"   @if(section==='account' && dashboard();as d){","   <app-aervyx-inbox></app-aervyx-inbox>\n   @if(section==='account' && dashboard();as d){");
  const begin='    <article class="panel"><h2>Запропонуй матеріал</h2>';
  const end='    <article class="panel"><h2>Мої пропозиції</h2>';
  const a=s.indexOf(begin),b=s.indexOf(end);
  assert(a>=0&&b>a&&a===s.lastIndexOf(begin)&&b===s.lastIndexOf(end),'Could not find previous editor; no existing source files changed.');
  s=s.slice(0,a)+'    <app-aervyx-draft-editor (submitted)="onDraftSubmitted()"></app-aervyx-draft-editor>\n'+s.slice(b);
  return replace(s,"    @if(user()?.role==='admin'){\n     <article class=\"panel\"><h2>Черга на модерацію","    @if(user()?.role==='admin'){\n     <app-aervyx-admin-console></app-aervyx-admin-console>\n     <article class=\"panel\"><h2>Черга на модерацію");
 });
 if(!changes.length){console.log('Already installed.');process.exit(0);}
 const backup=mkdtempSync(join(tmpdir(),'aervyx-admin-backup-'));
 for(const {p} of changes){const dest=join(backup,relative(root,p));mkdirSync(dirname(dest),{recursive:true});copyFileSync(p,dest);}
 try{for(const {p,next} of changes)writeFileSync(p,next,'utf8');}
 catch(e){for(const {p} of changes)copyFileSync(join(backup,relative(root,p)),p);throw e;}
 console.log('Integrated '+changes.length+' files. Backup: '+backup);
 console.log('Run node tools/verify-aervyx-admin.mjs, then npm run build.');
}catch(e){console.error(e.message);console.error('If project structure differs, send the error rather than replacing existing source files.');process.exitCode=1;}
