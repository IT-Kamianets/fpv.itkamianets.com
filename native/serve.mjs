import {localAccounts} from './local-accounts.mjs';
import {spawn} from 'node:child_process';
/** Loopback-only static preview. Serves web, never source files or private data. */
import {createServer} from 'node:http';
import {realpath,stat,readFile} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const MIME={'.webmanifest':'application/manifest+json',
 '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
 '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
 '.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml',
 '.jpg':'image/jpeg','.jpeg':'image/jpeg','.ico':'image/x-icon',
 '.glb':'model/gltf-binary','.gltf':'model/gltf+json',
 '.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg',
 '.zip':'application/zip','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8',
};
function inside(root,file){const rel=path.relative(root,file);return rel!==''&&!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel)}
export async function createPreviewServer(directory,accountsDir){
 const handle=localAccounts(accountsDir);
 const root=await realpath(directory);
 const cloud=Boolean(JSON.parse(await readFile(path.join(root,'assets/firebase-config.json'),'utf8')).projectId);
 return createServer(async(req,res)=>{
  if(!cloud&&req.url==='/api/local-account')return handle(req,res);
  const reply=(status,message,headers={})=>{if(!res.headersSent){res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store',...headers})}res.end(req.method==='HEAD'?undefined:message)};
  if(req.method!=='GET'&&req.method!=='HEAD')return reply(405,'Method not allowed',{'Allow':'GET, HEAD'});
  try{
   let pathname;
   try{pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)}catch{return reply(400,'Invalid path')}
   if(pathname.includes('\\')||pathname.includes('\0'))return reply(400,'Invalid path');
   const requested=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
   if(!inside(root,requested))return reply(403,'Forbidden');
   const file=await realpath(requested);
   if(!inside(root,file))return reply(403,'Forbidden');
   const info=await stat(file);
   if(!info.isFile())return reply(404,'Not found');
   const type=MIME[path.extname(file).toLowerCase()]||'application/octet-stream';
   res.writeHead(200,{'Content-Type':type,'Content-Length':info.size,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
   if(req.method==='HEAD')return res.end();
   const stream=createReadStream(file);stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
  }catch(error){if(res.headersSent)res.destroy();else reply(error?.code==='ENOENT'||error?.code==='ENOTDIR'?404:500,error?.code==='ENOENT'||error?.code==='ENOTDIR'?'Not found':'Preview server error')}
 })
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const port=Number(process.env.PORT||8080);
 if(!Number.isInteger(port)||port<1||port>65535){console.error('Invalid PORT (1–65535).');process.exitCode=1}
 else try{
  const root=fileURLToPath(new URL('./web',import.meta.url));
  await stat(path.join(root,'index.html'));
  const server=await createPreviewServer(root);
  let next=port;
  server.on('error',error=>{
   if(error.code==='EADDRINUSE'&&process.env.AERVYX_OPEN==='1'&&next<port+10){server.listen(++next,'127.0.0.1');return}
   console.error('Cannot start local preview:',error.message);process.exitCode=1
  });
  server.once('listening',()=>{
   const url='http://127.0.0.1:'+server.address().port+'/';
   console.log('AERVYX RC49 '+url+' (Ctrl+C to stop)');
   if(process.platform==='win32'&&process.env.AERVYX_OPEN==='1')spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{stdio:'ignore'}).on('error',()=>console.log('Open '+url));
  });
  server.listen(port,'127.0.0.1');
 }catch{console.error('Missing web/index.html. Run npm ci and npm run build first.');process.exitCode=1}
}
