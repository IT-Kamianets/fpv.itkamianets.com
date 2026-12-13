import {initStudySchema,createStudyApi} from './aervyx-study.mjs';
import {initNotesSchema,createNotesApi} from './aervyx-notes.mjs';
import {initSecuritySchema,recordSession,createSecurityApi} from './aervyx-security.mjs';
import {createBackupManager} from './aervyx-backups.mjs';
import {initLibrarySchema,createLibraryApi} from './aervyx-library.mjs';
import {initAdminSchema,accountBlocked,createAdminApi,insertPendingArticle,finishArticleReview} from './aervyx-admin.mjs';
import {initLearningSchema,createLearningApi,recordLearningEvent,unlockLearningAwards} from './aervyx-learning.mjs';
import {initProfileSchema,createProfileApi,loadLessonCatalog} from './aervyx-profile.mjs';
import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes,randomUUID,scrypt,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
import {existsSync, mkdirSync, statSync, createReadStream, realpathSync} from 'node:fs';
import {resolve,extname,sep,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {MODULES,QUESTIONS,publicQuestions} from './education.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const PORT=Number(process.env.AERONIX_PORT || 8787);
const API='/api/aeronix';
const cookieName='aeronix_session';
const SESSION_SEC=7*24*3600;
const scryptAsync=promisify(scrypt);
const hash=v=>createHash('sha256').update(v).digest('hex');
const validName=v=>typeof v==='string'&&v.trim().length>=2&&v.trim().length<=40;
const validEmail=v=>typeof v==='string'&&v.length<=200&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const validPassword=v=>typeof v==='string'&&v.length>=12&&v.length<=128;
const clean=v=>typeof v==='string'?v.trim():'';
const noCache={'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'};
class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}
const fail=(status,msg)=>{throw new HttpError(status,msg);};
const check=(test,status,msg)=>{if(!test)fail(status,msg);};
async function passwordHash(password,salt=randomBytes(16).toString('hex')){
 const bytes=await scryptAsync(password,salt,64,{N:32768,r:8,p:3,maxmem:96*1024*1024});
 return salt+':'+bytes.toString('hex');
}
async function matches(password,encoded){
 const [salt,expected]=encoded.split(':');
 const derived=(await passwordHash(password,salt)).split(':')[1];
 return timingSafeEqual(Buffer.from(expected,'hex'),Buffer.from(derived,'hex'));
}
function openDb(file){
 const db=new DatabaseSync(file);
 db.exec(`
 PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, display_name TEXT NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('member','admin')), created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS progress(account_id TEXT REFERENCES accounts(id) ON DELETE CASCADE, module_id TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, bookmarked INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(account_id,module_id));
 CREATE TABLE IF NOT EXISTS answers(account_id TEXT REFERENCES accounts(id) ON DELETE CASCADE, question_id TEXT NOT NULL, PRIMARY KEY(account_id,question_id));
 CREATE TABLE IF NOT EXISTS articles(id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id), title TEXT NOT NULL, body TEXT NOT NULL, source TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','approved','rejected')), review TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, published INTEGER);
 `);
 initProfileSchema(db);
 initLearningSchema(db);
 initAdminSchema(db);
 initLibrarySchema(db);
 initSecuritySchema(db);
 initNotesSchema(db);
 initStudySchema(db);
 return db;
}
function userView(row){return {id:row.id,displayName:row.display_name,role:row.role};}
function cookieValue(req){
 for(const pair of (req.headers.cookie||'').split(';')){
  const [key,...rest]=pair.trim().split('=');if(key===cookieName){
   const v=rest.join('=');if(/^[a-f0-9]{64}$/.test(v))return v;
  }
 }
 return null;
}
function reply(res,status,body,headers={}){res.writeHead(status,{...noCache,...headers});res.end(JSON.stringify(body));}
async function json(req){
 check((req.headers['content-type']||'').split(';')[0].trim()==='application/json',415,'Очікується JSON.');
 const bufs=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>32768)fail(413,'Завеликий запит.');bufs.push(chunk);}
 try{const body=JSON.parse(Buffer.concat(bufs).toString('utf8'));check(body&&typeof body==='object'&&!Array.isArray(body),400,'Некоректний запит.');return body;}catch(e){if(e instanceof HttpError)throw e;fail(400,'Некоректний JSON.');}
}
const guessMime={
 '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2','.woff':'font/woff','.pdf':'application/pdf','.webmanifest':'application/manifest+json'
};
export function createApp({db,staticRoot,port=PORT,secure=false,backupManager=null}){
 const limits=new Map();
 const rate=(key,max,ms)=>{
  const now=Date.now();let item=limits.get(key);if(!item||item.until<=now)item={count:0,until:now+ms};
  item.count++;limits.set(key,item);if(limits.size>10000)for(const [k,v] of limits)if(v.until<=now)limits.delete(k);
  check(item.count<=max,429,'Забагато спроб. Спробуй пізніше.');
 };
 const getUser=req=>{
  const token=cookieValue(req);
  if(!token)return null;
  return db.prepare('SELECT a.* FROM sessions s JOIN accounts a ON a.id=s.account_id WHERE s.token_hash=? AND s.expires>? AND NOT EXISTS (SELECT 1 FROM account_blocks b WHERE b.account_id=a.id)').get(hash(token),Date.now())||null;
 };
 const requireUser=req=>{const u=getUser(req);check(u,401,'Спочатку увійди.');return u;};
 const requireAdmin=req=>{const u=requireUser(req);check(u.role==='admin',403,'Лише адміністратор.');return u;};
 const invalidate=req=>{const t=cookieValue(req);if(t)db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hash(t));};
 const newSession=(req,res,u)=>{
  check(!accountBlocked(db,u.id),403,'Доступ до акаунта обмежено. Звернися до адміністратора.');
  invalidate(req);db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());
  const token=randomBytes(32).toString('hex');
  db.exec('BEGIN');
  try{const tokenHash=hash(token);db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(tokenHash,u.id,Date.now()+SESSION_SEC*1000);recordSession(db,tokenHash);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
  reply(res,200,{user:userView(u)},{'Set-Cookie':`${cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_SEC}${secure?'; Secure':''}`});
 };
 const dashboard=u=>{
  const rows=db.prepare('SELECT module_id AS id,done,bookmarked FROM progress WHERE account_id=?').all(u.id);
  const right=db.prepare('SELECT question_id AS id FROM answers WHERE account_id=?').all(u.id).map(x=>x.id);
  return {user:userView(u),modules:MODULES.map(m=>({...m,done:!!rows.find(r=>r.id===m.id)?.done,bookmarked:!!rows.find(r=>r.id===m.id)?.bookmarked})),passed:right,xp:right.length*25,questions:publicQuestions};
 };
 const publicArticles=()=>db.prepare("SELECT r.id,r.title,r.body,r.source,r.published,a.display_name AS author FROM articles r JOIN accounts a ON a.id=r.account_id WHERE r.status='approved' ORDER BY r.published DESC LIMIT 100").all();
 const learningCatalog=loadLessonCatalog(staticRoot);
 const handleLearning=createLearningApi({db,catalog:learningCatalog,reply,check,requireUser});
 const handleLibrary=createLibraryApi({db,staticRoot,reply,json,check,rate,requireUser});
 const handleNotes=createNotesApi({db,catalog:learningCatalog,reply,json,check,rate,requireUser});
 const handleStudy=createStudyApi({db,staticRoot,reply,json,check,rate,requireUser,requireAdmin});
 const handleSecurity=createSecurityApi({db,reply,json,check,rate,requireUser,requireAdmin,cookieValue,hash,matches,passwordHash,validPassword,validEmail,secure,backupManager});
 const handleAdmin=createAdminApi({db,reply,json,check,rate,requireUser,requireAdmin});
 const handleProfile=createProfileApi({db,staticRoot,reply,json,check,rate,requireUser});
 async function handleApi(req,res,path){
  const verb=req.method;
  if(verb==='POST'||verb==='PATCH'||verb==='DELETE'){
   const origin=req.headers.origin;
   // Loopback only. Reject browser requests from other origins, including file://.
   const allowed=new Set([`http://localhost:${port}`,`http://127.0.0.1:${port}`]);
   check(typeof origin==='string'&&allowed.has(origin),403,'Недозволене джерело запиту.');
  }
  if(await handleSecurity(req,res,path))return;
  if(handleLearning(req,res,path))return;
  if(await handleStudy(req,res,path))return;
  if(await handleNotes(req,res,path))return;
  if(await handleLibrary(req,res,path))return;
  if(await handleAdmin(req,res,path))return;
  if(await handleProfile(req,res,path))return;
  const ip=req.socket.remoteAddress||'local';
  if(verb==='GET'&&path==='/me'){const u=getUser(req);return reply(res,200,{user:u?userView(u):null});}
  if(verb==='POST'&&(path==='/register'||path==='/login')){
   rate('auth:'+ip,12,15*60*1000);
   const b=await json(req);
   check(validEmail(b.email)&&validPassword(b.password),400,'Перевір email і пароль (12–128 символів).');
   const email=b.email.trim().toLowerCase();
   rate('email:'+email,8,15*60*1000);
   if(path==='/login'){
    const u=db.prepare('SELECT * FROM accounts WHERE email=?').get(email);
    const dummy='65d903d35cf6398226347c8d0541a735:'+('00'.repeat(64));
    const ok=await matches(b.password,u?.password_hash||dummy);
    check(u&&ok,401,'Неправильний email або пароль.');
    const fresh=db.prepare('SELECT * FROM accounts WHERE id=?').get(u.id);
    check(fresh&&fresh.password_hash===u.password_hash,401,'Неправильний email або пароль.');
    return newSession(req,res,fresh);
   }
   check(validName(b.displayName),400,'Імʼя має містити від 2 до 40 символів.');
   const existing=db.prepare('SELECT id FROM accounts WHERE email=?').get(email);
   check(!existing,409,'Не вдалося зареєструвати акаунт із цим email. Спробуй увійти.');
   const encoded=await passwordHash(b.password);
   const id=randomUUID();try{db.prepare('INSERT INTO accounts VALUES(?,?,?,?,?,?)').run(id,email,b.displayName.trim(),encoded,'member',Date.now());}catch{fail(409,'Не вдалося створити акаунт.');}
   return newSession(req,res,db.prepare('SELECT * FROM accounts WHERE id=?').get(id));
  }
  if(verb==='POST'&&path==='/logout'){invalidate(req);return reply(res,200,{ok:true},{'Set-Cookie':`${cookieName}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure?'; Secure':''}`});}
  if(verb==='GET'&&path==='/dashboard')return reply(res,200,dashboard(requireUser(req)));
  if(verb==='POST'&&path==='/progress'){
   const u=requireUser(req);const b=await json(req);check(MODULES.some(m=>m.id===b.id)&&typeof b.done==='boolean'&&typeof b.bookmarked==='boolean',400,'Некоректний запис.');
   db.prepare('INSERT INTO progress(account_id,module_id,done,bookmarked) VALUES(?,?,?,?) ON CONFLICT(account_id,module_id) DO UPDATE SET done=excluded.done,bookmarked=excluded.bookmarked').run(u.id,b.id,b.done?1:0,b.bookmarked?1:0);
   return reply(res,200,dashboard(u));
  }
  if(verb==='POST'&&path==='/quiz'){
   const u=requireUser(req);rate('quiz:'+u.id,60,60_000);const b=await json(req);
   const q=QUESTIONS.find(q=>q.id===b.id);check(q&&Number.isInteger(b.choice)&&b.choice>=0&&b.choice<q.options.length,400,'Некоректна відповідь.');
   const correct=b.choice===q.correct;
   if(correct){
    db.exec('BEGIN');
    try{
     const result=db.prepare('INSERT OR IGNORE INTO answers VALUES(?,?)').run(u.id,q.id);
     if(result.changes===1){
      recordLearningEvent(db,u.id,'quiz',q.id);
      unlockLearningAwards(db,u.id,learningCatalog);
     }
     db.exec('COMMIT');
    }catch(e){db.exec('ROLLBACK');throw e;}
   }
   return reply(res,200,{correct,explanation:q.explain,dashboard:dashboard(u)});
  }
  if(verb==='GET'&&path==='/articles')return reply(res,200,{articles:publicArticles()});
  if(verb==='GET'&&path==='/my-articles'){
   const u=requireUser(req);
   return reply(res,200,{articles:db.prepare('SELECT id,title,status,review,created FROM articles WHERE account_id=? ORDER BY created DESC LIMIT 50').all(u.id)});
  }
  if(verb==='POST'&&path==='/articles'){
   const u=requireUser(req);rate('submit:'+u.id,10,3600_000);const b=await json(req);
   const title=clean(b.title),body=clean(b.body),source=clean(b.source);
   check(title.length>=5&&title.length<=100&&body.length>=40&&body.length<=6000&&source.length<=300,400,'Назва 5–100 символів, текст 40–6000, джерело до 300.');
   // Submissions stay private until an administrator explicitly reviews and approves.
   db.exec('BEGIN');
   try{insertPendingArticle(db,u,title,body,source);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
   return reply(res,201,{ok:true});
  }
  if(verb==='GET'&&path==='/admin/articles'){
   requireAdmin(req);
   return reply(res,200,{articles:db.prepare("SELECT r.id,r.title,r.body,r.source,r.status,r.review,r.created,a.display_name AS author FROM articles r JOIN accounts a ON a.id=r.account_id WHERE r.status='pending' ORDER BY r.created LIMIT 100").all()});
  }
  if(verb==='POST'&&path==='/admin/review'){
   const reviewer=requireAdmin(req);const b=await json(req);
   check(typeof b.id==='string'&&['approved','rejected'].includes(b.status)&&typeof b.review==='string'&&b.review.length<=500,400,'Некоректне рішення.');
   finishArticleReview(db,reviewer,b,check);return reply(res,200,{ok:true});
  }
  fail(404,'Невідомий запит.');
 }
 function staticPage(req,res,url){
  check(req.method==='GET'||req.method==='HEAD',405,'Метод недоступний.');
  const base=existsSync(staticRoot)?realpathSync(staticRoot):null;
  check(base,503,'Спочатку виконай npm run build.');
  const raw=decodeURIComponent(url.pathname);
  check(!raw.includes('\\')&&!raw.includes('\0'),400,'Некоректний шлях.');
  let target=resolve(base,'.'+raw);
  check(target===base||target.startsWith(base+sep),403,'Недозволений шлях.');
  if(existsSync(target)&&statSync(target).isDirectory())target=resolve(target,'index.html');
  if(!existsSync(target)&&!extname(raw))target=resolve(base,existsSync(resolve(base,'index.csr.html'))?'index.csr.html':'index.html');
  check(existsSync(target)&&statSync(target).isFile(),404,'Не знайдено.');
  target=realpathSync(target);check(target.startsWith(base+sep),403,'Недозволений шлях.');
  res.writeHead(200,{'Content-Type':guessMime[extname(target)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':extname(target)==='.html'?'no-cache':'public, max-age=600','Referrer-Policy':'same-origin','X-Frame-Options':'DENY'});
  if(req.method==='HEAD')res.end();else createReadStream(target).pipe(res);
 }
 return http.createServer(async(req,res)=>{
  try{
   check(new Set([`localhost:${port}`,`127.0.0.1:${port}`]).has(req.headers.host),403,'Сервер доступний лише локально.');
   const url=new URL(req.url||'/',`http://127.0.0.1:${port}`);
   if(url.pathname.startsWith(API+'/'))await handleApi(req,res,url.pathname.slice(API.length));
   else if(url.pathname.startsWith('/api/'))fail(404,'API не знайдено.');
   else staticPage(req,res,url);
  }catch(e){
   if(res.headersSent){res.end();return;}
   const status=e instanceof HttpError?e.status:500;
   if(status===500){backupManager?.record('request_error');console.error('AERVYX: internal request error');}
   reply(res,status,{error:status===500?'Внутрішня помилка сервера.':e.message});
  }
 });
}

async function main(){
 const dir=resolve(here,'private');mkdirSync(dir,{recursive:true,mode:0o700});
 const db=openDb(resolve(dir,'academy.sqlite'));
 const command=process.argv[2];
 if(command==='make-admin'){
  // Promotes only a previously registered account; never creates a public default administrator.
  const email=clean(process.argv[3]).toLowerCase();check(validEmail(email),400,'Вкажи email зареєстрованого акаунта.');
  const candidate=db.prepare('SELECT id FROM accounts WHERE email=?').get(email);
  check(candidate&&!accountBlocked(db,candidate.id),400,'Акаунт не знайдено або доступ обмежено.');
  const x=db.prepare("UPDATE accounts SET role='admin' WHERE email=?").run(email);
  check(x.changes===1,404,'Акаунт не знайдено.');console.log('Адміністратора призначено. Онови сторінку профілю.');db.close();return;
 }
 check(Number.isInteger(PORT)&&PORT>=1024&&PORT<=65535,400,'Некоректний порт.');
 const backupManager=createBackupManager({db,dir:resolve(dir,'backups')});
 const server=createApp({db,staticRoot:resolve(here,'../dist/app/browser'),port:PORT,backupManager});
 server.on('close',()=>backupManager.stop());
 server.listen(PORT,'127.0.0.1',()=>{backupManager.start();console.log(`AERVYX: http://127.0.0.1:${PORT} (тільки локально)`);});
}
export {openDb};
if(import.meta.url===pathToFileURL(resolve(process.argv[1]||'')).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
