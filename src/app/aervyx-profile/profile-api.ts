export type Color = 'mint'|'blue'|'amber'|'rose';
export type LessonRecord = {courseId:string;lessonId:string;courseTitle:string;title:string;done:boolean;bookmarked:boolean;updated:number|null};
export type LessonState = {available:boolean;lessons:LessonRecord[]};
export type Profile = {displayName:string;avatar:Color;created:number};
export type Activity = {id:number;kind:string;title:string|null;at:number;courseId:string|null;lessonId:string|null};
export type ProfileDetails = LessonState & {profile:Profile;history:Activity[];last:LessonRecord|null};

export class ApiError extends Error { constructor(readonly status:number,message:string){super(message);} }
export async function profileApi<T>(path:string,body?:unknown):Promise<T> {
  const response=await fetch('/api/aeronix'+path,body===undefined?
    {credentials:'same-origin',cache:'no-store'}:
    {method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!(response.headers.get('content-type')||'').includes('application/json'))
    throw new ApiError(response.status,'Локальний сервер AERVYX недоступний.');
  const data=await response.json();
  if(!response.ok)throw new ApiError(response.status,typeof data?.error==='string'?data.error:'Не вдалося зберегти зміни.');
  return data as T;
}
