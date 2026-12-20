// Wire format intentionally contains only stable lesson IDs. No notes, names, device data or arbitrary XP.
export const SYNC_VERSION=1;
export const SYNC_LESSON_COUNT=58;
export type SyncPayload={version:1;completed:number[]};
export function normalizeCompletions(input:unknown):number[]{
 if(!Array.isArray(input)||input.length>SYNC_LESSON_COUNT||!input.every(i=>Number.isInteger(i)&&i>=0&&i<SYNC_LESSON_COUNT))throw Error('Некоректний перелік уроків.');
 return [...new Set<number>(input)].sort((a,b)=>a-b);
}
export function parseSyncPayload(raw:unknown):SyncPayload{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Некоректний формат синхронізації.');
 const v=raw as Record<string,unknown>;
 if(v.version!==SYNC_VERSION||Object.keys(v).length!==2||!Object.hasOwn(v,'completed'))throw Error('Некоректний формат синхронізації.');
 return {version:1,completed:normalizeCompletions(v.completed)};
}
export function combineCompletions(local:unknown,remote:unknown):number[]{
 return [...new Set([...normalizeCompletions(local),...normalizeCompletions(remote)])].sort((a,b)=>a-b);
}
export const lessonXp=(completed:unknown)=>normalizeCompletions(completed).length*100;
export function syncError(status:number){
 return status===401?'Для синхронізації увійди в акаунт приватного сайту.':status===403?'Синхронізація недоступна для цього запиту.':status===404||status===405||status===503?'Сервер синхронізації недоступний. Локальні дані збережено.':'Не вдалося синхронізувати. Локальні дані не змінено.';
}
