// Browser tabs are bound to the workspace that was active when the app loaded.
export const ACTIVE_REGISTRY='aervyx2:workspaces-v1';
type GuardStore=Pick<Storage,'getItem'|'setItem'>;
export function workspaceId(storage:GuardStore):string{
 const raw=storage.getItem(ACTIVE_REGISTRY);
 if(raw===null)return 'default';
 const w=JSON.parse(raw);
 if(w.version!==1||typeof w.active!=='string'||!Array.isArray(w.profiles)||!w.profiles.some((p:any)=>p.id===w.active))throw Error('Некоректний реєстр профілів.');
 return w.active;
}
export function guardedWrite(storage:GuardStore,expected:string,key:string,value:string){
 if(workspaceId(storage)!==expected)throw Error('Профіль змінено в іншій вкладці. Перезавантаж сторінку.');
 storage.setItem(key,value);
}
let captured:string|null=null;
try{if(typeof localStorage!=='undefined')captured=workspaceId(localStorage)}catch{}
export function assertActiveWorkspace(){if(captured===null||workspaceId(localStorage)!==captured)throw Error('Профіль змінено або недоступний. Перезавантаж сторінку.')}
export function writeActiveState(key:string,value:string){assertActiveWorkspace();guardedWrite(localStorage,captured!,key,value)}
