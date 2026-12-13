import {randomUUID,randomBytes} from 'node:crypto';

export function initSecuritySchema(db){
 db.exec(`
 CREATE TABLE IF NOT EXISTS session_details(
  token_hash TEXT PRIMARY KEY REFERENCES sessions(token_hash) ON DELETE CASCADE,
  id TEXT NOT NULL UNIQUE, created INTEGER
 );
 CREATE TABLE IF NOT EXISTS recovery_keys(
  account_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  digest TEXT NOT NULL, created INTEGER NOT NULL
 );
 `);
 // Existing sessions remain valid; only attach opaque management IDs.
 const insert=db.prepare('INSERT OR IGNORE INTO session_details(token_hash,id,created) VALUES(?,?,NULL)');
 for(const row of db.prepare('SELECT s.token_hash FROM sessions s LEFT JOIN session_details m ON m.token_hash=s.token_hash WHERE m.token_hash IS NULL').all())insert.run(row.token_hash,randomUUID());
}
export function recordSession(db,tokenHash){
 db.prepare('INSERT INTO session_details(token_hash,id,created) VALUES(?,?,?)').run(tokenHash,randomUUID(),Date.now());
}
const validId=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v);
const codePattern=/^[a-f0-9]{48}$/i;
function transaction(db,fn){
 db.exec('BEGIN IMMEDIATE');
 try{const result=fn();db.exec('COMMIT');return result;}
 catch(e){db.exec('ROLLBACK');throw e;}
}
export function createSecurityApi({db,reply,json,check,rate,requireUser,requireAdmin,cookieValue,hash,matches,passwordHash,validPassword,validEmail,secure,backupManager}){
 const currentHash=req=>{const t=cookieValue(req);return t?hash(t):'';};
 const cleared={'Set-Cookie':'aeronix_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'+(secure?'; Secure':'')};
 const eraseSessions=u=>db.prepare('DELETE FROM sessions WHERE account_id=?').run(u.id);
 const state=(u,req)=>{
  const now=Date.now();
  db.prepare('DELETE FROM sessions WHERE expires<=?').run(now);
  return {
   sessions:db.prepare('SELECT m.id,m.created,s.expires,s.token_hash FROM sessions s JOIN session_details m ON m.token_hash=s.token_hash WHERE s.account_id=? ORDER BY m.created DESC').all(u.id)
    .map(s=>({id:s.id,created:s.created,expires:s.expires,current:s.token_hash===currentHash(req)})),
   recoveryEnabled:!!db.prepare('SELECT 1 FROM recovery_keys WHERE account_id=?').get(u.id)
  };
 };
 async function confirmPassword(req,u,password){
  rate('security-password:'+u.id,6,15*60_000);
  check(validPassword(password),400,'Введи поточний пароль.');
  check(await matches(password,u.password_hash),403,'Неправильний поточний пароль.');
  // Prevent actions from a session invalidated while the hash was running.
  const fresh=requireUser(req);
  check(fresh.id===u.id&&fresh.password_hash===u.password_hash,401,'Сеанс змінився. Увійди ще раз.');
 }
 return async function handleSecurity(req,res,path){
  const method=req.method;
  if(method==='GET'&&path==='/security/sessions'){
   const u=requireUser(req);reply(res,200,state(u,req));return true;
  }
  if(method==='POST'&&path==='/security/revoke'){
   const u=requireUser(req);rate('security-revoke:'+u.id,30,60_000);
   const b=await json(req);check(validId(b.id),400,'Некоректний сеанс.');
   const fresh=requireUser(req);check(fresh.id===u.id,401,'Сеанс змінився.');
   const row=db.prepare('SELECT s.token_hash FROM sessions s JOIN session_details m ON m.token_hash=s.token_hash WHERE s.account_id=? AND m.id=?').get(u.id,b.id);
   check(row,404,'Сеанс не знайдено.');
   db.prepare('DELETE FROM sessions WHERE token_hash=? AND account_id=?').run(row.token_hash,u.id);
   const logout=row.token_hash===currentHash(req);
   reply(res,200,logout?{signedOut:true}:{signedOut:false,...state(u,req)},logout?cleared:{});return true;
  }
  if(method==='POST'&&path==='/security/logout-all'){
   const u=requireUser(req);await json(req);requireUser(req);
   eraseSessions(u);reply(res,200,{ok:true},cleared);return true;
  }
  if(method==='POST'&&path==='/security/password'){
   const u=requireUser(req);const b=await json(req);
   check(validPassword(b.newPassword)&&b.newPassword!==b.currentPassword,400,'Новий пароль: 12–128 символів, відмінний від старого.');
   await confirmPassword(req,u,b.currentPassword);
   const encoded=await passwordHash(b.newPassword);
   const fresh=requireUser(req);check(fresh.id===u.id&&fresh.password_hash===u.password_hash,401,'Сеанс змінився. Увійди ще раз.');
   transaction(db,()=>{
    db.prepare('UPDATE accounts SET password_hash=? WHERE id=?').run(encoded,u.id);
    db.prepare('DELETE FROM recovery_keys WHERE account_id=?').run(u.id);
    eraseSessions(u);
   });
   reply(res,200,{ok:true},cleared);return true;
  }
  if(method==='POST'&&path==='/security/recovery-code'){
   const u=requireUser(req);const b=await json(req);
   await confirmPassword(req,u,b.currentPassword);
   const code=randomBytes(24).toString('hex');
   db.prepare('INSERT INTO recovery_keys VALUES(?,?,?) ON CONFLICT(account_id) DO UPDATE SET digest=excluded.digest,created=excluded.created').run(u.id,hash(code),Date.now());
   reply(res,200,{code});return true;
  }
  if(method==='POST'&&path==='/security/recover'){
   rate('recover-ip:'+(req.socket.remoteAddress||'local'),10,15*60_000);
   const b=await json(req);
   check(validEmail(b.email)&&validPassword(b.newPassword)&&typeof b.code==='string'&&codePattern.test(b.code.trim()),400,'Перевір email, резервний код і новий пароль.');
   const email=b.email.trim().toLowerCase();
   rate('recover-email:'+email,5,15*60_000);
   const digest=hash(b.code.trim().toLowerCase());
   const row=db.prepare('SELECT a.id,k.digest FROM recovery_keys k JOIN accounts a ON a.id=k.account_id WHERE a.email=? AND NOT EXISTS (SELECT 1 FROM account_blocks b WHERE b.account_id=a.id)').get(email);
   check(row&&row.digest===digest,400,'Email або резервний код не підходять.');
   const encoded=await passwordHash(b.newPassword);
   transaction(db,()=>{
    const consumed=db.prepare('DELETE FROM recovery_keys WHERE account_id=? AND digest=? AND NOT EXISTS (SELECT 1 FROM account_blocks WHERE account_id=?)').run(row.id,digest,row.id);
    check(consumed.changes===1,400,'Email або резервний код не підходять.');
    db.prepare('UPDATE accounts SET password_hash=? WHERE id=?').run(encoded,row.id);
    eraseSessions(row);
   });
   reply(res,200,{ok:true},cleared);return true;
  }
  if(method==='GET'&&path==='/admin/server-status'){
   requireAdmin(req);
   reply(res,200,{uptimeSeconds:Math.floor(process.uptime()),activeSessions:db.prepare('SELECT count(*) AS n FROM sessions WHERE expires>?').get(Date.now()).n,backups:backupManager?.status()??{enabled:false,files:[],errors:[],busy:false}});
   return true;
  }
  if(method==='POST'&&path==='/admin/create-backup'){
   const u=requireAdmin(req);rate('backup:'+u.id,4,3600_000);await json(req);requireAdmin(req);
   check(backupManager,503,'Резервне копіювання не налаштовано.');
   check(!backupManager.status().busy,409,'Копіювання вже триває.');
   await backupManager.create();reply(res,200,backupManager.status());return true;
  }
  return false;
 };
}
