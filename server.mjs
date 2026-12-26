import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import status from './api/status.mjs'
export {parse, source} from './api/status.mjs'
const types={js:'text/javascript',css:'text/css',html:'text/html',woff2:'font/woff2',webp:'image/webp',png:'image/png',webmanifest:'application/manifest+json'}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url))createServer(async(req,res)=>{
 const path=req.url.split('?')[0]
 if(path==='/api/status'){
  return status(req,res)
 }
 if(!/^\/[\w./-]*$/.test(path)||path.includes('..'))return res.writeHead(400).end()
 try{
 const file=path==='/'?'/index.html':path
 const body=await readFile(new URL('./public'+file,import.meta.url))
 res.writeHead(200,{'Content-Type':types[file.split('.').pop()]||'text/plain','Cache-Control':file.startsWith('/tiles/')?'public,max-age=604800':'no-cache'}).end(body)
 }catch{res.writeHead(404).end()}
}).listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('Park City running'))
