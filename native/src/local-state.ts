// Local-only, versioned backup. No network, no arbitrary localStorage keys.
import {valid38} from './check38';
import {cleanProgress} from './progression-model';
import {cleanVoice} from './voice-settings';
import {validMaterials} from './study-materials';
import {LESSONS} from './curriculum';
import {ELECTRONICS_TASKS} from './electronics-lab';
import {ARCHIVED_TASKS} from './archived-progress';
import {GAME_IDS,LEVEL_IDS,validSession,validTrainingLayout} from './training-center';

export const PREFIX='aervyx2:';
export const MAX_BACKUP=4*1024*1024;
const parts=['frame','motors','props','board','esc','camera','vtx','rx','antenna','battery'];
const routes=['home','academy','assistant','lab','builder','electronics-lab','workshop','sandbox','training','garage','projects','notes','knowledge','account','profile','settings','study-studio'];
const obj=(v:any):v is Record<string,any>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const str=(v:any):v is string=>typeof v==='string';
const num=(v:any):v is number=>Number.isFinite(v);
const int=(v:any,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const one=(v:any,values:readonly any[])=>values.includes(v);
const array=(v:any,fn:(x:any)=>boolean)=>Array.isArray(v)&&v.every(fn);
const strings=(v:any,options:readonly string[])=>array(v,x=>one(x,options));
const model=(v:any)=>obj(v)&&str(v.name)&&strings(v.parts,parts)&&str(v.note)&&(v.id===null||int(v.id));
const idsUnique=(v:any[])=>new Set(v.map(x=>x.id)).size===v.length;
const fields:Record<string,(v:any)=>boolean>={
 practice38:valid38,
 study37:v=>obj(v)&&int(v.last,0,64)&&array(v.done,x=>int(x,0,64))&&array(v.fav,x=>int(x,0,64))&&obj(v.notes)&&obj(v.results)&&Object.entries(v.notes).every(([k,x])=>/^(?:[0-9]|[1-5][0-9]|6[0-4])$/.test(k)&&str(x)&&x.length<=8000)&&Object.entries(v.results).every(([k,x])=>/^0[0-8]$/.test(k)&&int(x,0,1)),
 motion40:v=>typeof v==="boolean",motion48:v=>typeof v==="boolean",progressData:obj, voiceConfig:obj, studyMaterials:validMaterials, renderQuality:v=>one(v,['auto','eco','high']),
 trainingHistory:v=>array(v,x=>validSession(x)&&int(x.at,0,8640000000000000)&&x.errors>=0&&x.hints>=0&&x.rounds>=0),
 trainingAwards:v=>strings(v,GAME_IDS.flatMap(g=>LEVEL_IDS.map(l=>g+':'+l))),
 trainingLayout:validTrainingLayout, trainingTotal:v=>int(v), reaction:v=>num(v)&&v>=0, memory:v=>int(v),
 solderDone:v=>strings(v,ARCHIVED_TASKS),electronicsDone:v=>strings(v,ELECTRONICS_TASKS),
 builderDraft:model, treeLayout:v=>one(v,['map','directory']),workspaceTabs:v=>strings(v,routes),
 theme:v=>one(v,['amber','jade','ice','violet']),compact:v=>typeof v==='boolean',
 learningProjects:v=>array(v,x=>obj(x)&&int(x.id)&&str(x.name)&&array(x.tasks,t=>obj(t)&&str(t.label)&&typeof t.done==='boolean'))&&idsUnique(v),
 componentNotes:v=>obj(v)&&Object.entries(v).every(([k,val])=>parts.includes(k)&&str(val)),
 readSize:v=>int(v,16,24),lastLesson:v=>int(v,-1,LESSONS.length-1),notes:str,
 reviewed:v=>strings(v,parts),name:str,
 completed:v=>array(v,x=>int(x,0,LESSONS.length-1)),
 garage:v=>array(v,x=>obj(x)&&int(x.id)&&str(x.name)&&str(x.type)&&str(x.date)&&(x.archived===undefined||typeof x.archived==="boolean")&&(x.parts===undefined||strings(x.parts,parts))&&(x.note===undefined||str(x.note)))&&idsUnique(v),
 electronicsJournal:v=>array(v,x=>obj(x)&&one(x.mode,['U','I','R'])&&str(x.value)&&str(x.unit)&&num(x.v)&&num(x.r))
};
export const STATE_KEYS=Object.keys(fields);
const uniqueKeys=['completed','reviewed','workspaceTabs','solderDone','electronicsDone','trainingAwards'];
function normalize(k:string,v:any){
 if(k==='progressData')return cleanProgress(v);
 if(k==='voiceConfig')return cleanVoice(v);
 if(k==='trainingHistory')return v.slice(0,100);
 if(k==='electronicsJournal')return v.slice(0,8);
 if(uniqueKeys.includes(k))return [...new Set(v)];
 return v;
}
export type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export function readState(k:string,fallback:any,storage?:Store):any{
 try{const raw=(storage??localStorage).getItem(PREFIX+k);if(raw===null||!Object.hasOwn(fields,k))return fallback;const v=JSON.parse(raw);return fields[k](v)?normalize(k,v):fallback}catch{return fallback}
}
export type Backup={format:'aervyx-backup';version:1;createdAt:string;data:Record<string,any>};
export function makeBackup(storage:Store):Backup{
 const data:Record<string,any>=Object.create(null);
 for(const k of STATE_KEYS){const value=readState(k,undefined,storage);if(value!==undefined)data[k]=value;}
 return {format:'aervyx-backup',version:1,createdAt:new Date().toISOString(),data};
}
export function parseBackup(text:string):Backup{
 if(new TextEncoder().encode(text).length>MAX_BACKUP)throw Error('Файл завеликий (максимум 4 МБ).');
 let raw:any;try{raw=JSON.parse(text)}catch{throw Error('Файл не є коректним JSON.')}
 if(!obj(raw)||raw.format!=='aervyx-backup'||raw.version!==1||!obj(raw.data)||!str(raw.createdAt)||!Number.isFinite(Date.parse(raw.createdAt)))throw Error('Невідомий формат резервної копії.');
 const data:Record<string,any>=Object.create(null);
 for(const [k,v] of Object.entries(raw.data)){if(!Object.hasOwn(fields,k))throw Error('Невідоме поле: '+k);if(!fields[k](v))throw Error('Пошкоджене поле: '+k);data[k]=normalize(k,v);}
 if(!Object.keys(data).length)throw Error('Резервна копія не містить даних.');
 return {format:'aervyx-backup',version:1,createdAt:raw.createdAt,data};
}
export function restoreBackup(backup:Backup,storage:Store){
 const checked=parseBackup(JSON.stringify(backup));const old=new Map<string,string|null>();const written:string[]=[];
 for(const k of Object.keys(checked.data))old.set(k,storage.getItem(PREFIX+k));
 try{for(const [k,v] of Object.entries(checked.data)){storage.setItem(PREFIX+k,JSON.stringify(v));written.push(k);}}
 catch{let rollback=true;for(const k of written.reverse()){try{const before=old.get(k);if(before==null)storage.removeItem(PREFIX+k);else storage.setItem(PREFIX+k,before);}catch{rollback=false}}
 throw Error(rollback?'Не вдалося зберегти копію. Попередні дані відновлено.':'Помилка сховища. Відновлення попередніх даних не вдалося; скористайся збереженою копією.')}
}
