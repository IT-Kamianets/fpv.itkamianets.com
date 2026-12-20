export const RELEASE_VERSION=35;
export const RELEASE_SUMMARY='Офлайн-академія для Android і Windows; AI у розробці';
export function checkRelease(raw:unknown,current=RELEASE_VERSION){
 if(!raw||typeof raw!=='object')throw Error('Некоректні дані версії.');
 const v=raw as {version?:unknown;summary?:unknown};
 if(!Number.isSafeInteger(v.version)||Number(v.version)<1||typeof v.summary!=='string'||v.summary.length>250)throw Error('Некоректні дані версії.');
 return {version:Number(v.version),summary:v.summary,available:Number(v.version)>current};
}
