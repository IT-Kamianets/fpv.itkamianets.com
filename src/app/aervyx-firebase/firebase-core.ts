import {initializeApp,getApps} from 'firebase/app';
import {getAuth,setPersistence,browserLocalPersistence,onAuthStateChanged,User,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,sendPasswordResetEmail,sendEmailVerification,updateProfile,EmailAuthProvider,reauthenticateWithCredential,updatePassword} from 'firebase/auth';
import {getFirestore,doc,collection,getDocFromServer,getDocsFromServer,setDoc,deleteDoc,query,limit,where,runTransaction,writeBatch,addDoc,DocumentData} from 'firebase/firestore';
import {backendConfig} from './backend-mode';
let init:Promise<{auth:ReturnType<typeof getAuth>;db:ReturnType<typeof getFirestore>}>|undefined;
export async function firebaseCore(){
 return init??=(async()=>{
  const config=await backendConfig();if(config.mode!=='firebase')throw Error('Firebase ще не активовано.');
  const app=getApps().find(a=>a.name==='aervyx-cloud')??initializeApp(config.firebase,'aervyx-cloud');
  const auth=getAuth(app);await setPersistence(auth,browserLocalPersistence);
  await new Promise<void>((ok,fail)=>{const stop=onAuthStateChanged(auth,()=>{stop();ok();},e=>{stop();fail(e);});});
  return {auth,db:getFirestore(app)};
 })().catch(e=>{init=undefined;throw e;});
}
export class CloudError extends Error{constructor(readonly status:number,message:string){super(message);}}
export const guard=(test:unknown,status:number,message:string)=>{if(!test)throw new CloudError(status,message);};
export const asText=(v:unknown,n:number)=>typeof v==='string'?v.trim().slice(0,n):'';
export const validId=(v:unknown):v is string=>typeof v==='string'&&/^[a-zA-Z0-9_~:-]{1,180}$/.test(v);
export const safeId=(v:string)=>encodeURIComponent(v).replace(/%/g,'~');
export type CloudRow=Record<string,any>;
export async function current(){const {auth}=await firebaseCore();return auth.currentUser;}
export async function who(u:User){
 const {db}=await firebaseCore();const row=await getDocFromServer(doc(db,'members',u.uid));
 const claims=await u.getIdTokenResult();return {id:u.uid,displayName:row.data()?.['displayName']??u.displayName??'Користувач',role:claims.claims['admin']===true&&u.emailVerified?'admin' as const:'member' as const};
}
export async function owner(){const u=await current();if(!u)throw new CloudError(401,'Спочатку увійди.');return u;}
export async function admin(){const u=await owner();guard((await who(u)).role==='admin',403,'Лише адміністратор.');return u;}
export async function ref(uid:string,kind?:string,id?:string){const {db}=await firebaseCore();return kind&&id?doc(db,'members',uid,kind,id):doc(db,'members',uid);}
export async function list(uid:string,kind:string,max=500):Promise<CloudRow[]>{
 const {db}=await firebaseCore();const s=await getDocsFromServer(query(collection(db,'members',uid,kind),limit(max)));
 return s.docs.map(d=>({...d.data(),id:d.id}));
}
export async function read(uid:string,kind:string,id:string):Promise<CloudRow|null>{guard(validId(id),400,'Некоректний запис.');const s=await getDocFromServer(await ref(uid,kind,id));return s.exists()?{...s.data(),id:s.id}:null;}
export async function put(uid:string,kind:string,id:string,data:DocumentData,merge=false){guard(validId(id),400,'Некоректний запис.');const d={...data};delete d['id'];await setDoc(await ref(uid,kind,id),d,{merge});}
export async function drop(uid:string,kind:string,id:string){guard(validId(id),400,'Некоректний запис.');await deleteDoc(await ref(uid,kind,id));}
export async function versioned(uid:string,kind:string,id:string,version:number,fields:DocumentData|null){
 guard(validId(id),400,'Некоректний запис.');const {db}=await firebaseCore(),r=await ref(uid,kind,id);
 await runTransaction(db,async t=>{const s=await t.get(r);guard(s.exists(),404,'Запис не знайдено.');guard(s.data()?.['version']===version,409,'Запис змінено. Оновіть сторінку.');if(fields===null)t.delete(r);else t.update(r,{...fields,version:version+1});});
}
export async function setMember(u:User,name:string,avatar='mint',creating=false){const r=await ref(u.uid);if(creating){const s=await getDocFromServer(r);if(s.exists())return;await setDoc(r,{displayName:name,avatar,created:Date.now()});}else await setDoc(r,{displayName:name,avatar},{merge:true});}
export async function cloudAuth(path:string,b:CloudRow){
 const {auth}=await firebaseCore();
 if(path==='/me'){const u=auth.currentUser;return{user:u?await who(u):null};}
 if(path==='/logout'){await signOut(auth);return{ok:true};}
 if(path==='/register'){
  const name=asText(b['displayName'],40),email=asText(b['email'],200),password=b['password'];
  guard(name.length>=2&&typeof password==='string'&&password.length>=12&&password.length<=128,400,'Перевір ім’я та пароль.');
  const r=await createUserWithEmailAndPassword(auth,email,password);await updateProfile(r.user,{displayName:name});await setMember(r.user,name,'mint',true);
  try{await sendEmailVerification(r.user);}catch{}
  return{user:await who(r.user)};
 }
 if(path==='/login'){const r=await signInWithEmailAndPassword(auth,asText(b['email'],200),b['password']);await setMember(r.user,r.user.displayName||'Користувач','mint',true);return{user:await who(r.user)};}
 if(path==='/cloud/reset'){await sendPasswordResetEmail(auth,asText(b['email'],200));return{ok:true};}
 if(path==='/cloud/verify'){const u=await owner();await sendEmailVerification(u);return{ok:true};}
 if(path==='/security/password'){const u=await owner();guard(u.email,400,'Немає email.');guard(typeof b['newPassword']==='string'&&b['newPassword'].length>=12&&b['newPassword'].length<=128,400,'Пароль: щонайменше 12 символів.');await reauthenticateWithCredential(u,EmailAuthProvider.credential(u.email!,b['currentPassword']));await updatePassword(u,b['newPassword']);await signOut(auth);return{ok:true};}
 return undefined;
}
export {doc,collection,getDocFromServer,getDocsFromServer,setDoc,deleteDoc,query,where,limit,runTransaction,writeBatch,addDoc};
