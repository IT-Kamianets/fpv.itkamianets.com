import {DatabaseSync,backup} from 'node:sqlite';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdirSync,existsSync,lstatSync,chmodSync,rmSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {backupName,verifySnapshot} from '../server/aervyx-backups.mjs';

const privateDir=resolve(dirname(fileURLToPath(import.meta.url)),'../server/private');
const name=process.argv[2]||'';
let out,db,source,success=false;
try{
 if(!backupName.test(name))throw Error('Use the exact backup filename shown in the admin panel (academy-...sqlite).');
 const file=join(privateDir,'backups',name);
 if(!existsSync(file)||!lstatSync(file).isFile())throw Error('Backup file not found.');
 verifySnapshot(file);
 const dir=join(privateDir,'restore-'+randomUUID());
 mkdirSync(dir,{mode:0o700});out=join(dir,'academy.sqlite');
 source=new DatabaseSync(file,{readOnly:true});
 await backup(source,out);source.close();source=null;
 chmodSync(out,0o600);
 db=new DatabaseSync(out);
 db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=DELETE; BEGIN IMMEDIATE;');
 try{
  // Restoring an older snapshot must not reactivate its old sessions or recovery keys.
  if(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='session_details'").get())db.exec('DELETE FROM session_details');
  db.exec('DELETE FROM sessions');
  if(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='recovery_keys'").get())db.exec('DELETE FROM recovery_keys');
  db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e;}
 db.close();db=null;verifySnapshot(out);success=true;
 console.log('Prepared verified recovery copy: '+out);
 console.log('Live database untouched. Stop the server and follow README-AERVYX-SECURITY.txt before replacing it.');
}catch(e){console.error(e.message);process.exitCode=1;}
finally{
 if(db)db.close();if(source)source.close();
 if(out&&!success)rmSync(dirname(out),{recursive:true,force:true});
}
