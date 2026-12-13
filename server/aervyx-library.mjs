import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
export function initLibrarySchema(db){
 db.exec(`CREATE TABLE IF NOT EXISTS favorite_pages(
 account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 path TEXT NOT NULL,saved_at INTEGER NOT NULL,PRIMARY KEY(account_id,path)
 );`);
}
export function readAllowedPages(staticRoot){
 try{
  const data=JSON.parse(readFileSync(resolve(staticRoot,'data/academy/aervyx-search-pages.json'),'utf8'));
  if(!Array.isArray(data)||data.length>300)return new Set();
  return new Set(data.filter(x=>x&&typeof x.path==='string'&&/^\/(?:[a-z0-9-]{1,80})?$/.test(x.path)&&!['/admin','/search'].includes(x.path)&&typeof x.title==='string').map(x=>x.path));
 }catch{return new Set();}
}
export function createLibraryApi({db,staticRoot,requireUser,reply,json,rate,check}){
 const allowed=readAllowedPages(staticRoot);
 const read=u=>({available:allowed.size>0,items:db.prepare('SELECT path,saved_at AS savedAt FROM favorite_pages WHERE account_id=? ORDER BY saved_at DESC').all(u.id).filter(r=>allowed.has(r.path))});
 return async(req,res,path)=>{
  if(path!=='/library-pages')return false;
  check(req.method==='GET'||req.method==='POST',405,'Метод недоступний.');
  const u=requireUser(req);
  if(req.method==='POST'){
   rate('library:'+u.id,100,60_000);
   const body=await json(req);
   check(typeof body.path==='string'&&allowed.has(body.path)&&typeof body.saved==='boolean',400,'Сторінка не знайдена.');
   if(body.saved)db.prepare('INSERT OR IGNORE INTO favorite_pages(account_id,path,saved_at) VALUES(?,?,?)').run(u.id,body.path,Date.now());
   else db.prepare('DELETE FROM favorite_pages WHERE account_id=? AND path=?').run(u.id,body.path);
  }
  reply(res,200,read(u));return true;
 };
}
