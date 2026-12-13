import {randomUUID} from 'node:crypto';
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v);
const idOk=v=>typeof v==='string'&&/^[a-z0-9-]{1,80}$/.test(v);
const clean=v=>typeof v==='string'?v.trim():'';
const normalize=v=>v.normalize('NFKC').toLocaleLowerCase('uk').replace(/[’‘ʼ`']/g,'').trim();
const MAX_NOTES=100,MAX_FOLDERS=30;
export function initNotesSchema(db){
 db.exec(`
 CREATE TABLE IF NOT EXISTS aervyx_note_folders(
  id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  name TEXT NOT NULL, created INTEGER NOT NULL
 );
 CREATE TABLE IF NOT EXISTS aervyx_notes(
  id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  folder_id TEXT REFERENCES aervyx_note_folders(id) ON DELETE SET NULL,
  course_id TEXT, lesson_id TEXT, title TEXT NOT NULL, body TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL, updated INTEGER NOT NULL,
  CHECK((course_id IS NULL AND lesson_id IS NULL) OR (course_id IS NOT NULL AND lesson_id IS NOT NULL))
 );
 CREATE INDEX IF NOT EXISTS aervyx_notes_owner ON aervyx_notes(account_id,updated DESC);
 CREATE INDEX IF NOT EXISTS aervyx_note_folders_owner ON aervyx_note_folders(account_id);
 `);
}
function transaction(db,fn){
 db.exec('BEGIN IMMEDIATE');
 try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}
}
export function createNotesApi({db,catalog,reply,json,check,rate,requireUser}){
 const known=new Map(catalog.items.map(i=>[i.courseId+':'+i.lessonId,i]));
 const folders=u=>db.prepare('SELECT id,name,created FROM aervyx_note_folders WHERE account_id=? ORDER BY name COLLATE NOCASE, id').all(u.id);
 const rows=u=>db.prepare('SELECT id,folder_id,course_id,lesson_id,title,body,version,created,updated FROM aervyx_notes WHERE account_id=? ORDER BY updated DESC,id').all(u.id);
 const item=(u,id)=>{
  check(uuid(id),400,'Некоректний запис.');
  const row=db.prepare('SELECT id,folder_id,course_id,lesson_id,title,body,version,created,updated FROM aervyx_notes WHERE account_id=? AND id=?').get(u.id,id);
  check(row,404,'Нотатку не знайдено.');
  return row;
 };
 const view=(r,full=false)=>{
  const lesson=known.get(r.course_id+':'+r.lesson_id);
  return {id:r.id,folderId:r.folder_id,courseId:r.course_id,lessonId:r.lesson_id,lessonTitle:lesson?.title??null,title:r.title,version:r.version,created:r.created,updated:r.updated,...(full?{body:r.body}:{preview:r.body.slice(0,160)})};
 };
 const folder=(u,id)=>{
  check(uuid(id),400,'Некоректна папка.');
  const r=db.prepare('SELECT id,name,created FROM aervyx_note_folders WHERE account_id=? AND id=?').get(u.id,id);
  check(r,404,'Папку не знайдено.');return r;
 };
 function fields(u,b,previous=null){
  const title=clean(b.title),body=b.body;
  check(title.length>=1&&title.length<=120&&!/[\u0000-\u001f\u007f]/.test(title),400,'Назва: 1–120 символів.');
  check(typeof body==='string'&&body.length<=5000&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(body),400,'Текст: до 5000 символів.');
  const folderId=b.folderId===null?null:folder(u,b.folderId).id;
  const c=b.courseId,l=b.lessonId;
  if(c!==null||l!==null){
   check(idOk(c)&&idOk(l),400,'Некоректне посилання на урок.');
   check(known.has(c+':'+l)||(previous&&previous.course_id===c&&previous.lesson_id===l),400,'Урок не знайдено.');
  }
  return {title,body,folderId,courseId:c,lessonId:l};
 }
 function folderName(u,b,exclude=null){
  const name=clean(b.name);
  check(name.length>=1&&name.length<=60&&!/[\u0000-\u001f\u007f]/.test(name),400,'Назва папки: 1–60 символів.');
  check(!folders(u).some(f=>f.id!==exclude&&normalize(f.name)===normalize(name)),409,'Папка з такою назвою вже існує.');return name;
 }
 function listing(u,q){
  check(typeof q==='string'&&q.length<=120,400,'Завеликий пошуковий запит.');
  const terms=normalize(q).split(/\s+/).filter(Boolean);
  const list=rows(u).filter(r=>{
   const hay=normalize(r.title+' '+r.body);return terms.every(t=>hay.includes(t));
  }).map(r=>view(r));
  return {folders:folders(u),notes:list,total:db.prepare('SELECT count(*) n FROM aervyx_notes WHERE account_id=?').get(u.id).n,catalogAvailable:catalog.available};
 }
 return async function handleNotes(req,res,path){
  const allowed=['/notes','/notes/item','/notes/create','/notes/save','/notes/delete','/notes/folder-create','/notes/folder-rename','/notes/folder-delete','/notes/export'];
  if(!allowed.includes(path))return false;
  const u=requireUser(req);
  if(req.method==='GET'){
   rate('notes-read:'+u.id,180,60_000);
   const params=new URL(req.url,'http://localhost').searchParams;
   if(path==='/notes'){reply(res,200,listing(u,params.get('q')||''));return true;}
   if(path==='/notes/item'){reply(res,200,view(item(u,params.get('id')),true));return true;}
   if(path==='/notes/export'){
    rate('notes-export:'+u.id,10,3600_000);
    reply(res,200,{format:'AERVYX-notes-v1',exportedAt:Date.now(),folders:folders(u),notes:rows(u).map(r=>view(r,true))});return true;
   }
  }
  check(req.method==='POST'&&!['/notes','/notes/item','/notes/export'].includes(path),405,'Метод недоступний.');
  rate('notes-write:'+u.id,120,60_000);
  const b=await json(req);const fresh=requireUser(req);check(fresh.id===u.id,401,'Сеанс завершено.');
  if(path==='/notes/create'){
   const f=fields(u,b),id=randomUUID(),now=Date.now();
   transaction(db,()=>{
    check(db.prepare('SELECT count(*) n FROM aervyx_notes WHERE account_id=?').get(u.id).n<MAX_NOTES,409,'Досягнуто ліміту 100 нотаток.');
    db.prepare('INSERT INTO aervyx_notes(id,account_id,folder_id,course_id,lesson_id,title,body,version,created,updated) VALUES(?,?,?,?,?,?,?,1,?,?)').run(id,u.id,f.folderId,f.courseId,f.lessonId,f.title,f.body,now,now);
   });
   reply(res,201,view(item(u,id),true));return true;
  }
  if(path==='/notes/save'||path==='/notes/delete'){
   const prev=item(u,b.id);
   check(Number.isSafeInteger(b.version)&&b.version>=1&&prev.version===b.version,409,'Нотатку змінено на іншому пристрої.');
   if(path==='/notes/delete'){
    const result=db.prepare('DELETE FROM aervyx_notes WHERE account_id=? AND id=? AND version=?').run(u.id,b.id,b.version);
    check(result.changes===1,409,'Нотатку змінено на іншому пристрої.');
    reply(res,200,{ok:true});return true;
   }
   const f=fields(u,b,prev);
   const result=db.prepare('UPDATE aervyx_notes SET folder_id=?,course_id=?,lesson_id=?,title=?,body=?,version=version+1,updated=? WHERE account_id=? AND id=? AND version=?').run(f.folderId,f.courseId,f.lessonId,f.title,f.body,Date.now(),u.id,b.id,b.version);
   check(result.changes===1,409,'Нотатку змінено на іншому пристрої.');
   reply(res,200,view(item(u,b.id),true));return true;
  }
  if(path==='/notes/folder-create'){
   const name=folderName(u,b);
   check(folders(u).length<MAX_FOLDERS,409,'Досягнуто ліміту 30 папок.');
   db.prepare('INSERT INTO aervyx_note_folders VALUES(?,?,?,?)').run(randomUUID(),u.id,name,Date.now());
  }else if(path==='/notes/folder-rename'){
   const f=folder(u,b.id),name=folderName(u,b,f.id);
   db.prepare('UPDATE aervyx_note_folders SET name=? WHERE account_id=? AND id=?').run(name,u.id,f.id);
  }else if(path==='/notes/folder-delete'){
   const f=folder(u,b.id);
   transaction(db,()=>{
    db.prepare('UPDATE aervyx_notes SET folder_id=NULL,version=version+1,updated=? WHERE account_id=? AND folder_id=?').run(Date.now(),u.id,f.id);
    db.prepare('DELETE FROM aervyx_note_folders WHERE account_id=? AND id=?').run(u.id,f.id);
   });
  }
  reply(res,200,listing(u,''));return true;
 };
}
