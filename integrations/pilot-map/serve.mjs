// Local runner for the same read-only handler and assets that run on Nabu Sites.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {contentRequest} from './lib/content-store.mjs';
import {readPilot} from './lib/pilot-map.mjs';
const sqlite=new DatabaseSync(process.env.NABU_PRACTICE_DB||':memory:');
const db={prepare(sql){
  const stmt=sqlite.prepare(sql);const bound=args=>({bind:(...v)=>bound(v),run:()=>({meta:stmt.run(...args)}),all:()=>({results:stmt.all(...args)})});
  return bound([]);
}};
const assets = new Map([
  ['/content.html','text/html; charset=utf-8'],['/content.css','text/css'],['/content.mjs','text/javascript'],['/station.mp4','video/mp4'],
  ['/susan.html','text/html; charset=utf-8'],['/susan.mjs','text/javascript'],['/susan.css','text/css'],
  ['/map-renderer-3d.mjs','text/javascript'],['/learner-overlay.mjs','text/javascript'],['/favicon.svg','image/svg+xml']
]);
const server=createServer(async (req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/api/content-practice'){
    let body='';for await(const chunk of req){body+=chunk;if(body.length>4000){res.writeHead(413);res.end();return;}}
    const method=req.method;const init={method,headers:req.headers};
    if(!['HEAD','GET'].includes(method))init.body=body;
    const origin='http://127.0.0.1:'+server.address().port;
    const result=await contentRequest(new Request(origin+url.pathname,init),db);
    res.writeHead(result.status,Object.fromEntries(result.headers));res.end(await result.text());return;
  }
  if(url.pathname==='/api/pilot-map'){
    const result=readPilot(new Request(url,{method:['GET','HEAD'].includes(req.method)?req.method:'POST'}));
    res.writeHead(result.status,Object.fromEntries(result.headers));res.end(await result.text());return;
  }
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});res.end();return;}
  if(url.pathname==='/index.html'){
    res.writeHead(302,{Location:'https://nabu-vocabulary-map-1128.workspace-490678.chatgpt.site/index.html'});res.end();return;
  }
  const path=url.pathname==='/content'?'/content.html':url.pathname==='/'?'/susan.html':url.pathname;
  if(!assets.has(path)){res.writeHead(404);res.end();return;}
  try{
    const bytes=await readFile(new URL('./public'+path,import.meta.url));
    res.writeHead(200,{'Content-Type':assets.get(path),'X-Content-Type-Options':'nosniff'});
    res.end(req.method==='HEAD'?undefined:bytes);
  }catch{res.writeHead(500);res.end();}
});
server.listen(Number(process.env.PORT||8475),'127.0.0.1',()=>console.log('Susan replay: http://127.0.0.1:'+server.address().port+'/'));
