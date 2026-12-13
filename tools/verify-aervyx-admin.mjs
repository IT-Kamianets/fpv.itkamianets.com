import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {openDb,createApp} from '../server/aeronix-server.mjs';
const root=mkdtempSync(join(tmpdir(),'aervyx-admin-test-'));
const database=join(root,'test.sqlite');
const port=18791,base='http://127.0.0.1:'+port;
let db,app;
async function start(){db=openDb(database);app=createApp({db,staticRoot:root,port});app.listen(port,'127.0.0.1');await once(app,'listening');}
async function stop(){if(app){await new Promise(r=>app.close(r));app=null;}if(db){db.close();db=null;}}
async function api(path,body,token='',origin=base){
 const headers={Connection:'close',...(token?{Cookie:token}:{})};
 if(body!==undefined){headers.Origin=origin;headers['Content-Type']='application/json';}
 const r=await fetch(base+'/api/aeronix'+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body)});
 return {status:r.status,data:await r.json(),token:r.headers.get('set-cookie')?.split(';')[0]||''};
}
try{
 await start();
 const admin=await api('/register',{displayName:'Test admin',email:'admin@example.test',password:'test-admin-safe-password'});
 const a=await api('/register',{displayName:'Test author',email:'author@example.test',password:'test-author-safe-password'});
 const b=await api('/register',{displayName:'Another member',email:'other@example.test',password:'test-other-safe-password'});
 for(const u of [admin,a,b])assert.equal(u.status,200);
 db.prepare("UPDATE accounts SET role='admin' WHERE id=?").run(admin.data.user.id);
 const ad=admin.token,au=a.token,other=b.token;
 assert.equal((await api('/admin/overview',undefined,au)).status,403);
 assert.equal((await api('/admin/users',{query:'',offset:0},ad,'https://other.example')).status,403);
 const members=(await api('/admin/users',{query:'',offset:0},ad)).data.users;
 assert.equal(members.length,3);
 assert.equal('password_hash' in members[0],false);
 assert.equal((await api('/admin/users',{query:'author@example.test'},ad)).data.users.length,1);
 const body='An original general education article for testing private drafts and review.';
 const draft=(await api('/drafts/save',{id:null,title:'General reading notes',body,source:'Own text'},au)).data.id;
 assert.ok(draft);
 assert.equal((await api('/drafts',undefined,other)).data.drafts.length,0);
 assert.equal((await api('/drafts/save',{id:draft,title:'X',body,source:''},other)).status,404);
 assert.equal((await api('/drafts/submit',{id:draft,confirmed:true},other)).status,404);
 assert.equal((await api('/drafts/delete',{id:draft,confirmed:true},other)).status,404);
 assert.equal((await api('/articles')).data.articles.length,0);
 assert.equal((await api('/drafts/submit',{id:draft,confirmed:false},au)).status,400);
 assert.equal((await api('/drafts/submit',{id:draft,confirmed:true},au)).status,200);
 assert.equal((await api('/drafts',undefined,au)).data.drafts.length,0);
 const alert=(await api('/inbox',undefined,ad)).data;assert.equal(alert.unread,1);
 assert.equal((await api('/inbox/read',{id:alert.items[0].id},other)).status,404);
 const pending=(await api('/admin/articles',undefined,ad)).data.articles[0];
 assert.equal(pending.status,'pending');
 assert.equal((await api('/admin/review',{id:pending.id,status:'approved',review:'checked'},au)).status,403);
 assert.equal((await api('/admin/review',{id:pending.id,status:'approved',review:'checked'},ad)).status,200);
 assert.equal((await api('/articles')).data.articles.length,1);
 assert.equal((await api('/inbox',undefined,au)).data.unread,1);
 assert.equal((await api('/inbox/read',{all:true},au)).data.unread,0);
 assert.equal((await api('/admin/retract',{id:pending.id,reason:'Needs revision',confirmed:true},ad)).status,200);
 assert.equal((await api('/articles')).data.articles.length,0);
 assert.equal((await api('/inbox',undefined,au)).data.unread,1);
 assert.equal((await api('/admin/user-access',{id:admin.data.user.id,blocked:true,confirmed:true,reason:'Testing'},ad)).status,403);
 assert.equal((await api('/admin/user-access',{id:a.data.user.id,blocked:true,confirmed:false,reason:'Testing'},ad)).status,400);
 assert.equal((await api('/admin/user-access',{id:a.data.user.id,blocked:true,confirmed:true,reason:'Testing'},ad)).status,200);
 assert.equal((await api('/me',undefined,au)).data.user,null);
 assert.equal((await api('/dashboard',undefined,au)).status,401);
 assert.equal((await api('/login',{email:'author@example.test',password:'test-author-safe-password'})).status,403);
 await stop();await start();
 assert.equal((await api('/admin/overview',undefined,ad)).data.blocked,1);
 assert.equal((await api('/admin/user-access',{id:a.data.user.id,blocked:false,confirmed:true,reason:'Restored'},ad)).status,200);
 assert.equal((await api('/dashboard',undefined,au)).status,401);
 const fresh=await api('/login',{email:'author@example.test',password:'test-author-safe-password'});
 assert.equal(fresh.status,200);
 assert.equal((await api('/inbox',undefined,fresh.token)).data.unread,2);
 const audit=(await api('/admin/audit',undefined,ad)).data.items;
 assert.ok(audit.some(x=>x.action==='block'));assert.ok(audit.some(x=>x.action==='unblock'));assert.ok(audit.some(x=>x.action==='approve'));assert.ok(audit.some(x=>x.action==='retract'));
 console.log('OK: admin-only access, private drafts, moderation, notifications, revoke/restore member access, session revocation, audit and restart.');
}finally{await stop();rmSync(root,{recursive:true,force:true});}
