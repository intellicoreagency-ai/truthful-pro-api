// Local-only static app server with the same session gateway as Pages.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { webSession } from '../api/src/webSession.ts'
const root=resolve(process.argv[2])
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ttf':'font/ttf','.woff2':'font/woff2','.svg':'image/svg+xml'}
createServer(async(req,res)=>{
  try{
    const url=new URL(req.url??'/', 'http://localhost:8767')
    if(url.pathname.startsWith('/v1/auth/')){
      const chunks=[];for await(const chunk of req)chunks.push(chunk)
      const body=Buffer.concat(chunks)
      const request=new Request(url,{method:req.method,headers:req.headers,body})
      const reply=await webSession(request,async r=>{
        const headers=new Headers(r.headers);headers.delete('host');headers.delete('content-length')
        return fetch(new URL(new URL(r.url).pathname,'http://localhost:8788'),{method:r.method,headers,body:await r.arrayBuffer(),redirect:'manual'})
      },'__Host-tp-customer','/v1/auth')
      res.writeHead(reply.status,Object.fromEntries(reply.headers));res.end(Buffer.from(await reply.arrayBuffer()));return
    }
    const file=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname))
    if(!file.startsWith(root+sep)){res.writeHead(403).end();return}
    const content=await readFile(file);res.writeHead(200,{'content-type':types[extname(file)]??'application/octet-stream'});res.end(content)
  }catch{if(!res.headersSent)res.writeHead(404);res.end()}
}).listen(8767,'127.0.0.1')
