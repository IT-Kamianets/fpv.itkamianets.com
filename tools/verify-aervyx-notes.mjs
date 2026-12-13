import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {openDb,createApp} from '../server/aeronix-server.mjs';
import {asDraft,sameDraft,draftPayload,noteText} from '../src/app/aervyx-notes/notes-model.ts';
const draft={title:'Sample',body:'Text',folderId:null,lessonKey:'general:one'};
assert.deepEqual(draftPayload(draft),{title:'Sample',body:'Text',folderId:null,courseId:'general',lessonId:'one'});
assert.equal(sameDraft(draft,{...draft}),true);assert.equal(sameDraft(draft,{...draft,body:'Other'}),false);
assert.equal(noteText(draft),'Sample\n\nText\n');
const dir=mkdtempSync(join(tmpdir(),'aervyx-notes-test-')),file=join(dir,'temp.sqlite');
mkdirSync(join(dir,'data/academy/courses'),{recursive:true});
writeFileSync(join(dir,'data/academy/courses.json'),JSON.stringify([{id:'general',title:'Sample course'}]));
writeFileSync(join(dir,'data/academy/courses/general.json'),JSON.stringify({id:'general',title:'Sample course',lessons:[{id:'one',title:'Sample lesson'}]}));
writeFileSync(join(dir,'data/academy/aervyx-search-pages.json'),JSON.stringify([{path:'/notes',title:'Notes'}]));
const port=18795,base='http://127.0.0.1:'+port;let app,db;
async function start(){db=openDb(file);app=createApp({db,staticRoot:dir,port});app.listen(port,'127.0.0.1');await once(app,'listening');}
async function stop(){if(app){await new Promise(r=>app.close(r));app=null;}if(db){db.close();db=null;}}
async function api(path,body,token='',origin=base){
 const headers={Connection:'close',...(token?{Cookie:token}:{})};
 if(body!==undefined){headers.Origin=origin;headers['Content-Type']='application/json';}
 const r=await fetch(base+'/api/aeronix'+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body)});
 return {status:r.status,data:await r.json(),token:r.headers.get('set-cookie')?.split(';')[0]||''};
}
const read=(id,token)=>api('/notes/item?id='+id,undefined,token);
try{
 await start();
 assert.equal((await api('/notes',undefined)).status,401);
 const a=await api('/register',{displayName:'Sample A',email:'notes-a@example.test',password:'notes-test-password-one'});
 const b=await api('/register',{displayName:'Sample B',email:'notes-b@example.test',password:'notes-test-password-two'});
 assert.equal(a.status,200);assert.equal(b.status,200);
 const token=a.token,other=b.token;
 db.prepare("UPDATE accounts SET role='admin' WHERE id=?").run(b.data.user.id);
 const x=await api('/notes/folder-create',{name:'Навчання'},token);assert.equal(x.status,200);
 const folder=x.data.folders[0].id;
 assert.equal((await api('/notes/folder-create',{name:'НАВЧАННЯ'},token)).status,409);
 assert.equal((await api('/notes/folder-rename',{id:folder,name:'Other'},other)).status,404);
 assert.equal((await api('/notes/create',{...draftPayload(draft),folderId:folder},other)).status,404);
 assert.equal((await api('/notes/create',{...draftPayload(draft),lessonId:'nonexistent'},token)).status,400);
 assert.equal((await api('/notes/create',{...draftPayload(draft),body:'x'.repeat(5001)},token)).status,400);
 assert.equal((await api('/notes/create',draftPayload(draft),token,'https://other.example')).status,403);
 const created=await api('/notes/create',{...draftPayload(draft),title:'Мій запис',body:'Власний конспект <script>plain text</script>',folderId:folder},token);
 assert.equal(created.status,201);const id=created.data.id;
 assert.equal(created.data.version,1);assert.equal(created.data.lessonTitle,'Sample lesson');
 assert.equal(asDraft(created.data).lessonKey,'general:one');
 assert.equal((await read(id,other)).status,404);
 assert.equal((await api('/notes/save',{id,version:1,...draftPayload(draft)},other)).status,404);
 assert.equal((await api('/notes/delete',{id,version:1},other)).status,404);
 assert.equal((await api('/notes',undefined,other)).data.notes.length,0);
 assert.equal((await api('/notes/export',undefined,other)).data.notes.length,0);
 assert.equal((await api('/notes?q='+encodeURIComponent('ВЛАСНИЙ КОНСПЕКТ'),undefined,token)).data.notes.length,1);
 assert.equal((await api('/notes?q=missing',undefined,token)).data.notes.length,0);
 assert(!Object.hasOwn((await api('/notes',undefined,token)).data.notes[0],'body'));
 const changed=await api('/notes/save',{id,version:1,...draftPayload(draft),title:'Updated',body:'New text',folderId:folder},token);
 assert.equal(changed.status,200);assert.equal(changed.data.version,2);
 assert.equal((await api('/notes/save',{id,version:1,...draftPayload(draft)},token)).status,409);
 assert.equal((await read(id,token)).data.body,'New text');
 assert.equal((await api('/notes/folder-rename',{id:folder,name:'Renamed'},token)).status,200);
 assert.equal((await api('/notes/folder-delete',{id:folder},token)).status,200);
 const moved=await read(id,token);assert.equal(moved.data.folderId,null);assert.equal(moved.data.version,3);
 assert.equal((await api('/notes/save',{id,version:2,...draftPayload(draft)},token)).status,409);
 const exp=await api('/notes/export',undefined,token);
 assert.equal(exp.data.notes.length,1);assert.equal(exp.data.notes[0].body,'New text');assert.equal(exp.data.folders.length,0);
 assert.equal((await api('/learning-stats',undefined,token)).data.xp,0);
 assert.equal((await api('/lesson-progress',undefined,token)).data.lessons[0].done,false);
 await stop();await start();
 assert.equal((await read(id,token)).data.body,'New text');
 assert.equal((await api('/notes/delete',{id,version:2},token)).status,409);
 assert.equal((await api('/notes/delete',{id,version:3},token)).status,200);
 assert.equal((await read(id,token)).status,404);
 const dict=new Map(readFileSync('src/app/aervyx-localization/translations.tsv','utf8').trim().split(/\r?\n/).map(l=>{const r=l.split('\t');return [r[0],r.slice(1)];}));
 const html=readFileSync('src/app/aervyx-notes/notes.component.html','utf8');
 for(const m of html.matchAll(/'([^'\n]+)'\s*\|\s*aervyxT/g))assert.equal(dict.get(m[1])?.length,5,'Missing translation '+m[1]);
 assert(readFileSync('src/app/app.routes.ts','utf8').includes("path: 'notes'"));
 assert(readFileSync('src/app/academy-content/academy-content.component.html','utf8').includes('routerLink="/notes"'));
 assert(readFileSync('src/app/aervyx-dashboard/dashboard.component.html','utf8').includes('routerLink="/notes"'));
 console.log('OK: notes/folders, account and admin isolation, Unicode search, valid lesson links, origin guard, size limits, revision conflicts, folder preservation, export, persistence and translations.');
}finally{await stop();rmSync(dir,{recursive:true,force:true});}
