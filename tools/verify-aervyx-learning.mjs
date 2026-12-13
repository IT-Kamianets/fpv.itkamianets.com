import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {openDb,createApp} from '../server/aeronix-server.mjs';
const root=mkdtempSync(join(tmpdir(),'aervyx-learning-test-'));
mkdirSync(join(root,'data/academy/courses'),{recursive:true});
writeFileSync(join(root,'data/academy/courses.json'),JSON.stringify([{id:'general'}]));
writeFileSync(join(root,'data/academy/courses/general.json'),JSON.stringify({id:'general',title:'General course',lessons:[{id:'one',title:'Lesson one'},{id:'two',title:'Lesson two'}]}));
const file=join(root,'test.sqlite'),port=18790,base='http://127.0.0.1:'+port;
let db,app;
async function start(){db=openDb(file);app=createApp({db,staticRoot:root,port});app.listen(port,'127.0.0.1');await once(app,'listening');}
async function stop(){if(app){await new Promise(r=>app.close(r));app=null;}if(db){db.close();db=null;}}
async function api(path,body,token='',origin=base){
 const headers={Connection:'close',...(token?{Cookie:token}:{})};
 if(body!==undefined){headers.Origin=origin;headers['Content-Type']='application/json';}
 const r=await fetch(base+'/api/aeronix'+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body)});
 return {status:r.status,data:await r.json(),token:r.headers.get('set-cookie')?.split(';')[0]||''};
}
try{
 await start();
 assert.equal((await api('/learning-stats')).status,401);
 const a=await api('/register',{displayName:'One test',email:'one@example.test',password:'safe-demo-password-one'});
 const b=await api('/register',{displayName:'Two test',email:'two@example.test',password:'safe-demo-password-two'});
 assert.equal(a.status,200);assert.equal(b.status,200);
 const stats=async(token=a.token)=>(await api('/learning-stats',undefined,token)).data;
 const mark=(field,value,lessonId='one')=>api('/lesson-progress',{courseId:'general',lessonId,field,value},a.token);
 let s=await stats();assert.equal(s.xp,0);assert.equal(s.level.number,1);assert.equal(s.days.length,7);assert.equal(s.awards.length,10);
 await mark('done',true);await mark('done',true);await mark('done',false);await mark('done',true);
 await mark('bookmarked',true);
 s=await stats();assert.equal(s.xp,0);assert.equal(s.read,1);assert.equal(s.bookmarks,1);
 assert.equal(s.days.at(-1).read,1);assert.equal(s.days.at(-1).bookmarks,1);assert.equal(s.activeDays,1);
 assert.ok(s.awards.find(x=>x.id==='first-read').earnedAt);
 await mark('done',true,'two');
 await mark('done',false,'one');
 s=await stats();assert.ok(s.awards.find(x=>x.id==='all-read').earnedAt);assert.equal(s.read,1);
 await api('/quiz',{id:'q1',choice:0},a.token);
 assert.equal((await stats()).xp,0);
 await api('/quiz',{id:'q1',choice:1},a.token);await api('/quiz',{id:'q1',choice:1},a.token);
 s=await stats();assert.equal(s.xp,25);assert.equal(s.level.number,2);assert.equal(s.days.at(-1).quiz,1);
 assert.ok(s.awards.find(x=>x.id==='first-answer').earnedAt);
 const other=await stats(b.token);assert.equal(other.xp,0);assert.equal(other.activeDays,0);assert.equal(other.awards.filter(x=>x.earnedAt!==null).length,0);
 // Old correct answers without timestamps are included in XP, not the daily chart.
 db.prepare('INSERT OR IGNORE INTO answers VALUES(?,?)').run(b.data.user.id,'q2');
 const historical=await stats(b.token);assert.equal(historical.xp,25);assert.equal(historical.activeDays,0);
 await stop();await start();
 s=await stats();assert.equal(s.xp,25);assert.equal(s.days.at(-1).quiz,1);assert.ok(s.awards.find(x=>x.id==='all-read').earnedAt);
 await api('/logout',{},a.token);assert.equal((await api('/learning-stats',undefined,a.token)).status,401);
 console.log('OK: six levels, ten awards, permanent unlocks, unique XP & daily events, old answers, account isolation, restart and logout.');
}finally{await stop();rmSync(root,{recursive:true,force:true});}
