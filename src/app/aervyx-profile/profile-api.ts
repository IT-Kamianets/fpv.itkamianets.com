import {backendConfig} from '../aervyx-firebase/backend-mode';
export type Color = 'mint'|'blue'|'amber'|'rose';
export type LessonRecord = {courseId:string;lessonId:string;courseTitle:string;title:string;done:boolean;bookmarked:boolean;updated:number|null};
export type LessonState = {available:boolean;lessons:LessonRecord[]};
export type Profile = {displayName:string;avatar:Color;created:number};
export type Activity = {id:number;kind:string;title:string|null;at:number;courseId:string|null;lessonId:string|null};
export type ProfileDetails = LessonState & {profile:Profile;history:Activity[];last:LessonRecord|null};

export class ApiError extends Error { constructor(readonly status:number,message:string){super(message);} }
export async function profileApi<T>(path:string,body?:unknown):Promise<T> {
  const config=await backendConfig();
  if(config.mode==='firebase'){
    try{const {firebaseApi}=await import('../aervyx-firebase/firebase-api');return await firebaseApi(path,body) as T;}catch(e){const error=e as {status?:number;code?:string;message?:string};const status=error.status??(error.code==='permission-denied'?403:error.code==='unauthenticated'?401:503);throw new ApiError(status,error.status?error.message??'Помилка Firebase.':'Не вдалося виконати дію у Firebase. Перевірте з’єднання, дані входу та правила доступу.');}
  }
  const response=await fetch('/api/aeronix'+path,body===undefined?
    {credentials:'same-origin',cache:'no-store'}:
    {method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!(response.headers.get('content-type')||'').includes('application/json'))
    throw new ApiError(response.status,'Локальний сервер AERVYX недоступний.');
  const data=await response.json();
  if(!response.ok)throw new ApiError(response.status,typeof data?.error==='string'?data.error:'Не вдалося зберегти зміни.');
  return data as T;
}
