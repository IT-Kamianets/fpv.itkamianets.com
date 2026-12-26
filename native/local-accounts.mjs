// Only attached by the loopback preview server. Nothing in this directory goes into web/.
import {randomBytes,createHash,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {homedir} from 'node:os';
const derive=promisify(scrypt);
const id=()=>randomBytes(32).toString('hex');
export function localAccounts(directory=join(homedir(),'.aervyx','accounts-v1')){
 const sessions=new Map(), attempts=[];
 let running=0;
 return async function handle(req,res){
  function send(status,data={}){
   res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
   res.end(JSON.stringify(data));
  }
  const host='127.0.0.1:'+req.socket.localPort;
  if(req.socket.localAddress!=='127.0.0.1'||req.headers.host!==host||req.headers.origin!=='http://'+host||req.method!=='POST'||req.headers['content-type']!=='application/json')return send(403);
  try{
   let raw='';req.setEncoding('utf8');
   for await(const chunk of req){raw+=chunk;if(raw.length>4096)return send(413)}
   const {action,email,password,nickname,token}=JSON.parse(raw);
   const now=Date.now();
   for(const [k,s] of sessions)if(s.until<=now)sessions.delete(k);
   if(action==='session')return send(200,{local:true,user:sessions.get(token)?.user||null});
   if(action==='logout'){sessions.delete(token);return send(200)}
   if(!['login','register'].includes(action)||typeof email!=='string'||email.length>254||!/^\S+@[^@\s]+\.[^@\s]+$/.test(email)||typeof password!=='string'||password.length<8||password.length>128)return send(400);
   while(attempts.length&&attempts[0]<now-60000)attempts.shift();
   if(running>=2||attempts.length>=12)return send(429);
   attempts.push(now);running++;
   try{
    const mail=email.toLowerCase(),uid=createHash('sha256').update(mail).digest('hex');
    const file=join(directory,uid+'.json');
    let found;
    try{found=JSON.parse(await readFile(file,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
    const salt=found?.salt||id();
    const digest=await derive(password,salt,64,{N:131072,r:8,p:1,maxmem:160*1024*1024});
    if(action==='register'){
     if(found)return send(409);
     const user={uid,email:mail,displayName:String(nickname||'').trim().slice(0,40),emailVerified:false};
     await mkdir(directory,{recursive:true,mode:0o700});
     found={user,salt,hash:digest.toString('hex')};
     await writeFile(file,JSON.stringify(found),{mode:0o600,flag:'wx'});
    }else if(!found||!timingSafeEqual(digest,Buffer.from(found.hash,'hex')))return send(401);
    const key=id();sessions.delete(token);
    sessions.set(key,{user:found.user,until:now+8*3600000});
    return send(200,{user:found.user,token:key});
   }finally{running--}
  }catch(e){return send(e instanceof SyntaxError?400:e.code==='EEXIST'?409:500)}
 }
}
