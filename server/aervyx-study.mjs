import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
export function validDay(s){
 if(typeof s!=='string'||!/^20\d\d-\d\d-\d\d$/.test(s))return false;
 const d=new Date(s+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;
}
const str=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v);
const idOk=v=>typeof v==='string'&&/^[a-z0-9-]{1,80}$/.test(v);
export function initStudySchema(db){
 db.exec(`
 CREATE TABLE IF NOT EXISTS study_cards(account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, id TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('learned','repeat')), due INTEGER NOT NULL, PRIMARY KEY(account_id,id));
 CREATE TABLE IF NOT EXISTS study_entries(id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, day TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('task','journal')), title TEXT NOT NULL, text TEXT NOT NULL, minutes INTEGER NOT NULL, done INTEGER NOT NULL, version INTEGER NOT NULL DEFAULT 1);
 CREATE INDEX IF NOT EXISTS study_entries_owner ON study_entries(account_id,day);
 CREATE TABLE IF NOT EXISTS study_preferences(account_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,tasks INTEGER NOT NULL,cards INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS study_feedback(id TEXT PRIMARY KEY,account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,text TEXT NOT NULL,rating INTEGER NOT NULL,consent INTEGER NOT NULL,status TEXT NOT NULL CHECK(status IN ('pending','approved','rejected')),version INTEGER NOT NULL DEFAULT 1,created INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS study_feedback_status ON study_feedback(status,created);
 `);
}
export function createStudyApi({db,staticRoot,reply,json,check,rate,requireUser,requireAdmin}){
 const readTerms=()=>{try{return new Set(JSON.parse(readFileSync(join(staticRoot,'aervyx-study-terms.json'),'utf8')).map(x=>x.id));}catch{return new Set();}};
 const cards=u=>db.prepare('SELECT id,state,due FROM study_cards WHERE account_id=?').all(u.id);
 const entries=u=>db.prepare('SELECT id,day,kind,title,text,minutes,done,version FROM study_entries WHERE account_id=? ORDER BY day DESC,title,id').all(u.id);
 const prefs=u=>db.prepare('SELECT tasks,cards FROM study_preferences WHERE account_id=?').get(u.id)??{tasks:1,cards:1};
 const ownFeedback=u=>db.prepare('SELECT id,text,rating,consent,status,version,created FROM study_feedback WHERE account_id=? ORDER BY created DESC').all(u.id);
 const publicFeedback=()=>db.prepare("SELECT f.id,f.text,f.rating,f.created,a.display_name AS author FROM study_feedback f JOIN accounts a ON a.id=f.account_id WHERE f.status='approved' AND f.consent=1 ORDER BY f.created DESC LIMIT 100").all();
 const adminFeedback=()=>db.prepare("SELECT f.id,f.text,f.rating,f.consent,f.status,f.version,f.created,a.display_name AS author FROM study_feedback f JOIN accounts a ON a.id=f.account_id ORDER BY CASE f.status WHEN 'pending' THEN 0 ELSE 1 END, f.created DESC LIMIT 200").all();
 const reads=new Set(['/study/cards','/study/planner','/study/preferences','/study/overview','/study/feedback','/study/my-feedback','/study/admin-feedback']);
 const writes=new Set(['/study/card-review','/study/entry-save','/study/entry-delete','/study/preferences-save','/study/feedback-submit','/study/feedback-delete','/study/admin-review']);
 return async(req,res,path)=>{
  if(!reads.has(path)&&!writes.has(path))return false;
  check(req.method===(reads.has(path)?'GET':'POST'),405,'Метод недоступний.');
  if(path==='/study/feedback'){reply(res,200,publicFeedback());return true;}
  const admin=path.startsWith('/study/admin-');
  const u=admin?requireAdmin(req):requireUser(req);
  rate('study:'+u.id,150,60_000);
  if(reads.has(path)){
   let result;
   if(path==='/study/cards')result=cards(u);
   if(path==='/study/planner')result=entries(u);
   if(path==='/study/preferences')result=prefs(u);
   if(path==='/study/my-feedback')result=ownFeedback(u);
   if(path==='/study/admin-feedback')result=adminFeedback();
   if(path==='/study/overview'){
    const day=new URL(req.url,'http://localhost').searchParams.get('day');
    check(validDay(day),400,'Некоректна дата.');
    const p=prefs(u),terms=readTerms();
    result={tasks:p.tasks?db.prepare("SELECT count(*) n FROM study_entries WHERE account_id=? AND kind='task' AND done=0 AND day<=?").get(u.id,day).n:0,cards:p.cards?cards(u).filter(c=>terms.has(c.id)&&c.due<=Date.now()).length:0};
   }
   reply(res,200,result);return true;
  }
  const b=await json(req);check(b&&typeof b==='object'&&!Array.isArray(b),400,'Некоректний запис.');
  const fresh=admin?requireAdmin(req):requireUser(req);check(fresh.id===u.id,401,'Сеанс завершено.');
  if(path==='/study/card-review'){
   check(idOk(b.id)&&readTerms().has(b.id),400,'Невідомий термін.');
   check(b.state==='learned'||b.state==='repeat',400,'Некоректний запис.');
   db.prepare('INSERT INTO study_cards VALUES(?,?,?,?) ON CONFLICT(account_id,id) DO UPDATE SET state=excluded.state,due=excluded.due').run(u.id,b.id,b.state,Date.now()+86400000*(b.state==='learned'?7:1));
   reply(res,200,cards(u));return true;
  }
  if(path==='/study/preferences-save'){
   check(typeof b.tasks==='boolean'&&typeof b.cards==='boolean',400,'Некоректний запис.');
   db.prepare('INSERT INTO study_preferences VALUES(?,?,?) ON CONFLICT(account_id) DO UPDATE SET tasks=excluded.tasks,cards=excluded.cards').run(u.id,+b.tasks,+b.cards);
   reply(res,200,prefs(u));return true;
  }
  if(path==='/study/entry-save'||path==='/study/entry-delete'){
   const prev=b.id?db.prepare('SELECT * FROM study_entries WHERE account_id=? AND id=?').get(u.id,String(b.id)):null;
   if(b.id||path.endsWith('delete')){check(prev,404,'Запис не знайдено.');check(prev.version===b.version,409,'Запис змінено. Оновіть сторінку.');}
   if(path.endsWith('delete'))db.prepare('DELETE FROM study_entries WHERE account_id=? AND id=?').run(u.id,prev.id);
   else{
    check(validDay(b.day)&&['task','journal'].includes(b.kind)&&str(b.title,100)&&typeof b.text==='string'&&b.text.length<=1000&&(b.text===''||str(b.text,1000))&&Number.isInteger(b.minutes)&&b.minutes>=0&&b.minutes<=1440&&typeof b.done==='boolean',400,'Перевірте поля запису.');
    const values=[b.day,b.kind,b.title.trim(),b.text,b.minutes,+b.done];
    if(prev)db.prepare('UPDATE study_entries SET day=?,kind=?,title=?,text=?,minutes=?,done=?,version=version+1 WHERE account_id=? AND id=?').run(...values,u.id,prev.id);
    else{
     check(entries(u).length<200,409,'Досягнуто ліміту записів.');
     db.prepare('INSERT INTO study_entries(id,account_id,day,kind,title,text,minutes,done) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),u.id,...values);
    }
   }
   reply(res,200,entries(u));return true;
  }
  if(path==='/study/feedback-submit'){
   check(str(b.text,1000)&&Number.isInteger(b.rating)&&b.rating>=1&&b.rating<=5&&typeof b.consent==='boolean',400,'Перевірте поля запису.');
   check(ownFeedback(u).length<20,409,'Досягнуто ліміту записів.');
   rate('feedback-submit:'+u.id,5,3600000);
   db.prepare("INSERT INTO study_feedback(id,account_id,text,rating,consent,status,created) VALUES(?,?,?,?,?,'pending',?)").run(randomUUID(),u.id,b.text.trim(),b.rating,+b.consent,Date.now());
   reply(res,200,ownFeedback(u));return true;
  }
  if(path==='/study/feedback-delete'){
   const r=db.prepare('DELETE FROM study_feedback WHERE account_id=? AND id=? AND version=?').run(u.id,String(b.id),Number(b.version));
   check(r.changes===1,409,'Запис змінено. Оновіть сторінку.');reply(res,200,ownFeedback(u));return true;
  }
  if(path==='/study/admin-review'){
   const r=db.prepare('SELECT * FROM study_feedback WHERE id=?').get(String(b.id));
   check(r,404,'Запис не знайдено.');check(r.version===b.version,409,'Запис змінено. Оновіть сторінку.');
   check(b.status==='rejected'||(b.status==='approved'&&r.consent===1),400,'Публікація без згоди заборонена.');
   db.prepare('UPDATE study_feedback SET status=?,version=version+1 WHERE id=?').run(b.status,r.id);
   reply(res,200,adminFeedback());return true;
  }
  return false;
 };
}
