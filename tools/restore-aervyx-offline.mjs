// Run only after stopping the server AND its scheduled task.
// Requires explicit --apply; preserves previous database and sidecars.
import {DatabaseSync} from 'node:sqlite';
import {resolve,dirname,basename,join,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {existsSync,lstatSync,mkdirSync,copyFileSync,renameSync,rmSync,constants} from 'node:fs';
import {randomUUID} from 'node:crypto';
import net from 'node:net';
import {verifySnapshot} from '../server/aervyx-backups.mjs';
const privateDir=resolve(dirname(fileURLToPath(import.meta.url)),'../server/private');
async function assertOffline(){
 const port=Number(process.env.AERONIX_PORT||8787);
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid server port');
 await new Promise((ok,fail)=>{
  const c=net.connect({host:'127.0.0.1',port});
  c.setTimeout(2000);
  c.once('connect',()=>{c.destroy();fail(Error('Server port is open. Stop the server first.'));});
  c.once('error',e=>{c.destroy();e.code==='ECONNREFUSED'?ok():fail(Error('Unable to verify server is stopped.'));});
  c.once('timeout',()=>{c.destroy();fail(Error('Unable to verify server is stopped.'));});
 });
}
let incoming=null,archive=null,moved=[];
try{
 const arg=process.argv[2];
 if(!arg)throw Error('Pass full prepared database path from prepare-aervyx-restore.mjs.');
 const source=resolve(arg),rel=relative(privateDir,source),parts=rel.split(sep);
 if(parts.length!==2||!/^restore-[a-f0-9-]{36}$/.test(parts[0])||basename(source)!=='academy.sqlite'||!existsSync(source)||!lstatSync(source).isFile()||!lstatSync(dirname(source)).isDirectory()||lstatSync(dirname(source)).isSymbolicLink())throw Error('Use a prepared restore file under server/private/restore-.../academy.sqlite.');
 verifySnapshot(source);
 const d=new DatabaseSync(source,{readOnly:true});
 try{
  for(const t of ['sessions','session_details','recovery_keys'])if(d.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(t)&&d.prepare('SELECT count(*) n FROM '+t).get().n!==0)throw Error('Prepared file contains active credentials; prepare again.');
 }finally{d.close();}
 await assertOffline();
 if(!process.argv.includes('--apply')){
  console.log('Verified restore candidate. Live files untouched. Stop scheduled task; rerun with --apply only if you accept losing changes after the backup.');
 }else{
  const suffix=randomUUID();
  archive=join(privateDir,'before-restore-'+suffix);
  mkdirSync(archive,{mode:0o700});
  incoming=join(privateDir,'incoming-'+suffix+'.sqlite');
  copyFileSync(source,incoming,constants.COPYFILE_EXCL);verifySnapshot(incoming);
  await assertOffline();
  for(const name of ['academy.sqlite','academy.sqlite-wal','academy.sqlite-shm']){
   const path=join(privateDir,name);if(existsSync(path)){renameSync(path,join(archive,name));moved.push(name);}
  }
  renameSync(incoming,join(privateDir,'academy.sqlite'));incoming=null;
  console.log('Recovery database installed. Previous database files preserved: '+archive);
  console.log('All users must sign in with password valid at snapshot time and create new recovery codes.');
 }
}catch(e){
 console.error(e.message);process.exitCode=1;
 if(archive){
  // Restore displaced originals if the activation did not complete; never overwrite files.
  for(const name of moved.reverse()){
   try{const dest=join(privateDir,name);if(!existsSync(dest))renameSync(join(archive,name),dest);else console.error('Original retained in '+archive);}
   catch{console.error('Original retained in '+archive);}
  }
 }
}finally{
 if(incoming)try{rmSync(incoming,{force:true});}catch{}
}
