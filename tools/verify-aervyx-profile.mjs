import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {createApp,openDb} from '../server/aeronix-server.mjs';
const root=mkdtempSync(join(tmpdir(),'aervyx-profile-test-'));
mkdirSync(join(root,'data/academy/courses'),{recursive:true});
writeFileSync(join(root,'data/academy/courses.json'),JSON.stringify([{id:'general'}]));
writeFileSync(join(root,'data/academy/courses/general.json'),JSON.stringify({id:'general',title:'General course',lessons:[{id:'one',title:'Lesson one'},{id:'two',title:'Lesson two'}]}));
const dbFile=join(root,'test.sqlite');
const port=18789,base='http://127.0.0.1:'+port;
let db,app;
async function start(){db=openDb(dbFile);app=createApp({db,staticRoot:root,port});app.listen(port,'127.0.0.1');await once(app,'listening');}
async function stop(){if(app){await new Promise(r=>app.close(r));app=null;}if(db){db.close();db=null;}}
const api=async(path,body,token='',origin=base)=>{
 const headers={'Connection':'close',...(token?{Cookie:token}:{})};
 if(body!==undefined){headers['Content-Type']='application/json';headers.Origin=origin;}
 const r=await fetch(base+'/api/aeronix'+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body)});
 return {status:r.status,data:await r.json(),token:r.headers.get('set-cookie')?.split(';')[0]||''};
};
try{
 await start();
 assert.equal((await api('/profile-details')).status,401);
 assert.equal((await api('/lesson-progress')).status,401);
 const a=await api('/register',{displayName:'User one',email:'a@example.test',password:'test-password-long-one'});
 const b=await api('/register',{displayName:'User two',email:'b@example.test',password:'test-password-long-two'});
 assert.equal(a.status,200);assert.equal(b.status,200);
 const first=await api('/profile-details',undefined,a.token);assert.equal(first.data.lessons.length,2);
 assert.equal(first.data.profile.avatar,'mint');
 assert.equal((await api('/profile-details',{displayName:'X',avatar:'bad'},a.token)).status,400);
 assert.equal((await api('/profile-details',{displayName:'New name',avatar:'blue'},a.token,'https://other.example')).status,403);
 const profile=await api('/profile-details',{displayName:'New name',avatar:'blue',role:'admin'},a.token);
 assert.equal(profile.data.profile.displayName,'New name');assert.equal(profile.data.profile.avatar,'blue');
 assert.equal((await api('/me',undefined,a.token)).data.user.role,'member');
 assert.equal((await api('/me',undefined,a.token)).data.user.displayName,'New name');
 const mark=(field,value,lessonId='one')=>api('/lesson-progress',{courseId:'general',lessonId,field,value},a.token);
 assert.equal((await mark('done',true,'not-listed')).status,400);
 assert.equal((await mark('done',true)).data.lessons[0].done,true);
 assert.equal((await mark('bookmarked',true)).data.lessons[0].bookmarked,true);
 assert.equal((await mark('done',true)).data.lessons[0].bookmarked,true);
 const aDetails=await api('/profile-details',undefined,a.token);
 assert.equal(aDetails.data.history.length,3);assert.equal(aDetails.data.last.lessonId,'one');
 assert.equal((await api('/profile-details',undefined,b.token)).data.history.length,0);
 assert.equal((await api('/lesson-progress',undefined,b.token)).data.lessons[0].done,false);
 assert.equal((await api('/dashboard',undefined,a.token)).data.xp,0);
 await stop();await start();
 const persisted=await api('/profile-details',undefined,a.token);
 assert.equal(persisted.data.profile.avatar,'blue');assert.equal(persisted.data.lessons[0].done,true);
 assert.equal(persisted.data.lessons[0].bookmarked,true);
 assert.equal((await mark('done',false)).data.lessons[0].done,false);
 assert.equal((await api('/logout',{},a.token)).status,200);
 assert.equal((await api('/profile-details',undefined,a.token)).status,401);
 console.log('OK: profile, avatar, lesson catalog, progress, bookmarks, history, no XP on reading, per-account isolation, origin check, persistence and logout.');
}finally{await stop();rmSync(root,{recursive:true,force:true});}
