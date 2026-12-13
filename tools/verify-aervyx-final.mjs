import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,rmSync,copyFileSync,mkdirSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {openDb,createApp} from '../server/aeronix-server.mjs';
const stage=Number(process.argv[2]||3);assert([1,2,3].includes(stage));
const dir=mkdtempSync(join(tmpdir(),'aervyx-final-test-')),file=join(dir,'temp.sqlite');
copyFileSync('src/assets/aervyx-study-terms.json',join(dir,'aervyx-study-terms.json'));
const terms=JSON.parse(readFileSync(join(dir,'aervyx-study-terms.json'),'utf8'));assert.equal(terms.length,30);assert.equal(new Set(terms.map(t=>t.id)).size,30);
mkdirSync(join(dir,'data/academy/courses'),{recursive:true});writeFileSync(join(dir,'data/academy/courses.json'),'[]');
writeFileSync(join(dir,'data/academy/aervyx-search-pages.json'),'[]');
const port=18796,base='http://127.0.0.1:'+port;let app,db;
async function start(){db=openDb(file);app=createApp({db,staticRoot:dir,port});app.listen(port,'127.0.0.1');await once(app,'listening');}
async function stop(){if(app){await new Promise(r=>app.close(r));app=null;}if(db){db.close();db=null;}}
async function api(path,body,token='',origin=base){
 const headers={Connection:'close',...(token?{Cookie:token}:{})};
 if(body!==undefined){headers.Origin=origin;headers['Content-Type']='application/json';}
 const r=await fetch(base+'/api/aeronix'+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body)});
 return {status:r.status,data:await r.json(),token:r.headers.get('set-cookie')?.split(';')[0]||''};
}
const routes=readFileSync('src/app/app.routes.ts','utf8'),hub=readFileSync('src/app/aeronix-hub/aeronix-hub.data.ts','utf8');
const pages=JSON.parse(readFileSync('src/data/academy/aervyx-search-pages.json','utf8'));
for(const p of ['glossary',...(stage>=2?['planner','feedback']:[]),...(stage>=3?['release']:[])]){assert(routes.includes("path: '"+p+"'"));assert(hub.includes("path:'/"+p+"'"));assert(pages.some(x=>x.path==='/'+p));}
const dict=new Map(readFileSync('src/app/aervyx-localization/translations.tsv','utf8').trim().split(/\r?\n/).map(l=>{const a=l.split('\t');return [a[0],a.slice(1)];}));
for(const m of readFileSync('src/app/aervyx-final/study.component.html','utf8').matchAll(/'([^'\n]+)'\s*\|\s*aervyxT/g))assert.equal(dict.get(m[1])?.length,5,'Missing translation '+m[1]);
try{
 await start();
 assert.equal((await api('/study/cards')).status,401);
 const a=await api('/register',{displayName:'Sample A',email:'final-a@example.test',password:'final-test-password-one'});
 const b=await api('/register',{displayName:'Sample B',email:'final-b@example.test',password:'final-test-password-two'});
 assert.equal(a.status,200);assert.equal(b.status,200);const token=a.token,other=b.token;
 db.prepare("UPDATE accounts SET role='admin' WHERE id=?").run(b.data.user.id);
 const id=terms[0].id;
 assert.equal((await api('/study/card-review',{id:'unknown',state:'repeat'},token)).status,400);
 assert.equal((await api('/study/card-review',{id,state:'repeat'},token,'https://other.example')).status,403);
 const c=await api('/study/card-review',{id,state:'learned'},token);assert.equal(c.status,200);assert.equal(c.data[0].state,'learned');assert(c.data[0].due>Date.now());
 assert.equal((await api('/study/cards',undefined,other)).data.length,0);
 if(stage>=2){
  const e={day:'2026-12-13',kind:'task',title:'Test entry',text:'Private',minutes:15,done:false};
  assert.equal((await api('/study/entry-save',{...e,day:'2026-02-30'},token)).status,400);
  const list=await api('/study/entry-save',e,token);assert.equal(list.status,200);const entry=list.data[0];
  assert.equal((await api('/study/planner',undefined,other)).data.length,0);
  assert.equal((await api('/study/entry-save',{...e,id:entry.id,version:1},other)).status,404);
  assert.equal((await api('/study/overview?day=2026-12-14',undefined,token)).data.tasks,1);
  assert.equal((await api('/study/preferences-save',{tasks:false,cards:true},token)).status,200);
  assert.equal((await api('/study/overview?day=2026-12-14',undefined,token)).data.tasks,0);
  assert.equal((await api('/study/entry-save',{...e,id:entry.id,version:1,done:true},token)).data[0].version,2);
  assert.equal((await api('/study/entry-delete',{id:entry.id,version:1},token)).status,409);
  const f=await api('/study/feedback-submit',{text:'Good interface',rating:4,consent:true},token);assert.equal(f.status,200);const fid=f.data[0].id;
  assert.equal((await api('/study/feedback')).data.length,0);
  assert.equal((await api('/study/admin-feedback',undefined,token)).status,403);
  assert.equal((await api('/study/admin-review',{id:fid,version:1,status:'approved'},token)).status,403);
  assert.equal((await api('/study/admin-review',{id:fid,version:1,status:'approved'},other)).status,200);
  const pub=(await api('/study/feedback')).data;assert.equal(pub.length,1);assert.equal(pub[0].author,'Sample A');assert(!Object.hasOwn(pub[0],'account_id'));
  const privateF=await api('/study/feedback-submit',{text:'Private suggestion',rating:3,consent:false},token);const pid=privateF.data.find(x=>x.id!==fid).id;
  assert.equal((await api('/study/admin-review',{id:pid,version:1,status:'approved'},other)).status,400);
  assert.equal((await api('/study/feedback-delete',{id:fid,version:2},other)).status,409);
  await stop();await start();
  assert.equal((await api('/study/planner',undefined,token)).data[0].done,1);
  assert.equal((await api('/study/preferences',undefined,token)).data.tasks,0);
  assert.equal((await api('/study/feedback')).data.length,1);
  assert.equal((await api('/study/admin-review',{id:fid,version:2,status:'rejected'},other)).status,200);
  assert.equal((await api('/study/feedback')).data.length,0);
 }
 assert.equal((await api('/study/cards',undefined,token)).data[0].state,'learned');
 if(stage>=3){
  const offline=readFileSync('src/assets/aervyx-offline/index.html','utf8');
  assert.equal((offline.match(/<article>/g)||[]).length,30);assert(!/<script[^>]+src=|fetch\(|https?:\/\//.test(offline));
  assert.equal(JSON.parse(readFileSync('src/assets/aervyx-release.json','utf8')).version,'1.0.0-rc.1');
 }
 console.log('OK: stages 1–'+stage+', 30 terms, authentication, account isolation, validation, persistence, translations'+(stage>=2?', planner, preferences, consent and moderation':'')+(stage>=3?', standalone offline HTML and release manifest':'')+'. Run npm run build in your real Angular project.');
}finally{await stop();rmSync(dir,{recursive:true,force:true});}
