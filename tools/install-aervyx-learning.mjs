import {existsSync,readFileSync,writeFileSync,copyFileSync,mkdtempSync,mkdirSync} from 'node:fs';
import {join,resolve,relative,dirname} from 'node:path';
import {tmpdir} from 'node:os';
const root=process.cwd(),changes=[];
const assert=(c,m)=>{if(!c)throw Error(m);};
function replace(s,a,b){assert(s.indexOf(a)>=0&&s.indexOf(a)===s.lastIndexOf(a),'Unexpected project structure: '+a.slice(0,92));return s.replace(a,b);}
function edit(file,marker,fn){
 const p=resolve(root,file);assert(existsSync(p),'Missing '+file+'. Install the profile/progress update first.');
 const before=readFileSync(p,'utf8');if(before.includes(marker)){console.log('Already integrated: '+file);return;}
 const next=fn(before);assert(next.includes(marker)&&next!==before,'Could not integrate '+file);changes.push({p,next});
}
try{
 assert(existsSync(join(root,'angular.json'))&&existsSync(join(root,'server/aervyx-learning.mjs')),'Extract the archive and run from the project root.');
 edit('server/aeronix-server.mjs','import {initLearningSchema,createLearningApi,recordLearningEvent,unlockLearningAwards}',s=>{
  s="import {initLearningSchema,createLearningApi,recordLearningEvent,unlockLearningAwards} from './aervyx-learning.mjs';\n"+s;
  s=replace(s,'import {initProfileSchema,createProfileApi}', 'import {initProfileSchema,createProfileApi,loadLessonCatalog}');
  s=replace(s,' initProfileSchema(db);',' initProfileSchema(db);\n initLearningSchema(db);');
  s=replace(s,' const handleProfile=createProfileApi({db,staticRoot,reply,json,check,rate,requireUser});',' const learningCatalog=loadLessonCatalog(staticRoot);\n const handleLearning=createLearningApi({db,catalog:learningCatalog,reply,check,requireUser});\n const handleProfile=createProfileApi({db,staticRoot,reply,json,check,rate,requireUser});');
  s=replace(s,'  if(await handleProfile(req,res,path))return;','  if(handleLearning(req,res,path))return;\n  if(await handleProfile(req,res,path))return;');
  s=replace(s,"   const correct=b.choice===q.correct;if(correct)db.prepare('INSERT OR IGNORE INTO answers VALUES(?,?)').run(u.id,q.id);",`   const correct=b.choice===q.correct;
   if(correct){
    db.exec('BEGIN');
    try{
     const result=db.prepare('INSERT OR IGNORE INTO answers VALUES(?,?)').run(u.id,q.id);
     if(result.changes===1){
      recordLearningEvent(db,u.id,'quiz',q.id);
      unlockLearningAwards(db,u.id,learningCatalog);
     }
     db.exec('COMMIT');
    }catch(e){db.exec('ROLLBACK');throw e;}
   }`);
  return s;
 });
 edit('server/aervyx-profile.mjs','import {recordLearningEvent,unlockLearningAwards}',s=>{
  s="import {recordLearningEvent,unlockLearningAwards} from './aervyx-learning.mjs';\n"+s;
  s=replace(s,"    addActivity(u,b.field==='done'?(b.value?'done':'undone'):(b.value?'bookmarked':'unbookmarked'),b.courseId,b.lessonId);",`    addActivity(u,b.field==='done'?(b.value?'done':'undone'):(b.value?'bookmarked':'unbookmarked'),b.courseId,b.lessonId);
    if(b.value){
     recordLearningEvent(db,u.id,b.field,b.courseId+':'+b.lessonId);
     unlockLearningAwards(db,u.id,catalog);
    }`);
  return s;
 });
 edit('src/app/aeronix-account/aeronix-account.component.ts','import {AervyxLearningStatsComponent}',s=>{
  s="import {AervyxLearningStatsComponent} from '../aervyx-learning/learning-stats.component';\n"+s;
  return replace(s,'imports:[RouterLink,AervyxProfilePanelComponent]','imports:[RouterLink,AervyxProfilePanelComponent,AervyxLearningStatsComponent]');
 });
 edit('src/app/aeronix-account/aeronix-account.component.html','<app-aervyx-learning-stats',s=>{
  s=replace(s,'<p class="accent">{{achievement()}}</p>','<p class="accent">Учасник AERVYX</p>');
  const old='<article class="panel"><h2>Досягнення</h2><div class="badges">@for(a of achievements();track a){<span>{{a}}</span>}@empty{<p class="muted">Поки немає досягнень.</p>}</div></article>';
  return replace(s,old,'<app-aervyx-learning-stats></app-aervyx-learning-stats>');
 });
 if(!changes.length){console.log('Already installed.');process.exit(0);}
 const backup=mkdtempSync(join(tmpdir(),'aervyx-learning-backup-'));
 for(const {p} of changes){const dest=join(backup,relative(root,p));mkdirSync(dirname(dest),{recursive:true});copyFileSync(p,dest);}
 try{for(const {p,next} of changes)writeFileSync(p,next,'utf8');}
 catch(e){for(const {p} of changes)copyFileSync(join(backup,relative(root,p)),p);throw e;}
 console.log('Integrated '+changes.length+' files. Backup: '+backup);
 console.log('Run node tools/verify-aervyx-learning.mjs, then npm run build.');
}catch(e){console.error(e.message);console.error('Send this error if the project structure differs.');process.exitCode=1;}
