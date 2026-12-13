import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {openDb,createApp} from '../server/aeronix-server.mjs';
import {percentage,levelProgress,dayTotal,activeDayCount,chartScale,unlocked,chartDate} from '../src/app/aervyx-dashboard/dashboard-model.ts';

assert.equal(percentage(12,42),29);
assert.equal(percentage(0,0),null);
assert.equal(percentage(100,10),100);
assert.equal(percentage(-10,100),0);
assert.equal(levelProgress({xp:50,level:{base:25,next:75}}),50);
assert.equal(levelProgress({xp:200,level:{base:200,next:null}}),100);
const rows=[{date:'2026-12-07',read:1,bookmarks:2,quiz:3},{date:'2026-12-08',read:0,bookmarks:0,quiz:0}];
assert.equal(dayTotal(rows[0]),6);assert.equal(activeDayCount(rows),1);assert.equal(chartScale(rows),6);assert.equal(chartScale([]),1);
assert.equal(unlocked([{earnedAt:0},{earnedAt:null}]).length,1);
assert.equal(chartDate('2026-12-07','en'),'Mon');

const root=readFileSync('src/app/app.routes.ts','utf8');
assert(root.includes("path: 'dashboard'")&&root.indexOf("path: 'dashboard'")<root.indexOf("path: '**'"));
assert(readFileSync('src/app/aervyx-localization/language-picker.component.ts','utf8').includes('routerLink="/dashboard"'));
assert(readFileSync('src/app/aeronix-account/aeronix-account.component.html','utf8').includes('routerLink="/dashboard"'));
assert(JSON.parse(readFileSync('src/data/academy/aervyx-search-pages.json','utf8')).some(x=>x.path==='/dashboard'));
const dictionary=new Map(readFileSync('src/app/aervyx-localization/translations.tsv','utf8').trim().split(/\r?\n/).filter(x=>x.trim()).map(x=>{const r=x.split('\t');return [r[0],r.slice(1)];}));
const html=readFileSync('src/app/aervyx-dashboard/dashboard.component.html','utf8');
for(const match of html.matchAll(/'([^'\n]+)'\s*\|\s*aervyxT/g))assert(dictionary.get(match[1])?.length===5,'Missing translation: '+match[1]);
const extra=readFileSync('src/app/aervyx-dashboard/dashboard-translations.tsv','utf8').trim().split(/\r?\n/).map(s=>s.split('\t'));
for(const r of extra)assert(dictionary.has(r[0]),'Unmerged translation: '+r[0]);
const dir=mkdtempSync(join(tmpdir(),'aervyx-dashboard-test-'));
mkdirSync(join(dir,'data/academy/courses'),{recursive:true});
writeFileSync(join(dir,'data/academy/courses.json'),JSON.stringify([{id:'general',title:'Sample course'}]));
writeFileSync(join(dir,'data/academy/courses/general.json'),JSON.stringify({id:'general',title:'Sample course',lessons:[{id:'one',title:'Sample lesson'},{id:'two',title:'Second lesson'}]}));
writeFileSync(join(dir,'data/academy/aervyx-search-pages.json'),JSON.stringify([{path:'/contact',title:'Contact'},{path:'/dashboard',title:'Dashboard'}]));
const port=18794,base='http://127.0.0.1:'+port;
let db,app;
async function api(path,body,token=''){
 const headers={Connection:'close',...(token?{Cookie:token}:{})};
 if(body!==undefined){headers.Origin=base;headers['Content-Type']='application/json';}
 const r=await fetch(base+'/api/aeronix'+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body)});
 return {status:r.status,data:await r.json(),token:r.headers.get('set-cookie')?.split(';')[0]||''};
}
try{
 db=openDb(join(dir,'temp.sqlite'));app=createApp({db,staticRoot:dir,port});app.listen(port,'127.0.0.1');await once(app,'listening');
 assert.equal((await api('/me')).data.user,null);
 assert.equal((await api('/learning-stats')).status,401);
 const a=await api('/register',{displayName:'Sample A',email:'dash-a@example.test',password:'dashboard-test-password-A'});
 const b=await api('/register',{displayName:'Sample B',email:'dash-b@example.test',password:'dashboard-test-password-B'});
 assert.equal(a.status,200);assert.equal(b.status,200);
 for(const field of ['done','bookmarked'])assert.equal((await api('/lesson-progress',{courseId:'general',lessonId:'one',field,value:true},a.token)).status,200);
 await api('/library-pages',{path:'/contact',saved:true},a.token);
 const [profile,stats,pages]=await Promise.all([api('/profile-details',undefined,a.token),api('/learning-stats',undefined,a.token),api('/library-pages',undefined,a.token)]);
 assert.equal(profile.data.last.lessonId,'one');
 assert.equal(stats.data.read,1);assert.equal(stats.data.lessons,2);assert.equal(percentage(stats.data.read,stats.data.lessons),50);
 assert.equal(stats.data.bookmarks,1);assert.equal(stats.data.xp,0);assert.equal(stats.data.level.number,1);
 assert.equal(activeDayCount(stats.data.days),1);assert.equal(stats.data.days.length,7);
 assert.equal(pages.data.items[0].path,'/contact');assert(unlocked(stats.data.awards).length>=1);
 const otherStats=await api('/learning-stats',undefined,b.token);assert.equal(otherStats.data.read,0);assert.equal(otherStats.data.bookmarks,0);assert.equal(activeDayCount(otherStats.data.days),0);
 assert.equal((await api('/profile-details',undefined,b.token)).data.last,null);
 assert.equal((await api('/library-pages',undefined,b.token)).data.items.length,0);
 await api('/logout',{},a.token);assert.equal((await api('/profile-details',undefined,a.token)).status,401);
 console.log('OK: dashboard metrics, 7-day chart, six-language labels, routes, actual saved progress, no mock data, guest access and per-account isolation.');
}finally{
 if(app)await new Promise(r=>app.close(r));
 if(db)db.close();
 rmSync(dir,{recursive:true,force:true});
}
