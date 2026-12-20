export type FirebaseConfig={apiKey:string;authDomain:string;projectId:string;appId:string};
export function canUseAccount(host:string,protocol:string):boolean {
  return (host==='fpv.itkamianets.com'&&protocol==='https:') ||
    ((host==='localhost'||host==='127.0.0.1')&&(protocol==='http:'||protocol==='https:'));
}
export function validFirebaseConfig(raw:unknown):FirebaseConfig|null{
  if(!raw||typeof raw!=='object')return null;
  const c=raw as Record<string,unknown>;
  if(typeof c.apiKey!=='string'||!/^AIza[\w-]{20,100}$/.test(c.apiKey))return null;
  if(typeof c.projectId!=='string'||!/^[a-z][a-z0-9-]{3,29}$/.test(c.projectId))return null;
  if(c.authDomain!==c.projectId+'.firebaseapp.com')return null;
  if(typeof c.appId!=='string'||!/^1:\d+:web:[a-f0-9]+$/i.test(c.appId))return null;
  return {apiKey:c.apiKey,projectId:c.projectId,authDomain:c.authDomain as string,appId:c.appId};
}
