import {randomUUID} from 'node:crypto';
const clean=v=>typeof v==='string'?v.trim():'';
const validId=v=>typeof v==='string'&&/^[0-9a-f-]{36}$/.test(v);
export function initAdminSchema(db){
 db.exec(`
 CREATE TABLE IF NOT EXISTS account_blocks(account_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE, by_admin TEXT NOT NULL REFERENCES accounts(id), reason TEXT NOT NULL, created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS article_drafts(id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, title TEXT NOT NULL, body TEXT NOT NULL, source TEXT NOT NULL, updated INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS notifications(id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, title TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL, read_at INTEGER);
 CREATE INDEX IF NOT EXISTS notification_owner ON notifications(account_id,created DESC);
 CREATE TABLE IF NOT EXISTS admin_audit(id INTEGER PRIMARY KEY, admin_id TEXT NOT NULL REFERENCES accounts(id), action TEXT NOT NULL, target TEXT NOT NULL, reason TEXT NOT NULL, created INTEGER NOT NULL);
 `);
}
export const accountBlocked=(db,id)=>!!db.prepare('SELECT 1 FROM account_blocks WHERE account_id=?').get(id);
function transaction(db,run){
 db.exec('BEGIN');try{const value=run();db.exec('COMMIT');return value;}catch(e){db.exec('ROLLBACK');throw e;}
}
function notify(db,account,title,body){
 db.prepare('INSERT INTO notifications(id,account_id,title,body,created,read_at) VALUES(?,?,?,?,?,NULL)').run(randomUUID(),account,title.slice(0,150),body.slice(0,700),Date.now());
 db.prepare('DELETE FROM notifications WHERE account_id=? AND id NOT IN (SELECT id FROM notifications WHERE account_id=? ORDER BY created DESC,rowid DESC LIMIT 200)').run(account,account);
}
export function notifyAdminsSubmitted(db,title){
 for(const row of db.prepare("SELECT id FROM accounts WHERE role='admin'").all())notify(db,row.id,'Новий матеріал на перевірку',title);
}
export function recordAdminAudit(db,admin,action,target,reason=''){
 db.prepare('INSERT INTO admin_audit(admin_id,action,target,reason,created) VALUES(?,?,?,?,?)').run(admin,action,target,reason.slice(0,500),Date.now());
 db.exec('DELETE FROM admin_audit WHERE id NOT IN (SELECT id FROM admin_audit ORDER BY id DESC LIMIT 500)');
}
export function finishArticleReview(db,admin,b,check){
 return transaction(db,()=>{
  const row=db.prepare("SELECT id,account_id,title FROM articles WHERE id=? AND status='pending'").get(b.id);
  check(row,404,'Матеріал вже розглянуто або не знайдено.');
  const note=b.review.trim();
  db.prepare("UPDATE articles SET status=?,review=?,published=? WHERE id=?").run(b.status,note,b.status==='approved'?Date.now():null,row.id);
  notify(db,row.account_id,b.status==='approved'?'Матеріал опубліковано':'Матеріал відхилено',row.title+(note?' — '+note:''));
  recordAdminAudit(db,admin.id,b.status==='approved'?'approve':'reject',row.id,note);
 });
}
// Existing quick-submit and draft-submit share exactly the same pending workflow.
export function insertPendingArticle(db,u,title,body,source){
 const id=randomUUID();
 db.prepare("INSERT INTO articles(id,account_id,title,body,source,status,created) VALUES(?,?,?,?,?,'pending',?)").run(id,u.id,title,body,source,Date.now());
 notifyAdminsSubmitted(db,title);
 return id;
}
export function createAdminApi({db,reply,json,check,rate,requireUser,requireAdmin}){
 const routes=new Map([
  ['/inbox','GET'],['/inbox/read','POST'],['/drafts','GET'],['/drafts/save','POST'],['/drafts/delete','POST'],['/drafts/submit','POST'],
  ['/admin/overview','GET'],['/admin/users','POST'],['/admin/user-access','POST'],['/admin/content-list','POST'],['/admin/retract','POST'],['/admin/audit','GET']
 ]);
 const inbox=u=>({items:db.prepare('SELECT id,title,body,created,read_at AS readAt FROM notifications WHERE account_id=? ORDER BY created DESC,rowid DESC LIMIT 50').all(u.id),unread:db.prepare('SELECT COUNT(*) AS n FROM notifications WHERE account_id=? AND read_at IS NULL').get(u.id).n});
 const drafts=u=>({drafts:db.prepare('SELECT id,title,body,source,updated FROM article_drafts WHERE account_id=? ORDER BY updated DESC LIMIT 20').all(u.id)});
 const overview=()=>({
  users:db.prepare('SELECT COUNT(*) AS n FROM accounts').get().n,
  blocked:db.prepare('SELECT COUNT(*) AS n FROM account_blocks').get().n,
  pending:db.prepare("SELECT COUNT(*) AS n FROM articles WHERE status='pending'").get().n,
  approved:db.prepare("SELECT COUNT(*) AS n FROM articles WHERE status='approved'").get().n
 });
 const offset=b=>Number.isInteger(b.offset)&&b.offset>=0&&b.offset<=100000?b.offset:0;
 return async(req,res,path)=>{
  if(!routes.has(path))return false;
  check(req.method===routes.get(path),405,'Метод недоступний.');
  const admin=path.startsWith('/admin/');
  const u=admin?requireAdmin(req):requireUser(req);
  const b=req.method==='POST'?await json(req):null;
  if(req.method==='POST')rate('admin-tools:'+u.id,100,60_000);
  let result;
  switch(path){
   case '/inbox':result=inbox(u);break;
   case '/inbox/read':
    if(b.all===true)db.prepare('UPDATE notifications SET read_at=? WHERE account_id=? AND read_at IS NULL').run(Date.now(),u.id);
    else{
     check(validId(b.id),400,'Некоректний запис.');
     const r=db.prepare('UPDATE notifications SET read_at=COALESCE(read_at,?) WHERE account_id=? AND id=?').run(Date.now(),u.id,b.id);
     check(r.changes===1,404,'Сповіщення не знайдено.');
    }
    result=inbox(u);break;
   case '/drafts':result=drafts(u);break;
   case '/drafts/save':{
    check(typeof b.title==='string'&&typeof b.body==='string'&&typeof b.source==='string'&&b.title.trim().length<=100&&b.body.trim().length<=6000&&b.source.trim().length<=300,400,'Перевір розмір полів.');
    const title=clean(b.title),body=clean(b.body),source=clean(b.source);
    let id=b.id;
    if(id==null){
     check(db.prepare('SELECT COUNT(*) AS n FROM article_drafts WHERE account_id=?').get(u.id).n<20,409,'Ліміт 20 чернеток.');
     id=randomUUID();
     db.prepare('INSERT INTO article_drafts VALUES(?,?,?,?,?,?)').run(id,u.id,title,body,source,Date.now());
    }else{
     check(validId(id),400,'Некоректна чернетка.');
     check(db.prepare('UPDATE article_drafts SET title=?,body=?,source=?,updated=? WHERE account_id=? AND id=?').run(title,body,source,Date.now(),u.id,id).changes===1,404,'Чернетку не знайдено.');
    }
    result={...drafts(u),id};break;
   }
   case '/drafts/delete':
    check(validId(b.id)&&b.confirmed===true,400,'Підтверди видалення.');
    check(db.prepare('DELETE FROM article_drafts WHERE id=? AND account_id=?').run(b.id,u.id).changes===1,404,'Чернетку не знайдено.');
    result=drafts(u);break;
   case '/drafts/submit':{
    check(validId(b.id)&&b.confirmed===true,400,'Підтверди готовність і право поширення.');
    rate('submit:'+u.id,10,3600_000);
    transaction(db,()=>{
     const draft=db.prepare('SELECT * FROM article_drafts WHERE id=? AND account_id=?').get(b.id,u.id);
     check(draft,404,'Чернетку не знайдено.');
     check(draft.title.length>=5&&draft.body.length>=40,400,'Назва від 5 символів, текст від 40.');
     insertPendingArticle(db,u,draft.title,draft.body,draft.source);
     db.prepare('DELETE FROM article_drafts WHERE id=? AND account_id=?').run(b.id,u.id);
    });
    result=drafts(u);break;
   }
   case '/admin/overview':result=overview();break;
   case '/admin/users':{
    const q=clean(b.query).slice(0,200),off=offset(b);
    const rows=db.prepare(`SELECT a.id,a.display_name AS displayName,a.email,a.role,a.created,b.created AS blockedAt,b.reason AS blockReason
    FROM accounts a LEFT JOIN account_blocks b ON a.id=b.account_id WHERE instr(lower(a.display_name||' '||a.email),lower(?))>0
    ORDER BY a.created DESC,a.id LIMIT 26 OFFSET ?`).all(q,off);
    result={users:rows.slice(0,25),hasMore:rows.length>25,offset:off};break;
   }
   case '/admin/user-access':{
    check(validId(b.id)&&typeof b.blocked==='boolean'&&b.confirmed===true&&clean(b.reason).length>=5&&clean(b.reason).length<=300,400,'Підтверди дію та зазнач причину (5–300 символів).');
    const target=db.prepare('SELECT id,role FROM accounts WHERE id=?').get(b.id);
    check(target,404,'Акаунт не знайдено.');
    check(target.role==='member'&&target.id!==u.id,403,'Не можна обмежувати адміністраторів.');
    transaction(db,()=>{
     if(accountBlocked(db,target.id)!==b.blocked){
      if(b.blocked){
       db.prepare('INSERT INTO account_blocks VALUES(?,?,?,?)').run(target.id,u.id,clean(b.reason),Date.now());
       db.prepare('DELETE FROM sessions WHERE account_id=?').run(target.id);
      }else{
       db.prepare('DELETE FROM account_blocks WHERE account_id=?').run(target.id);
       notify(db,target.id,'Доступ відновлено','Обмеження доступу знято адміністратором.');
      }
      recordAdminAudit(db,u.id,b.blocked?'block':'unblock',target.id,clean(b.reason));
     }
    });
    result={ok:true};break;
   }
   case '/admin/content-list':{
    const q=clean(b.query).slice(0,100),off=offset(b),status=['pending','approved','rejected'].includes(b.status)?b.status:'all';
    const rows=db.prepare(`SELECT a.id,a.title,a.status,a.review,a.created,a.published,u.display_name AS author
      FROM articles a JOIN accounts u ON u.id=a.account_id
      WHERE (?='all' OR a.status=?) AND instr(lower(a.title||' '||u.display_name),lower(?))>0
      ORDER BY a.created DESC,a.id LIMIT 26 OFFSET ?`).all(status,status,q,off);
    result={articles:rows.slice(0,25),hasMore:rows.length>25,offset:off};break;
   }
   case '/admin/retract':{
    const reason=clean(b.reason);
    check(validId(b.id)&&b.confirmed===true&&reason.length>=5&&reason.length<=500,400,'Підтверди приховування та зазнач причину.');
    transaction(db,()=>{
     const a=db.prepare("SELECT id,title,account_id FROM articles WHERE id=? AND status='approved'").get(b.id);
     check(a,404,'Опублікований матеріал не знайдено.');
     db.prepare("UPDATE articles SET status='rejected',review=?,published=NULL WHERE id=?").run(reason,a.id);
     notify(db,a.account_id,'Публікацію приховано',a.title+' — '+reason);
     recordAdminAudit(db,u.id,'retract',a.id,reason);
    });
    result={ok:true};break;
   }
   case '/admin/audit':result={items:db.prepare('SELECT l.id,l.action,l.target,l.reason,l.created,a.display_name AS admin FROM admin_audit l JOIN accounts a ON a.id=l.admin_id ORDER BY l.id DESC LIMIT 50').all()};break;
  }
  reply(res,200,result);return true;
 };
}
