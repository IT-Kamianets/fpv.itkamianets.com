import {makeBackup,parseBackup,STATE_KEYS,PREFIX,Store,Backup,restoreBackup,readState,MAX_BACKUP} from './local-state';
export const WORKSPACE_KEY=PREFIX+'workspaces-v1';
const MAX_PROFILES=5;
type Data=Backup['data'];
type Profile={id:string;label:string;data?:Data};
export type Workspace={version:1;active:string;profiles:Profile[]};
const validLabel=(s:unknown):s is string=>typeof s==='string'&&s.trim().length>=1&&s.length<=40;
const validId=(s:unknown):s is string=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(s);
function verifiedData(data:unknown):Data{
 if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Некоректні дані профілю.');
 if(!Object.keys(data).length)return {};
 return parseBackup(JSON.stringify({format:'aervyx-backup',version:1,createdAt:new Date().toISOString(),data})).data;
}
export function readWorkspaces(storage:Store):Workspace{
 const raw=storage.getItem(WORKSPACE_KEY);
 if(raw===null)return {version:1,active:'default',profiles:[{id:'default',label:'Основний профіль'}]};
 try{
  const w=JSON.parse(raw) as Workspace;
  if(w.version!==1||!validId(w.active)||!Array.isArray(w.profiles)||w.profiles.length<1||w.profiles.length>MAX_PROFILES||new Set(w.profiles.map(p=>p.id)).size!==w.profiles.length||!w.profiles.some(p=>p.id===w.active))throw Error();
  return {version:1,active:w.active,profiles:w.profiles.map(p=>{if(!validId(p.id)||!validLabel(p.label))throw Error();if(p.id===w.active){if(p.data!==undefined)throw Error();return {id:p.id,label:p.label}}return {id:p.id,label:p.label,data:verifiedData(p.data)}})};
 }catch{throw Error('Не вдалося прочитати реєстр профілів. Дані не змінено.')}
}
function serialized(w:Workspace){const raw=JSON.stringify(w);if(new TextEncoder().encode(raw).length>MAX_BACKUP)throw Error('Профілі займають забагато місця. Експортуй резервну копію.');return raw}
export function addWorkspace(storage:Store,label:string,id:string):Workspace{
 const w=readWorkspaces(storage);label=label.trim();
 if(!validLabel(label)||!validId(id)||w.profiles.some(p=>p.id===id)||w.profiles.length>=MAX_PROFILES)throw Error('Введи назву до 40 символів; доступно до п’яти профілів.');
 const next:Workspace={...w,profiles:[...w.profiles,{id,label,data:{name:label}}]};storage.setItem(WORKSPACE_KEY,serialized(next));return next;
}
export function switchWorkspace(storage:Store,id:string):Workspace{
 const w=readWorkspaces(storage);
 if(id===w.active)return w;
 const target=w.profiles.find(p=>p.id===id);
 if(!target)throw Error('Профіль не знайдено.');
 const source=makeBackup(storage).data;
 // Refuse to switch when a known live key is malformed, instead of discarding it.
 for(const k of STATE_KEYS){if(storage.getItem(PREFIX+k)!==null&&!Object.hasOwn(source,k))throw Error('Пошкоджене локальне поле: '+k+'. Дані не змінено.')}
 const incoming=verifiedData(target.data);
 const next:Workspace={version:1,active:id,profiles:w.profiles.map(p=>p.id===id?{id:p.id,label:p.label}:p.id===w.active?{id:p.id,label:p.label,data:source}:p)};
 const nextRaw=serialized(next);
 const keys=[...STATE_KEYS.map(k=>PREFIX+k),WORKSPACE_KEY];
 const originals=new Map(keys.map(k=>[k,storage.getItem(k)]));
 try{
  for(const k of STATE_KEYS){if(Object.hasOwn(incoming,k))storage.setItem(PREFIX+k,JSON.stringify(incoming[k]));else storage.removeItem(PREFIX+k)}
  storage.setItem(WORKSPACE_KEY,nextRaw);
 }catch{
  let ok=true;
  // clear changed values first to free quota for original values
  for(const k of keys){try{if(storage.getItem(k)!==originals.get(k))storage.removeItem(k)}catch{ok=false}}
  for(const [k,v] of originals){try{if(v!==null&&storage.getItem(k)!==v)storage.setItem(k,v)}catch{ok=false}}
  throw Error(ok?'Не вдалося перемкнути профіль. Дані відновлено.':'Помилка локального сховища. Потрібна резервна копія.');
 }
 return next;
}
// Conservative cross-device import: only completed activities, never replace notes, identity or drafts.
export function mergeLearningProgress(backup:Backup,storage:Store):number{
 const b=parseBackup(JSON.stringify(backup));const merged:Data=Object.create(null);
 for(const k of ['completed','reviewed','solderDone','electronicsDone','trainingAwards']){
  if(Array.isArray(b.data[k]))merged[k]=[...new Set([...readState(k,[],storage),...b.data[k]])];
 }
 if(!Object.keys(merged).length)return 0;
 restoreBackup({...b,data:merged},storage);
 return Object.keys(merged).length;
}
