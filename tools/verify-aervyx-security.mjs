import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,rmSync,readFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {openDb,createApp} from '../server/aeronix-server.mjs';
import {createBackupManager,verifySnapshot} from '../server/aervyx-backups.mjs';

const dir=mkdtempSync(join(tmpdir(),'aervyx-security-test-')),file=join(dir,'test.sqlite'),backupDir=join(dir,'private-backups'),staticRoot=join(dir,'public');
mkdirSync(staticRoot);
const port=18793,base='http://127.0.0.1:'+port;
let db,app,manager;
async function start(){
 db=openDb(file);manager=createBackupManager({db,dir:backupDir,keep:2});
 app=createApp({db,staticRoot,port,backupManager:manager});
 app.listen(port,'127.0.0.1');await once(app,'listening');
}
async function stop(){if(app){await new Promise(r=>app.close(r));app=null;}if(manager){manager.stop();manager=null;}if(db){db.close();db=null;}}
async function api(path,body,token='',origin=base){
 const headers={Connection:'close',...(token?{Cookie:token}:{})};
 if(body!==undefined){headers.Origin=origin;headers['Content-Type']='application/json';}
 const r=await fetch(base+'/api/aeronix'+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body)});
 return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')||'',token:r.headers.get('set-cookie')?.split(';')[0]||''};
}
const register=(email,password)=>api('/register',{email,password,displayName:'Test member'});
const login=(email,password)=>api('/login',{email,password});
const list=token=>api('/security/sessions',undefined,token);
const pass='test-old-password123',next='test-new-password123',final='test-final-password123',email='one@example.test';
try{
 await start();
 assert.equal((await list('')).status,401);
 const a=await register(email,pass),b=await register('other@example.test','test-other-password'),admin=await register('admin@example.test','test-admin-password');
 for(const x of [a,b,admin])assert.equal(x.status,200);
 db.prepare("UPDATE accounts SET role='admin' WHERE id=?").run(admin.data.user.id);
 let second=await login(email,pass);assert.equal(second.status,200);
 let sessions=await list(a.token);assert.equal(sessions.data.sessions.length,2);
 assert.equal(sessions.data.sessions.filter(s=>s.current).length,1);
 assert(sessions.data.sessions.every(s=>!Object.hasOwn(s,'token_hash')));
 let target=sessions.data.sessions.find(s=>!s.current).id;
 assert.equal((await api('/security/revoke',{id:target},b.token)).status,404);
 assert.equal((await api('/security/revoke',{id:target},a.token,'https://other.example')).status,403);
 assert.equal((await api('/security/revoke',{id:target},a.token)).status,200);
 assert.equal((await list(second.token)).status,401);
 assert.equal((await list(a.token)).status,200);
 // Verify metadata migration preserves legacy sessions.
 db.prepare('DELETE FROM session_details WHERE token_hash=?').run(createHash('sha256').update(a.token.split('=')[1]).digest('hex'));
 await stop();await start();
 assert.equal((await list(a.token)).data.sessions[0].created,null);
 assert.equal((await api('/security/recovery-code',{currentPassword:'invalid-password'},a.token)).status,403);
 const code1=await api('/security/recovery-code',{currentPassword:pass},a.token);
 assert.equal(code1.status,200);assert.match(code1.data.code,/^[a-f0-9]{48}$/);
 const code2=await api('/security/recovery-code',{currentPassword:pass},a.token);
 assert.equal(code2.status,200);assert.notEqual(code1.data.code,code2.data.code);
 assert.equal((await api('/security/recover',{email,code:code1.data.code,newPassword:next})).status,400);
 assert.equal((await list(a.token)).data.recoveryEnabled,true);
 second=await login(email,pass);
 const changed=await api('/security/password',{currentPassword:pass,newPassword:next},a.token);
 assert.equal(changed.status,200);assert.match(changed.cookie,/Max-Age=0/);
 assert.equal((await list(a.token)).status,401);
 assert.equal((await list(second.token)).status,401);
 assert.equal((await login(email,pass)).status,401);
 let newLogin=await login(email,next);assert.equal(newLogin.status,200);
 assert.equal((await list(newLogin.token)).data.recoveryEnabled,false);
 const code3=await api('/security/recovery-code',{currentPassword:next},newLogin.token);
 assert.equal(code3.status,200);
 assert.equal((await api('/security/recover',{email:'other@example.test',code:code3.data.code,newPassword:final})).status,400);
 assert.equal((await api('/security/recover',{email,code:code2.data.code,newPassword:final})).status,400);
 assert.equal((await api('/security/recover',{email,code:code3.data.code,newPassword:final})).status,200);
 assert.equal((await api('/security/recover',{email,code:code3.data.code,newPassword:final})).status,400);
 assert.equal((await list(newLogin.token)).status,401);
 newLogin=await login(email,final);assert.equal(newLogin.status,200);
 second=await login(email,final);assert.equal(second.status,200);
 assert.equal((await api('/security/logout-all',{},newLogin.token)).status,200);
 assert.equal((await list(newLogin.token)).status,401);
 assert.equal((await list(second.token)).status,401);
 assert.equal((await list(b.token)).status,200);
 assert.equal((await api('/admin/server-status',undefined,b.token)).status,403);
 assert.equal((await api('/admin/create-backup',{},b.token)).status,403);
 assert.equal((await api('/admin/create-backup',{},admin.token,'https://foreign.example')).status,403);
 const created=await api('/admin/create-backup',{},admin.token);assert.equal(created.status,200);
 const snapshot=join(backupDir,created.data.files[0].name);
 verifySnapshot(snapshot);
 const snap=new DatabaseSync(snapshot,{readOnly:true});
 try{assert.equal(snap.prepare('SELECT count(*) n FROM accounts').get().n,3);assert(!snap.prepare('SELECT password_hash FROM accounts WHERE email=?').get(email).password_hash.includes(final));}finally{snap.close();}
 const bytes=readFileSync(snapshot);
 assert(!bytes.includes(Buffer.from(final)));assert(!bytes.includes(Buffer.from(code3.data.code)));
 await manager.create();await manager.create();
 assert.equal(manager.status().files.length,2);
 manager.record('request_error');manager.record('some private value');
 assert.equal(manager.status().errors.length,1);
 assert(!readFileSync(join(backupDir,'events.json'),'utf8').includes('private value'));
 const route=await fetch(base+'/private-backups/'+created.data.files[0].name);assert.equal(route.status,404);
 await stop();await start();
 assert.equal(manager.status().files.length,2);
 assert.equal(manager.status().errors[0].code,'request_error');
 assert.equal((await api('/admin/server-status',undefined,admin.token)).status,200);
 assert(existsSync(join(backupDir,manager.status().files[0].name)));
 console.log('OK: legacy sessions, isolated revocation, password change, one-time recovery, logout-all, admin-only verified backups, retention, diagnostics and restart.');
}finally{await stop();rmSync(dir,{recursive:true,force:true});}
