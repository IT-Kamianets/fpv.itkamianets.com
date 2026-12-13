import {backup,DatabaseSync} from 'node:sqlite';
import {mkdirSync,readdirSync,statSync,renameSync,rmSync,readFileSync,writeFileSync,chmodSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';

export const backupName=/^academy-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z-[a-f0-9]{8}\.sqlite$/;
const DAY=24*60*60*1000;
const codes=new Set(['backup_failed','request_error','prune_failed']);
export function verifySnapshot(file){
 const d=new DatabaseSync(file,{readOnly:true});
 try{
  const result=d.prepare('PRAGMA quick_check').all();
  if(result.length!==1||Object.values(result[0])[0]!=='ok')throw Error('SQLite verification failed');
  if(!d.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='accounts'").get())throw Error('Unknown database');
 }finally{d.close();}
}
export function createBackupManager({db,dir,keep=14}){
 mkdirSync(dir,{recursive:true,mode:0o700});
 const log=join(dir,'events.json');
 let busy=false,timer,current=null,errors=[];
 try{
  if(existsSync(log)){
   const raw=JSON.parse(readFileSync(log,'utf8'));
   if(Array.isArray(raw))errors=raw.filter(x=>codes.has(x?.code)&&Number.isFinite(x?.at)).slice(-100).map(x=>({code:x.code,at:x.at}));
  }
 }catch{}
 function record(code){
  if(!codes.has(code))return;
  errors.push({at:Date.now(),code});errors=errors.slice(-100);
  // No addresses, request contents, emails, tokens or raw error strings.
  try{writeFileSync(log,JSON.stringify(errors),{mode:0o600});}catch{console.error('AERVYX: could not persist diagnostics');}
 }
 function files(){
  return readdirSync(dir,{withFileTypes:true}).filter(e=>e.isFile()&&backupName.test(e.name)).map(e=>{
   const s=statSync(join(dir,e.name));return {name:e.name,bytes:s.size,created:s.mtimeMs};
  }).sort((a,b)=>b.created-a.created||b.name.localeCompare(a.name));
 }
 function status(){
  let list=[];try{list=files();}catch{}
  return {enabled:true,busy,files:list.slice(0,100),errors:errors.slice().reverse()};
 }
 async function create(){
  if(current)return current;
  busy=true;
  current=(async()=>{
   const name='academy-'+new Date().toISOString().replaceAll(':','-').replace('.','-')+'-'+randomUUID().slice(0,8)+'.sqlite';
   const tmp=join(dir,name+'.partial'),dest=join(dir,name);
   try{
    // SQLite online backup preserves a consistent snapshot, including committed WAL changes.
    await backup(db,tmp);
    chmodSync(tmp,0o600);
    verifySnapshot(tmp);
    renameSync(tmp,dest);
    try{for(const f of files().slice(keep))rmSync(join(dir,f.name));}catch{record('prune_failed');}
    return name;
   }catch(e){try{rmSync(tmp,{force:true});}catch{}record('backup_failed');throw e;}
   finally{busy=false;current=null;}
  })();
  return current;
 }
 function checkDue(){
  try{const latest=files()[0];if(!latest||Date.now()-latest.created>=DAY)void create().catch(()=>{});}
  catch{record('backup_failed');}
 }
 function start(){if(timer)return;checkDue();timer=setInterval(checkDue,60*60*1000);timer.unref();}
 function stop(){clearInterval(timer);timer=null;}
 return {create,status,record,start,stop};
}
