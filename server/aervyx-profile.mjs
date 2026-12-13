import {recordLearningEvent,unlockLearningAwards} from './aervyx-learning.mjs';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const idOk=v=>typeof v==='string'&&/^[a-z0-9-]{1,80}$/.test(v);
const colors=['mint','blue','amber','rose'];
const key=(c,l)=>c+':'+l;
export function initProfileSchema(db){
 db.exec(`
 CREATE TABLE IF NOT EXISTS profile_settings(account_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE, avatar TEXT NOT NULL DEFAULT 'mint' CHECK(avatar IN ('mint','blue','amber','rose')));
 CREATE TABLE IF NOT EXISTS lesson_progress(account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, course_id TEXT NOT NULL, lesson_id TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0 CHECK(done IN (0,1)), bookmarked INTEGER NOT NULL DEFAULT 0 CHECK(bookmarked IN (0,1)), updated INTEGER NOT NULL, PRIMARY KEY(account_id,course_id,lesson_id));
 CREATE TABLE IF NOT EXISTS profile_activity(id INTEGER PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, kind TEXT NOT NULL, course_id TEXT, lesson_id TEXT, at INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS profile_activity_account ON profile_activity(account_id,id DESC);
 `);
}
// Read the same locally built, trusted JSON catalog used by the Angular lesson view.
export function loadLessonCatalog(staticRoot){
 let index;
 try{index=JSON.parse(readFileSync(resolve(staticRoot,'data/academy/courses.json'),'utf8'));}
 catch{return {available:false,items:[]};}
 if(!Array.isArray(index)||index.length>300)return {available:false,items:[]};
 const items=[],seen=new Set();
 try{
  for(const entry of index){
   if(!idOk(entry.id))throw Error('Invalid course ID');
   const d=JSON.parse(readFileSync(resolve(staticRoot,'data/academy/courses',entry.id+'.json'),'utf8'));
   if(d.id!==entry.id||typeof d.title!=='string'||!Array.isArray(d.lessons)||d.lessons.length>1000)throw Error('Invalid course');
   for(const l of d.lessons){
    if(!idOk(l.id)||typeof l.title!=='string'||seen.has(key(d.id,l.id)))throw Error('Invalid lesson');
    seen.add(key(d.id,l.id));items.push({courseId:d.id,lessonId:l.id,courseTitle:d.title.slice(0,200),title:l.title.slice(0,200)});
    if(items.length>3000)throw Error('Catalog too large');
   }
  }
 }catch{return {available:false,items:[]};}
 return {available:items.length>0,items};
}
export function createProfileApi({db,staticRoot,reply,json,check,rate,requireUser}){
 const catalog=loadLessonCatalog(staticRoot);
 const known=new Map(catalog.items.map(i=>[key(i.courseId,i.lessonId),i]));
 const profile=u=>({displayName:u.display_name,avatar:db.prepare('SELECT avatar FROM profile_settings WHERE account_id=?').get(u.id)?.avatar||'mint',created:u.created});
 const addActivity=(u,kind,c=null,l=null)=>{
  db.prepare('INSERT INTO profile_activity(account_id,kind,course_id,lesson_id,at) VALUES(?,?,?,?,?)').run(u.id,kind,c,l,Date.now());
  db.prepare('DELETE FROM profile_activity WHERE account_id=? AND id NOT IN (SELECT id FROM profile_activity WHERE account_id=? ORDER BY id DESC LIMIT 100)').run(u.id,u.id);
 };
 const data=u=>{
  const records=db.prepare('SELECT course_id AS courseId,lesson_id AS lessonId,done,bookmarked,updated FROM lesson_progress WHERE account_id=?').all(u.id);
  const map=new Map(records.map(r=>[key(r.courseId,r.lessonId),r]));
  const lessons=catalog.items.map(i=>{const r=map.get(key(i.courseId,i.lessonId));return {...i,done:!!r?.done,bookmarked:!!r?.bookmarked,updated:r?.updated??null};});
  return {available:catalog.available,lessons};
 };
 const detail=u=>{
  const d=data(u);
  const history=db.prepare('SELECT id,kind,course_id AS courseId,lesson_id AS lessonId,at FROM profile_activity WHERE account_id=? ORDER BY id DESC LIMIT 30').all(u.id).map(r=>({...r,title:known.get(key(r.courseId,r.lessonId))?.title||null}));
  const last=d.lessons.filter(l=>l.updated!==null).sort((a,b)=>b.updated-a.updated)[0]||null;
  return {...d,profile:profile(u),history,last};
 };
 return async(req,res,path)=>{
  if(!['/profile-details','/lesson-progress'].includes(path))return false;
  check(req.method==='GET'||req.method==='POST',405,'Метод недоступний.');
  const u=requireUser(req);
  if(req.method==='GET'){reply(res,200,path==='/profile-details'?detail(u):data(u));return true;}
  rate('profile:'+u.id,120,60_000);
  const b=await json(req);
  if(path==='/profile-details'){
   const name=typeof b.displayName==='string'?b.displayName.trim():'';
   check(name.length>=2&&name.length<=40&&!/[\u0000-\u001f\u007f]/.test(name)&&colors.includes(b.avatar),400,'Перевір імʼя та колір аватарки.');
   db.exec('BEGIN');
   try{
    const previous=profile(u);
    db.prepare('UPDATE accounts SET display_name=? WHERE id=?').run(name,u.id);
    db.prepare('INSERT INTO profile_settings(account_id,avatar) VALUES(?,?) ON CONFLICT(account_id) DO UPDATE SET avatar=excluded.avatar').run(u.id,b.avatar);
    if(previous.displayName!==name||previous.avatar!==b.avatar)addActivity(u,'profile');
    db.exec('COMMIT');
   }catch(e){db.exec('ROLLBACK');throw e;}
   reply(res,200,detail({...u,display_name:name}));return true;
  }
  check(idOk(b.courseId)&&idOk(b.lessonId)&&known.has(key(b.courseId,b.lessonId))&&['done','bookmarked'].includes(b.field)&&typeof b.value==='boolean',400,'Урок або позначка не знайдені.');
  const prev=db.prepare('SELECT done,bookmarked FROM lesson_progress WHERE account_id=? AND course_id=? AND lesson_id=?').get(u.id,b.courseId,b.lessonId);
  const done=b.field==='done'?Number(b.value):Number(prev?.done||0);
  const marked=b.field==='bookmarked'?Number(b.value):Number(prev?.bookmarked||0);
  if(!!prev?.[b.field]!==b.value){
   db.exec('BEGIN');
   try{
    db.prepare('INSERT INTO lesson_progress(account_id,course_id,lesson_id,done,bookmarked,updated) VALUES(?,?,?,?,?,?) ON CONFLICT(account_id,course_id,lesson_id) DO UPDATE SET done=excluded.done,bookmarked=excluded.bookmarked,updated=excluded.updated').run(u.id,b.courseId,b.lessonId,done,marked,Date.now());
    addActivity(u,b.field==='done'?(b.value?'done':'undone'):(b.value?'bookmarked':'unbookmarked'),b.courseId,b.lessonId);
    if(b.value){
     recordLearningEvent(db,u.id,b.field,b.courseId+':'+b.lessonId);
     unlockLearningAwards(db,u.id,catalog);
    }
    db.exec('COMMIT');
   }catch(e){db.exec('ROLLBACK');throw e;}
  }
  reply(res,200,data(u));return true;
 };
}
