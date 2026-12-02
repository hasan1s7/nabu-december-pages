import {configuration,plan,adjudicate} from './content-plan.mjs';

const table='content_checks_v1';
const ddl='CREATE TABLE IF NOT EXISTS '+table+' (seq INTEGER PRIMARY KEY, owner TEXT NOT NULL, person TEXT NOT NULL,item TEXT NOT NULL, action TEXT NOT NULL, body TEXT NOT NULL, UNIQUE(owner,person,item,action))';
const cookieName='__Host-nabu-practice';
function reply(value,status=200,cookie){
  const headers={'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff'};
  if(cookie)headers['Set-Cookie']=cookieName+'='+cookie+'; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Strict';
  return Response.json(value,{status,headers});
}
/** The Site route supplies the verified identity. Standalone requests are guests.
 * @param {Request} req
 * @param {any} db
 * @param {number} [now]
 * @param {string|null} [authenticatedId]
 */
export async function contentRequest(req,db,now=Date.now(),authenticatedId=null){
  if(req.method!=='POST')return reply({error:'Use POST.'},405);
  if(req.headers.get('origin')!==new URL(req.url).origin||!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return reply({error:'Open practice from Nabu.'},403);
  if(Number(req.headers.get('content-length'))>4000)return reply({error:'Request too large.'},413);
  let cfg,msg;
  try{
    const body=await req.text();
    if(body.length>4000)return reply({error:'Request too large.'},413);
    msg=JSON.parse(body);
    if(!msg||!['state','hint','answer'].includes(msg.action))return reply({error:'Unknown action.'},400);
    const {goal,person,aim,seconds,days,limit}=msg.config||{};
    cfg=configuration(Object.fromEntries(Object.entries({goal,person,aim,seconds,days,limit}).filter(([,v])=>v!==undefined)));
  }catch{return reply({error:'Check the source, number of targets and time budget.'},400);}
  const incoming=req.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1);
  const existing=/^[a-f0-9]{64}$/.test(incoming||'');
  if(!authenticatedId&&!existing&&msg.action!=='state')return reply({error:'Start the session before submitting an answer.'},409);
  const owner=authenticatedId?'account:'+authenticatedId:existing?incoming:Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
  const accountBinding=authenticatedId?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('nabu-content-scope-v1:'+owner))),b=>b.toString(16).padStart(2,'0')).join(''):null;
  if(msg.action!=='state'&&(msg.accountBinding??null)!==accountBinding)return reply({error:'The signed-in learner changed. Refresh the plan.'},409);
  try{
    await db.prepare(ddl).run();
    const read=async()=>(await db.prepare('SELECT body FROM '+table+' WHERE owner=? AND person=? ORDER BY seq').bind(owner,cfg.person).all()).results.map(r=>JSON.parse(r.body));
    let history=await read(),receipt=null;
    if(msg.action!=='state'){
      if(typeof msg.item!=='string'||msg.item.length>300)return reply({error:'Invalid item.'},400);
      const duplicate=history.some(e=>e.item===msg.item&&(msg.action==='answer'?e.kind!=='hint':true));
      if(duplicate)return reply({error:'This action is already recorded. Refresh the plan.'},409);
      try{receipt=adjudicate(cfg,history,msg,now);}catch(e){return reply({error:e.message},409);}
      // The guard covers both a simultaneous clue/answer and a new recommendation
      // created by another tab. Admission and append are one SQLite statement.
      const write=await db.prepare('INSERT OR IGNORE INTO '+table+' (owner,person,item,action,body) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM '+table+' WHERE owner=? AND person=?)=?')
        .bind(owner,cfg.person,msg.item,msg.action,JSON.stringify(receipt),owner,cfg.person,history.length).run();
      if(write.meta.changes!==1)return reply({error:'Practice changed in another tab. Refresh the plan.'},409);
      history=await read();
    }
    return reply({state:plan(cfg,history,now),receipt,accountBinding,accountScope:authenticatedId?'account':'guest'},200,authenticatedId||existing?null:owner);
  }catch{return reply({error:'Practice storage is unavailable. Retry to read your latest session.'},503);}
}
