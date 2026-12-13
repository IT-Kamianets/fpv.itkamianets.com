// Run only on the owner's PC, against a private copy of SQLite. Never print credentials.
import {DatabaseSync} from 'node:sqlite';
import {existsSync,readFileSync,realpathSync} from 'node:fs';
import {resolve,relative,isAbsolute} from 'node:path';
import {randomBytes} from 'node:crypto';
const [fileArg,project,applyArg]=process.argv.slice(2);
if(!fileArg||!project||!['--dry-run','--apply'].includes(applyArg)){console.error('Usage: node tools/migrate-aervyx-firebase.mjs <sqlite-file> <project-id> --dry-run|--apply');process.exit(1);}
const config=JSON.parse(readFileSync(resolve('src/assets/aervyx-firebase.json'),'utf8'));
if(applyArg==='--apply'&&config.firebase.projectId!==project)throw Error('Project does not match the configured Firebase project.');
if(!existsSync(fileArg))throw Error('SQLite file not found.');
const db=new DatabaseSync(fileArg,{readOnly:true});
const all=(table,uid)=>db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(table)?db.prepare('SELECT * FROM '+table+(uid?' WHERE account_id=?':'')).all(...(uid?[uid]:[])):[];
const users=all('accounts'),idOk=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(s),safeId=s=>encodeURIComponent(s).replace(/%/g,'~'), bool=v=>!!v, num=v=>Number(v??0);
const blocked=new Set(all('account_blocks').map(r=>r.account_id));
const answers={q1:1,q2:0,q3:1,q4:2,q5:0,q6:1,q7:2,q8:0};
const tables={
 lesson_progress:['lessons',r=>[r.course_id+':'+r.lesson_id,{courseId:r.course_id,lessonId:r.lesson_id,done:bool(r.done),bookmarked:bool(r.bookmarked),updated:num(r.updated)}]],
 progress:['modules',r=>[r.module_id,{done:bool(r.done),bookmarked:bool(r.bookmarked)}]],
 answers:['answers',r=>[r.question_id,{choice:answers[r.question_id]}]],
 favorite_pages:['pages',r=>[safeId(r.path),{path:r.path,savedAt:num(r.saved_at)}]],
 aervyx_note_folders:['folders',r=>[r.id,{name:r.name,created:num(r.created)}]],
 aervyx_notes:['notes',r=>[r.id,{title:r.title,body:r.body,folderId:r.folder_id,courseId:r.course_id,lessonId:r.lesson_id,version:num(r.version),created:num(r.created),updated:num(r.updated)}]],
 study_cards:['cards',r=>[r.id,{state:r.state,due:num(r.due)}]],
 study_entries:['entries',r=>[r.id,{day:r.day,kind:r.kind,title:r.title,text:r.text,minutes:num(r.minutes),done:num(r.done),version:num(r.version)}]],
 study_preferences:['preferences',r=>['reminders',{tasks:num(r.tasks),cards:num(r.cards)}]],
 profile_activity:['activity',r=>[String(r.id),{kind:r.kind,courseId:r.course_id,lessonId:r.lesson_id,at:num(r.at),updated:num(r.at)}]],
 learning_days:['events',r=>[r.day+':'+r.kind+':'+r.item,{day:r.day,kind:r.kind,item:r.item,at:num(r.at)}]],
 learning_awards:['awards',r=>[r.award_id,{earnedAt:num(r.earned_at)}]],
 notifications:['notifications',r=>[r.id,{title:r.title,body:r.body,created:num(r.created),readAt:r.read_at}]],
 articles:['articleArchive',r=>[r.id,{title:r.title,body:r.body,source:r.source,status:r.status,review:r.review,created:r.created,published:r.published}]],
 article_drafts:['draftArchive',r=>[r.id,{title:r.title,body:r.body,source:r.source,updated:r.updated}]],
 study_feedback:['feedbackArchive',r=>[r.id,{text:r.text,rating:r.rating,consent:r.consent,status:r.status,version:r.version,created:r.created}]]
};
const sourceCounts=Object.fromEntries(Object.keys(tables).map(t=>[t,all(t).length]));
console.log('Plan: '+users.length+' accounts; '+blocked.size+' disabled accounts. Old passwords will be reset by email.');
console.log(sourceCounts);
if(users.some(u=>!idOk(u.id)||typeof u.email!=='string'||!u.email.includes('@')))throw Error('Invalid account in old database.');
if(applyArg==='--dry-run'){db.close();console.log('Dry run only: no Firebase writes.');process.exit(0);}
const credPath=process.env.GOOGLE_APPLICATION_CREDENTIALS;if(!credPath||!existsSync(credPath))throw Error('Set GOOGLE_APPLICATION_CREDENTIALS to the service-account JSON OUTSIDE this project.');
const rel=relative(realpathSync('.'),realpathSync(credPath));if(!rel.startsWith('..')&&!isAbsolute(rel))throw Error('Credentials must be outside the project.');
const credentials=JSON.parse(readFileSync(credPath,'utf8'));if(credentials.project_id!==project)throw Error('Service account project mismatch.');
const {initializeApp,cert}=await import('firebase-admin/app');const {getAuth}=await import('firebase-admin/auth');const {getFirestore}=await import('firebase-admin/firestore');
const app=initializeApp({credential:cert(credentials),projectId:project}),auth=getAuth(app),store=getFirestore(app);
let created=0,skipped=0;
async function createOnly(ref,data){
 try{await ref.create(data);created++;}catch(e){if(e.code===6||e.code==='already-exists'){skipped++;return;}throw e;}
}
async function lookup(fn){try{return await fn();}catch(e){if(e.code==='auth/user-not-found')return null;throw e;}}
try{
 // Prevent merging into unrelated, pre-existing Firebase accounts.
 for(const u of users){
  const byUid=await lookup(()=>auth.getUser(u.id)),byEmail=await lookup(()=>auth.getUserByEmail(u.email));
  if((byUid&&byUid.email?.toLowerCase()!==u.email.toLowerCase())||(byEmail&&byEmail.uid!==u.id))throw Error('Firebase account conflict. Stop and resolve before migration.');
 }
 for(const u of users){
  let existing=await lookup(()=>auth.getUser(u.id));
  if(!existing){
   existing=await auth.createUser({uid:u.id,email:u.email,displayName:u.display_name,emailVerified:false,disabled:blocked.has(u.id),password:randomBytes(32).toString('hex')});
  }
  if(blocked.has(u.id)&&!existing.disabled)await auth.updateUser(u.id,{disabled:true});
  // Preserve admin role only from the old trusted DB; verified email required by rules.
  if(u.role==='admin'&&existing.customClaims?.admin!==true)await auth.setCustomUserClaims(u.id,{...existing.customClaims,admin:true});
  const root=store.collection('members').doc(u.id),settings=all('profile_settings',u.id)[0];
  await createOnly(root,{displayName:u.display_name,avatar:settings?.avatar??'mint',created:num(u.created)});
  for(const [table,[kind,fn]] of Object.entries(tables)){
   for(const row of all(table,u.id)){const [id,value]=fn(row);if(table==='answers'&&value.choice===undefined)continue;await createOnly(root.collection(kind).doc(id),value);}
  }
  // Preserve original review history in the private archive; queue consented feedback for a new review.
  for(const f of all('study_feedback',u.id)){
   await createOnly(store.collection('feedbackPending').doc(f.id),{uid:u.id,text:f.text,rating:num(f.rating),consent:num(f.consent),status:'pending',version:1,created:num(f.created),author:u.display_name});
  }
 }
 console.log('Completed: '+users.length+' accounts, '+created+' documents created, '+skipped+' existing documents preserved.');
 console.log('User sign-in: use password reset email. Old passwords, sessions, reset codes and secret hashes were NOT uploaded.');
}catch(e){console.error('Migration interrupted; retry preserves existing documents. Error code: '+(e.code??e.name??'unknown'));process.exitCode=1;}finally{db.close();}
