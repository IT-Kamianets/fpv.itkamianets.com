import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {openDb,createApp} from '../server/aeronix-server.mjs';
import {normalize,searchItems} from '../src/app/aervyx-search/search-index.ts';
const sample=[
 {id:'page:/contact',kind:'page',title:"Зв'язок з автором",subtitle:'Розділ',path:'/contact'},
 {id:'lesson:general:one',kind:'lesson',title:'Навчальний матеріал',subtitle:'Загальна освіта',path:'/',courseId:'general',lessonId:'one'}
];
assert.equal(normalize('ЗВ’ЯЗОК'),'звязок');
assert.deepEqual(searchItems(sample,'зв’язок').map(x=>x.id),['page:/contact']);
assert.equal(searchItems(sample,'освіта','lesson').length,1);
assert.equal(searchItems(sample,'неіснуючий').length,0);
assert.equal(searchItems(sample,'','page').length,1);
const dir=mkdtempSync(join(tmpdir(),'aervyx-search-test-'));
mkdirSync(join(dir,'data/academy/courses'),{recursive:true});
writeFileSync(join(dir,'data/academy/aervyx-search-pages.json'),JSON.stringify([{path:'/',title:'Home'},{path:'/contact',title:'Contact'},{path:'/admin',title:'Private'}]));
writeFileSync(join(dir,'data/academy/courses.json'),JSON.stringify([{id:'general'}]));
writeFileSync(join(dir,'data/academy/courses/general.json'),JSON.stringify({id:'general',title:'General course',lessons:[{id:'one',title:'Lesson one'}]}));
const port=18792,base='http://127.0.0.1:'+port,file=join(dir,'test.sqlite');
let app,db;
async function start(){db=openDb(file);app=createApp({db,staticRoot:dir,port});app.listen(port,'127.0.0.1');await once(app,'listening');}
async function stop(){if(app){await new Promise(r=>app.close(r));app=null;}if(db){db.close();db=null;}}
async function api(path,body,token='',origin=base){
 const headers={Connection:'close',...(token?{Cookie:token}:{})};
 if(body!==undefined){headers.Origin=origin;headers['Content-Type']='application/json';}
 const r=await fetch(base+'/api/aeronix'+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body)});
 return {status:r.status,data:await r.json(),token:r.headers.get('set-cookie')?.split(';')[0]||''};
}
try{
 await start();
 assert.equal((await api('/library-pages')).status,401);
 const a=await api('/register',{displayName:'Member one',email:'one@example.test',password:'test-safe-password-one'});
 const b=await api('/register',{displayName:'Member two',email:'two@example.test',password:'test-safe-password-two'});
 assert.equal(a.status,200);assert.equal(b.status,200);
 const save=(path,saved,token=a.token)=>api('/library-pages',{path,saved},token);
 assert.equal((await save('/admin',true)).status,400);
 assert.equal((await save('https://example.test',true)).status,400);
 assert.equal((await api('/library-pages',{path:'/contact',saved:true},a.token,'https://other.example')).status,403);
 assert.equal((await save('/contact',true)).status,200);
 assert.equal((await save('/contact',true)).data.items.length,1);
 assert.equal((await api('/library-pages',undefined,b.token)).data.items.length,0);
 assert.equal((await save('/contact',false,b.token)).data.items.length,0);
 await api('/lesson-progress',{courseId:'general',lessonId:'one',field:'bookmarked',value:true},a.token);
 assert.equal((await api('/lesson-progress',undefined,a.token)).data.lessons[0].bookmarked,true);
 await stop();await start();
 assert.equal((await api('/library-pages',undefined,a.token)).data.items[0].path,'/contact');
 assert.equal((await api('/lesson-progress',undefined,a.token)).data.lessons[0].bookmarked,true);
 assert.equal((await save('/contact',false)).data.items.length,0);
 assert.equal((await api('/lesson-progress',undefined,a.token)).data.lessons[0].bookmarked,true);
 console.log('OK: search normalization, title filters, page allowlist, per-account favorites, existing lesson bookmarks, restart and origin protection.');
}finally{await stop();rmSync(dir,{recursive:true,force:true});}
