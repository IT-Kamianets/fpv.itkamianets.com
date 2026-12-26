import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('./web/',import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
export function createServer(){return http.createServer(async(req,res)=>{try{if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}const url=new URL(req.url,'http://127.0.0.1'),name=decodeURIComponent(url.pathname),file=resolve(root,'.'+(name==='/'?'/index.html':name));if(!file.startsWith(resolve(root)+sep)||!mime[extname(file)]){res.writeHead(404);res.end();return;}const body=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)],'X-Content-Type-Options':'nosniff','Content-Length':body.length});res.end(req.method==='HEAD'?undefined:body);}catch{res.writeHead(404);res.end();}});}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const port=Number(process.env.PORT||8080);createServer().listen(port,'127.0.0.1',()=>console.log('AERVYX Civil: http://127.0.0.1:'+port));}
