import {firebaseCore,cloudAuth,owner,admin,who,ref,list,read,put,drop,versioned,setMember,guard,asText,safeId,validId,CloudError,CloudRow,doc,collection,getDocFromServer,getDocsFromServer,setDoc,deleteDoc,query,where,limit,runTransaction,writeBatch} from './firebase-core';
type Lesson={courseId:string;lessonId:string;courseTitle:string;title:string};
type Catalog={available:boolean;items:Lesson[]};
let catalogPromise:Promise<Catalog>|undefined;
let publicData:Promise<{modules:CloudRow[];questions:CloudRow[]}>|undefined;
async function jsonAsset(path:string){const r=await fetch(new URL(path,document.baseURI));if(!r.ok)throw Error('Навчальні дані недоступні.');return r.json();}
async function catalog(){return catalogPromise??=(async()=>{
 try{
  const index=await jsonAsset('data/academy/courses.json') as {id:string}[];
  const courses=await Promise.all(index.map(x=>jsonAsset('data/academy/courses/'+x.id+'.json')));
  const items:Lesson[]=courses.flatMap(c=>c.lessons.map((l:CloudRow)=>({courseId:c.id,lessonId:l['id'],courseTitle:c.title,title:l['title']})));
  return{available:items.length>0,items};
 }catch{return{available:false,items:[]};}
 })();}
async function education(): Promise<{modules:CloudRow[];questions:CloudRow[]}>{return publicData??=jsonAsset('aervyx-cloud-education.json');}
const dayKey=(d:number)=>new Date(d).toISOString().slice(0,10);
const goodDay=(v:unknown)=>typeof v==='string'&&/^20\d\d-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&dayKey(Date.parse(v))===v;
const key=(c:string,l:string)=>c+':'+l;
const sortBy=(a:CloudRow,b:CloudRow)=>Number(b['updated']??b['created']??0)-Number(a['updated']??a['created']??0);
async function lessonData(uid:string){
 const [cat,rows]=await Promise.all([catalog(),list(uid,'lessons',3000)]);
 const records=new Map(rows.map(r=>[key(r['courseId'],r['lessonId']),r]));
 return {available:cat.available,lessons:cat.items.map(l=>{const r=records.get(key(l.courseId,l.lessonId));return {...l,done:!!r?.['done'],bookmarked:!!r?.['bookmarked'],updated:r?.['updated']??null};})};
}
async function profile(uid:string){
 const [s,p,h]=await Promise.all([lessonData(uid),getDocFromServer(await ref(uid)),list(uid,'activity',100)]);
 return {...s,profile:{displayName:p.data()?.['displayName']??'Користувач',avatar:p.data()?.['avatar']??'mint',created:p.data()?.['created']??Date.now()},history:h.sort(sortBy).slice(0,30).map(r=>({...r,id:Number(r['at']),title:s.lessons.find(l=>l.courseId===r['courseId']&&l.lessonId===r['lessonId'])?.title??null})),last:s.lessons.filter(l=>l.updated!==null).sort((a,b)=>b.updated-a.updated)[0]??null};
}
async function dashboard(u:Awaited<ReturnType<typeof owner>>){
 const [d,m,a]=await Promise.all([education(),list(u.uid,'modules'),list(u.uid,'answers')]);
 const passed=d.questions.filter(q=>a.some(r=>r['id']===q['id'])).map(q=>q['id']);
 return {user:await who(u),modules:d.modules.map(v=>({...v,done:!!m.find(r=>r['id']===v['id'])?.['done'],bookmarked:!!m.find(r=>r['id']===v['id'])?.['bookmarked']})),passed,xp:passed.length*25,questions:d.questions.map(({id,title,options})=>({id,title,options}))};
}
async function stats(uid:string){
 const [d,educationData,answers,events,oldAwards]=await Promise.all([lessonData(uid),education(),list(uid,'answers'),list(uid,'events',500),list(uid,'awards')]);
 const readCount=d.lessons.filter(l=>l.done).length,bookmarks=d.lessons.filter(l=>l.bookmarked).length,right=educationData.questions.filter(q=>answers.some(a=>a['id']===q['id'])).length,xp=right*25;
 const metrics=[['first-read','Перший крок',1,readCount],['five-read','Цікавість',5,readCount],['ten-read','Регулярність',10,readCount],['half-read','Половина шляху',Math.ceil(d.lessons.length/2),readCount],['all-read','Вивчив каталог',d.lessons.length,readCount],['first-bookmark','Моя бібліотека',1,bookmarks],['five-bookmarks','Колекція знань',5,bookmarks],['first-answer','Перша відповідь',1,right],['half-quiz','Уважний учень',Math.ceil(educationData.questions.length/2),right],['all-quiz','Фінал теорії',educationData.questions.length,right]] as const;
 const awards=metrics.map(([id,name,goal,current])=>({id,name,goal,current,description:'Теоретичний прогрес',icon:'book',available:goal>0,earnedAt:oldAwards.find(a=>a['id']===id)?.['earnedAt']??(goal>0&&current>=goal?Date.now():null)}));
 const days=Array.from({length:7},(_,i)=>{const date=dayKey(Date.now()-(6-i)*86400000);const n=(kind:string)=>events.filter(x=>x['day']===date&&x['kind']===kind).length;return{date,read:n('done'),bookmarks:n('bookmarked'),quiz:n('quiz')};});
 const tiers=[0,25,50,100,150,200],labels=['Початківець','Дослідник','Знавець','Аналітик','Ерудит','Фіналіст'];const i=tiers.reduce((last, n, index) => n <= xp ? index : last, 0);
 return {read:readCount,bookmarks,right,xp,questions:educationData.questions.length,lessons:d.lessons.length,available:d.available,level:{number:i+1,name:labels[i],base:tiers[i],next:tiers[i+1]??null,nextName:labels[i+1]??null},days,awards,activeDays:days.filter(x=>x.read+x.bookmarks+x.quiz>0).length};
}
async function notes(uid:string,q=''){
 const [cat,n,f]=await Promise.all([catalog(),list(uid,'notes',100),list(uid,'folders',30)]);
 const title=(n:CloudRow)=>cat.items.find(i=>i.courseId===n['courseId']&&i.lessonId===n['lessonId'])?.title??null;
 return{folders:f,notes:n.filter(x=>(x['title']+' '+x['body']).toLowerCase().includes(q.toLowerCase())).sort(sortBy).map(x=>{const{body,...rest}=x;return {...rest,preview:body.slice(0,160),lessonTitle:title(x)};}),total:n.length,catalogAvailable:cat.available};
}
async function noteView(uid:string,id:string){const n=await read(uid,'notes',id);if(!n)throw new CloudError(404,'Нотатку не знайдено.');const cat=await catalog();return{...n,lessonTitle:cat.items.find(l=>l.courseId===n['courseId']&&l.lessonId===n['lessonId'])?.title??null};}
async function noteFields(uid:string,b:CloudRow){
 const title=asText(b['title'],120),body=b['body'],folderId=b['folderId']??null,courseId=b['courseId']??null,lessonId=b['lessonId']??null;
 guard(title.length>0&&typeof body==='string'&&body.length<=5000,400,'Перевірте поля запису.');
 if(folderId)guard(await read(uid,'folders',folderId),400,'Папку не знайдено.');
 if(courseId||lessonId)guard((await catalog()).items.some(l=>l.courseId===courseId&&l.lessonId===lessonId),400,'Урок не знайдено.');
 return {title,body,folderId,courseId,lessonId};
}
async function publicFeedback(){
 const {db}=await firebaseCore();const s=await getDocsFromServer(query(collection(db,'feedbackPublic'),limit(100)));return s.docs.map(d=>({...d.data(),id:d.id}));
}
async function feedback(uid:string,all=false){
 const {db}=await firebaseCore();const c=collection(db,'feedbackPending');const s=await getDocsFromServer(all?query(c,limit(200)):query(c,where('uid','==',uid),limit(20)));return s.docs.map(d=>({...d.data(),id:d.id}));
}
export async function firebaseApi(pathWithQuery:string,body?:unknown):Promise<unknown>{
 const [path,qs='']=pathWithQuery.split('?'),params=new URLSearchParams(qs),b=(body??{}) as CloudRow;
 if(['/me','/logout','/login','/register','/cloud/reset','/cloud/verify','/security/password'].includes(path))return cloudAuth(path,b);
 if(path==='/study/feedback')return publicFeedback();
 // The former article workflow remains archived until it is migrated and reviewed.
 if(path==='/articles'&&body===undefined)return{articles:[]};
 const u=await owner(),uid=u.uid;
 switch(path){
  case '/dashboard':return dashboard(u);
  case '/profile-details':
   if(body!==undefined){const name=asText(b['displayName'],40);guard(name.length>=2&&['mint','blue','amber','rose'].includes(b['avatar']),400,'Перевірте ім’я.');await setMember(u,name,b['avatar']);}
   return profile(uid);
  case '/lesson-progress':
   if(body!==undefined){
    const c=b['courseId'],l=b['lessonId'],f=b['field'];guard((await catalog()).items.some(x=>x.courseId===c&&x.lessonId===l)&&['done','bookmarked'].includes(f)&&typeof b['value']==='boolean',400,'Урок не знайдено.');
    const id=key(c,l),r=await ref(uid,'lessons',id),{db}=await firebaseCore(),now=Date.now();
    await runTransaction(db,async tx=>{const old=(await tx.get(r)).data()??{};tx.set(r,{courseId:c,lessonId:l,done:!!old['done'],bookmarked:!!old['bookmarked'],[f]:b['value'],updated:now});});
    if(b['value'])await put(uid,'events',dayKey(now)+':'+f+':'+id,{day:dayKey(now),kind:f,item:id,at:now});
   }
   return lessonData(uid);
  case '/progress':
   guard((await education()).modules.some(m=>m['id']===b['id'])&&typeof b['done']==='boolean'&&typeof b['bookmarked']==='boolean',400,'Модуль не знайдено.');await put(uid,'modules',b['id'],{done:b['done'],bookmarked:b['bookmarked']});return dashboard(u);
  case '/quiz':{
   const q=(await education()).questions.find(q=>q['id']===b['id']);guard(q,400,'Питання не знайдено.');const correct=q!['correct']===b['choice'];
   if(correct){const old=await read(uid,'answers',b['id']);if(!old){await put(uid,'answers',b['id'],{choice:b['choice']});const now=Date.now();await put(uid,'events',dayKey(now)+':quiz:'+b['id'],{day:dayKey(now),kind:'quiz',item:b['id'],at:now});}}
   return {correct,explanation:q!['explain'],dashboard:await dashboard(u)};
  }
  case '/learning-stats':return stats(uid);
  case '/library-pages':{
   const index=await jsonAsset('data/academy/aervyx-search-pages.json') as CloudRow[];const allowed=new Set(index.map(x=>x['path']).filter(x=>!['/admin','/search'].includes(x)));
   if(body!==undefined){guard(allowed.has(b['path'])&&typeof b['saved']==='boolean',400,'Сторінку не знайдено.');const id=safeId(b['path']);if(b['saved'])await put(uid,'pages',id,{path:b['path'],savedAt:Date.now()});else await drop(uid,'pages',id);}
   return{available:true,items:(await list(uid,'pages',300)).filter(x=>allowed.has(x['path'])).sort((a,z)=>z['savedAt']-a['savedAt'])};
  }
  case '/notes':return notes(uid,params.get('q')??'');
  case '/notes/item':return noteView(uid,params.get('id')??'');
  case '/notes/create':{guard((await list(uid,'notes',100)).length<100,409,'Досягнуто ліміту записів.');const id=crypto.randomUUID(),f=await noteFields(uid,b),now=Date.now();await put(uid,'notes',id,{...f,version:1,created:now,updated:now});return noteView(uid,id);}
  case '/notes/save':await versioned(uid,'notes',b['id'],b['version'],{...await noteFields(uid,b),updated:Date.now()});return noteView(uid,b['id']);
  case '/notes/delete':await versioned(uid,'notes',b['id'],b['version'],null);return{ok:true};
  case '/notes/folder-create':case '/notes/folder-rename':{
   const name=asText(b['name'],60),folders=await list(uid,'folders',30),id=path.endsWith('create')?crypto.randomUUID():b['id'];guard(name.length&&folders.every(f=>f['id']===id||f['name'].toLowerCase()!==name.toLowerCase()),409,'Перевірте назву папки.');
   if(path.endsWith('create')){guard(folders.length<30,409,'Досягнуто ліміту записів.');await put(uid,'folders',id,{name,created:Date.now()});}else{guard(await read(uid,'folders',id),404,'Папку не знайдено.');await put(uid,'folders',id,{name},true);}return notes(uid);
  }
  case '/notes/folder-delete':{
   const {db}=await firebaseCore(),batch=writeBatch(db);for(const n of (await list(uid,'notes',100)).filter(x=>x['folderId']===b['id']))batch.update(await ref(uid,'notes',n['id']),{folderId:null,version:n['version']+1,updated:Date.now()});batch.delete(await ref(uid,'folders',b['id']));await batch.commit();return notes(uid);
  }
  case '/notes/export':return{format:'AERVYX-notes-v1',exportedAt:Date.now(),folders:await list(uid,'folders',30),notes:await list(uid,'notes',100)};
  case '/study/cards':return list(uid,'cards',100);
  case '/study/card-review':{
   const terms=await jsonAsset('aervyx-study-terms.json') as CloudRow[];guard(terms.some(t=>t['id']===b['id'])&&['learned','repeat'].includes(b['state']),400,'Невідомий термін.');await put(uid,'cards',b['id'],{state:b['state'],due:Date.now()+86400000*(b['state']==='learned'?7:1)});return list(uid,'cards',100);
  }
  case '/study/planner':return list(uid,'entries',200);
  case '/study/entry-save':{
   guard(goodDay(b['day'])&&['task','journal'].includes(b['kind'])&&asText(b['title'],100)&&typeof b['text']==='string'&&b['text'].length<=1000&&Number.isInteger(b['minutes'])&&b['minutes']>=0&&b['minutes']<=1440&&typeof b['done']==='boolean',400,'Перевірте поля запису.');
   const f={day:b['day'],kind:b['kind'],title:asText(b['title'],100),text:b['text'],minutes:b['minutes'],done:+b['done']};
   if(b['id'])await versioned(uid,'entries',b['id'],b['version'],f);else {guard((await list(uid,'entries',200)).length<200,409,'Досягнуто ліміту записів.');await put(uid,'entries',crypto.randomUUID(),{...f,version:1});}return list(uid,'entries',200);
  }
  case '/study/entry-delete':await versioned(uid,'entries',b['id'],b['version'],null);return list(uid,'entries',200);
  case '/study/preferences':return await read(uid,'preferences','reminders')??{tasks:1,cards:1};
  case '/study/preferences-save':guard(typeof b['tasks']==='boolean'&&typeof b['cards']==='boolean',400,'Некоректний запис.');await put(uid,'preferences','reminders',{tasks:+b['tasks'],cards:+b['cards']});return{tasks:+b['tasks'],cards:+b['cards']};
  case '/study/overview':{
   const p=await read(uid,'preferences','reminders')??{tasks:1,cards:1},day=params.get('day');guard(goodDay(day),400,'Некоректна дата.');const [e,c]=await Promise.all([list(uid,'entries',200),list(uid,'cards',100)]);return{tasks:p['tasks']?e.filter(x=>x['kind']==='task'&&!x['done']&&x['day']<=day!).length:0,cards:p['cards']?c.filter(x=>x['due']<=Date.now()).length:0};
  }
  case '/study/my-feedback':return feedback(uid);
  case '/study/admin-feedback':await admin();return feedback(uid,true);
  case '/study/feedback-submit':{
   const text=asText(b['text'],1000);guard(text&&Number.isInteger(b['rating'])&&b['rating']>=1&&b['rating']<=5&&typeof b['consent']==='boolean',400,'Перевірте поля запису.');guard((await feedback(uid)).length<20,409,'Досягнуто ліміту записів.');
   const {db}=await firebaseCore();await setDoc(doc(db,'feedbackPending',crypto.randomUUID()),{uid,text,rating:b['rating'],consent:+b['consent'],status:'pending',version:1,created:Date.now(),author:(await who(u)).displayName});return feedback(uid);
  }
  case '/study/feedback-delete':case '/study/admin-review':{
   if(path.includes('admin'))await admin();
   const {db}=await firebaseCore(),id=b['id'];guard(validId(id),400,'Некоректний запис.');const pending=doc(db,'feedbackPending',id),pub=doc(db,'feedbackPublic',id);
   await runTransaction(db,async tx=>{const s=await tx.get(pending),f=s.data();guard(f&&f['version']===b['version'],409,'Запис змінено.');
    if(path.endsWith('delete')){guard(f!['uid']===uid,403,'Доступ обмежено.');tx.delete(pending);tx.delete(pub);}
    else{guard(b['status']==='rejected'||(b['status']==='approved'&&f!['consent']===1),400,'Публікація без згоди заборонена.');tx.update(pending,{status:b['status'],version:f!['version']+1});if(b['status']==='approved')tx.set(pub,{text:f!['text'],rating:f!['rating'],author:f!['author'],created:f!['created']});else tx.delete(pub);}
   });return feedback(uid,path.includes('admin'));
  }
  case '/inbox':{const items=await list(uid,'notifications',50);return{items,unread:items.filter(x=>x['readAt']==null).length};}
  case '/inbox/read':{const n=await list(uid,'notifications',50);for(const x of n.filter(x=>b['all']===true||x['id']===b['id']))await put(uid,'notifications',x['id'],{readAt:Date.now()},true);return{items:await list(uid,'notifications',50),unread:(await list(uid,'notifications',50)).filter(x=>x['readAt']==null).length};}
  case '/cloud/archive':return{format:'AERVYX-legacy-archive-v1',articles:await list(uid,'articleArchive',100),drafts:await list(uid,'draftArchive',20),feedback:await list(uid,'feedbackArchive',20)};
  case '/my-articles':return{articles:await list(uid,'articleArchive',100)};
  case '/drafts':return{drafts:await list(uid,'draftArchive',20)};
  default:throw new CloudError(501,'Цей розділ ще не перенесено до Firebase.');
 }
}
