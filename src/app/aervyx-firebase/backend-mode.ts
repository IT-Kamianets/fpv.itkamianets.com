export type BackendConfig={mode:'local'|'firebase';firebase:{apiKey:string;authDomain:string;projectId:string;appId:string;messagingSenderId?:string;storageBucket?:string}};
let load:Promise<BackendConfig>|undefined;
export function backendConfig():Promise<BackendConfig>{
 if(typeof window==='undefined')return Promise.resolve({mode:'local',firebase:{apiKey:'',authDomain:'',projectId:'',appId:''}});
 return load??=fetch(new URL('aervyx-firebase.json',document.baseURI),{cache:'no-store'}).then(async r=>{
  if(!r.ok)throw Error('Не вдалося прочитати конфігурацію AERVYX.');
  const c=await r.json() as BackendConfig;
  if(c.mode!=='local'&&c.mode!=='firebase')throw Error('Некоректний режим сервера.');
  if(c.mode==='firebase'&&(!c.firebase||!c.firebase.apiKey||!c.firebase.authDomain||!c.firebase.projectId||!c.firebase.appId))throw Error('Заповни конфігурацію Firebase.');
  return c;
 }).catch(e=>{load=undefined;throw e;});
}
