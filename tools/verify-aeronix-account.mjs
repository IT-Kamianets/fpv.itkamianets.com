import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {once} from 'node:events';
import {createApp,openDb} from '../server/aeronix-server.mjs';
const prefix='src/app/aeronix-account/';
for(const f of ['aeronix-account.component.ts','aeronix-account.component.html','aeronix-account.component.scss'])assert.ok(existsSync(prefix+f),f);
for(const route of ['account','exam','community','admin'])assert.ok(readFileSync('src/app/app.routes.ts','utf8').includes("path: '"+route+"'"));
const port=18787;
const db=openDb(':memory:');
const app=createApp({db,staticRoot:'__not_needed__',port});
app.listen(port,'127.0.0.1');await once(app,'listening');
const base='http://127.0.0.1:'+port;
const api=async(path,body,token='',origin=base)=>{
 const headers=token?{Cookie:token}:{};
 if(body!==undefined){headers['Content-Type']='application/json';headers.Origin=origin;}
 const r=await fetch(base+'/api/aeronix'+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body)});
 return {status:r.status,data:await r.json(),token:r.headers.get('set-cookie')?.split(';')[0]||''};
};
try{
 // Guest, account registration, isolation and CSRF.
 assert.equal((await api('/me')).data.user,null);
 assert.equal((await api('/dashboard')).status,401);
 const one=await api('/register',{displayName:'Test one',email:'one@example.test',password:'long-safe-demo-password'});
 assert.equal(one.status,200);assert.equal(one.data.user.role,'member');assert.ok(one.token);
 assert.equal(db.prepare('SELECT password_hash FROM accounts WHERE email=?').get('one@example.test').password_hash.includes('long-safe-demo-password'),false);
 const two=await api('/register',{displayName:'Test two',email:'two@example.test',password:'another-safe-password'});
 assert.equal(two.status,200);
 assert.equal((await api('/admin/articles',undefined,one.token)).status,403);
 assert.equal((await api('/progress',{id:'units',done:true,bookmarked:true},one.token,'https://other.example')).status,403);
 const progress=await api('/progress',{id:'units',done:true,bookmarked:true},one.token);assert.equal(progress.status,200);
 assert.equal(progress.data.modules.find(m=>m.id==='units').done,true);
 assert.equal((await api('/dashboard',undefined,two.token)).data.modules.find(m=>m.id==='units').done,false);
 // Server controls quiz points, repeat submission does not earn XP.
 const wrong=await api('/quiz',{id:'q1',choice:0},one.token);assert.equal(wrong.data.correct,false);assert.equal(wrong.data.dashboard.xp,0);
 const right=await api('/quiz',{id:'q1',choice:1},one.token);assert.equal(right.data.dashboard.xp,25);
 assert.equal((await api('/quiz',{id:'q1',choice:1},one.token)).data.dashboard.xp,25);
 // Moderation: pending content is NOT public. Only admin can publish.
 const title='Test general educational article';
 const article=await api('/articles',{title,body:'A general education text for testing the review workflow.',source:'Own text'},one.token);assert.equal(article.status,201);
 assert.equal((await api('/articles')).data.articles.length,0);
 const mine=await api('/my-articles',undefined,one.token);assert.equal(mine.data.articles[0].status,'pending');
 const id=mine.data.articles[0].id;
 assert.equal((await api('/admin/review',{id,status:'approved',review:'test'},one.token)).status,403);
 db.prepare("UPDATE accounts SET role='admin' WHERE email=?").run('two@example.test');
 assert.equal((await api('/admin/articles',undefined,two.token)).data.articles.length,1);
 assert.equal((await api('/admin/review',{id,status:'approved',review:'Approved test'},two.token)).status,200);
 assert.equal((await api('/articles')).data.articles[0].title,title);
 assert.equal((await api('/my-articles',undefined,one.token)).data.articles[0].status,'approved');
 const submitted=await api('/articles',{title:'Second test general material',body:'Another harmless text submitted to test the rejection status.',source:''},one.token);
 assert.equal(submitted.status,201);
 const secondId=(await api('/admin/articles',undefined,two.token)).data.articles[0].id;
 assert.equal((await api('/admin/review',{id:secondId,status:'rejected',review:'Not approved'},two.token)).status,200);
 assert.equal((await api('/articles')).data.articles.length,1);
 // Logout invalidates token. Login issues a new valid session.
 assert.equal((await api('/logout',{},one.token)).status,200);
 assert.equal((await api('/dashboard',undefined,one.token)).status,401);
 const login=await api('/login',{email:'one@example.test',password:'long-safe-demo-password'});assert.equal(login.status,200);
 const fresh=await api('/dashboard',undefined,login.token);assert.equal(fresh.data.xp,25);
 console.log('OK: registration, hashed passwords, login/logout, account isolation, origin validation, progress, bookmarks, idempotent XP, pending/approve/reject, admin permissions.');
}finally{await new Promise(resolve=>app.close(resolve));db.close();}
