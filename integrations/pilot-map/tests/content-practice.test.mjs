import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {plan,adjudicate} from '../lib/content-plan.mjs';
import {contentRequest} from '../lib/content-store.mjs';
const now=Date.UTC(2026,11,2,12), base={goal:'menu',person:'beginner',aim:'read',seconds:90};
function dbAdapter(file=':memory:'){
  const con=new DatabaseSync(file);
  return {prepare(sql){const query=con.prepare(sql);const api=(args=[])=>({bind:(...values)=>api(values),run:()=>({meta:query.run(...args)}),all:()=>({results:query.all(...args)})});return api();},close:()=>con.close()};
}
function call(db,action,config=base,opts={},cookie='',origin='https://nabu.test'){
 return contentRequest(new Request('https://nabu.test/api/content-practice',{method:'POST',headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify({action,config,...opts})}),db,now);
}
test('a zero-start reader can practice a menu without a spelling or speech prerequisite',()=>{
 const p=plan(base,[],now);assert.equal(p.choice.card,'w:茶');assert.equal(p.choice.item.mode,'recognition');
 assert.deepEqual(p.nodes[0].dimensions.production,{attempts:0,correct:0});assert.equal(p.choice.related.length,0);
 assert.equal(plan({...base,seconds:15}).choice,null);assert.equal(plan({...base,aim:'speak'}).pace.fit,'partial');
 assert.equal(plan({...base,aim:'write'}).choice.item.mode,'recall');
});
test('China and US spelling suggest a sense-specific probe, and never score the shared root',()=>{
 const cfg={...base,goal:'station',person:'scribe'};const p=plan(cfg,[],now);
 assert.equal(p.choice.card,'r:国·country');assert.deepEqual(p.choice.related.map(e=>e.node),['w:中国','w:美国']);
 assert.equal(p.nodes.find(n=>n.id===p.choice.card).dimensions.recognition.attempts,0);
 assert.deepEqual(p.source.times[p.anchor.line],[4,8]);assert.equal(p.source.text.slice(p.anchor.start,p.anchor.end),'国');
 const event=adjudicate(cfg,[],{item:p.choice.item.id,action:'answer',answer:p.choice.card},now);
 const next=plan(cfg,[event],now);assert.equal(next.nodes.find(n=>n.id===p.choice.card).dimensions.recognition.correct,1);
 assert.equal(next.nodes.find(n=>n.id==='w:德国').dimensions.recognition.attempts,0);
 assert.equal(next.nodes.find(n=>n.id===p.choice.card).dimensions.recall.attempts,0);
 const fixture=[{card:'w:加拿大',mode:'recall',at:now,kind:'correct',independent:true},{card:'w:美国',mode:'recall',at:now,kind:'correct',independent:true}];
 assert.notEqual(plan({...cfg,person:'beginner'},fixture,now).choice.card,'r:国·country');
});
test('evidence and recency change the decision while geometry is fixed',()=>{
 const p=plan({...base,person:'returning'},[],now);assert.equal(p.choice.card,'w:茶');assert.equal(p.choice.wasDue,true);assert.equal(p.choice.age,12);
 assert.deepEqual(p.graph.nodes.map(n=>n.position),plan(base).graph.nodes.map(n=>n.position));
 const t=plan({...base,goal:'teacher',person:'susan'},[],now);assert.equal(t.choice.related[0].node,'w:老师');assert.equal(t.choice.item.cue,'谢谢你的帮助。');
});
test('one planning contract supports three or ninety days and a bounded target list',()=>{
 const a=plan({...base,goal:'baba'}),b=plan({...base,goal:'department'});
 assert.equal(a.source.revision,b.source.revision);assert.equal(a.nodes.length,20);assert.equal(a.pace.low,440);assert.equal(b.pace.low,440);
 assert.equal(a.pace.fit,'over');assert.equal(b.pace.fit,'fits');assert.equal(a.pace.days,3);assert.equal(b.pace.days,90);
 const c=plan({...base,goal:'department',limit:4});assert.equal(c.nodes.length,4);assert.equal(c.pace.low,88);
 for(const n of a.nodes)assert.equal(a.source.text.slice(n.span.start,n.span.end),n.form);
 assert.throws(()=>plan({...base,limit:500}));assert.throws(()=>plan({...base,days:-1}));
});
test('all served bank choices have exact spans, legal options, unique alternatives and no answer key',()=>{
 for(const goal of ['baba','department','teacher','menu','station']){
  const state=plan({...base,goal});
  for(const n of state.nodes.filter(n=>!n.auxiliary)){
    const fake=state.nodes.filter(other=>other.id!==n.id).map(other=>({card:other.id,kind:'correct',independent:true,mode:'recognition',at:now,task:'seed'}));
    const p=plan({...base,goal},fake,now);const it=p.choice.item;
    assert.equal(it.cue.slice(...it.span),n.form);assert.equal(new Set(it.options.map(x=>x.id)).size,3);assert.equal(new Set(it.options.map(x=>x.text)).size,3);
    assert.equal('answer' in it,false);
  }
 }
});
test('SQLite ledger survives reopen, isolates browsers and personas, and does not count hints or repeated answers',async()=>{
 const {mkdtempSync,rmSync}=await import('node:fs');const {tmpdir}=await import('node:os');const {join}=await import('node:path');
 const dir=mkdtempSync(join(tmpdir(),'nabu-'));const file=join(dir,'checks.db');let db=dbAdapter(file);
 try{
  const r=await call(db,'state');const cookie=r.headers.get('set-cookie').split(';')[0],p=(await r.json()).state;const item=p.choice.item.id;
  assert.equal((await call(db,'hint',base,{item},cookie,'https://other.test')).status,403);
  assert.equal((await call(db,'hint',base,{item})).status,409);
  const h=await (await call(db,'hint',base,{item},cookie)).json();assert.equal(h.state.nodes[0].dimensions.recognition.attempts,0);
  const a=await (await call(db,'answer',base,{item,answer:p.choice.card},cookie)).json();assert.equal(a.receipt.independent,false);assert.equal(a.state.nodes[0].dimensions.recognition.attempts,0);
  assert.equal(a.state.remaining,68);assert.notEqual(a.state.choice.item.id,item);
  assert.equal((await call(db,'answer',base,{item,answer:p.choice.card},cookie)).status,409);
  db.close();db=dbAdapter(file);
  const again=(await (await call(db,'state',base,{},cookie)).json()).state;assert.equal(again.last.length,2);assert.equal(again.choice.item.id,a.state.choice.item.id);
  const fresh=await (await call(db,'answer',base,{item:again.choice.item.id,answer:again.choice.card},cookie)).json();
  assert.equal(fresh.state.nodes[0].dimensions.recognition.correct,1);assert.equal(fresh.state.nodes[0].dimensions.recall.attempts,0);
  assert.equal(fresh.state.nodes[0].history.length,3);assert.equal(fresh.receipt.revision,p.source.revision);assert.deepEqual(fresh.receipt.trainingHelp,[item]);
  assert.equal(fresh.receipt.exerciseSource.text.slice(...fresh.receipt.exerciseSource.span),'茶');assert.notEqual(fresh.receipt.exerciseSource.text,p.source.text);
  const other=(await (await call(db,'state',base)).json()).state, persona=(await (await call(db,'state',{...base,person:'susan'},{},cookie)).json()).state;
  assert.equal(other.last.length,0);assert.equal(persona.last.length,0);
 }finally{db.close();rmSync(dir,{recursive:true});}
});
test('competing requests admit only one answer and an exhausted allowance stops exercises',async()=>{
 const db=dbAdapter();try{
 const r=await call(db,'state',{...base,seconds:22});const cookie=r.headers.get('set-cookie').split(';')[0];const {choice}= (await r.json()).state;
 const req=()=>call(db,'answer',{...base,seconds:22},{item:choice.item.id,answer:choice.card},cookie);
 const pair=await Promise.all([req(),req()]);assert.deepEqual(pair.map(r=>r.status).sort(),[200,409]);
 const p=(await (await call(db,'state',{...base,seconds:22},{},cookie)).json()).state;
 assert.equal(p.remaining,0);assert.equal(p.choice,null);assert.equal(p.last.length,1);
 }finally{db.close();}
});
test('unrecognized open production is unscored; writing the cued form only assesses recall',()=>{
 const cfg={...base,goal:'teacher',aim:'reply'};const p=plan(cfg,[],now);
 const ev=adjudicate(cfg,[],{action:'answer',item:p.choice.item.id,answer:'多谢你的帮忙'},now);
 assert.equal(ev.kind,'unscored');assert.equal(ev.independent,false);
 const other=plan({...base,aim:'write'},[],now);const e=adjudicate({...base,aim:'write'},[],{action:'answer',item:other.choice.item.id,answer:'茶'},now);assert.equal(e.mode,'recall');
});

test('every language has a distinct horizon, anchored exercises and isolated skill evidence',()=>{
 const personal=plan({person:'me'},[],now);
 assert.equal(new Set(personal.progress.map(l=>l.language)).size,14);
 assert.equal(new Set(personal.progress.map(l=>l.days)).size,14);
 for(const lang of personal.progress){
   const cfg={person:'me',goal:lang.goal};const p=plan(cfg,[],now);
   for(const node of p.nodes){
     const siblings=p.nodes.filter(n=>n.id!==node.id).map(n=>({card:n.id,mode:'recognition',kind:'correct',independent:true,at:now}));
     const selected=plan(cfg,siblings,now).choice;if(!selected)continue;
     assert.equal(selected.card,node.id);const item=selected.item;
     assert.equal(item.cue.toLocaleLowerCase(lang.language).slice(...item.span),node.form.toLocaleLowerCase(lang.language));
     assert.equal(new Set(item.options.map(o=>o.text)).size,3);
     assert.equal(p.source.text.slice(node.span.start,node.span.end),node.form);
   }
   const ev=adjudicate(cfg,[],{action:'answer',item:p.choice.item.id,answer:p.choice.card},now);
   const updated=plan(cfg,[ev],now);const aggregate=updated.progress.find(l=>l.language===lang.language);
   assert.deepEqual(aggregate.dimensions.recognition,{correct:1,attempts:1});assert.equal(aggregate.checked,1);
   assert.equal(aggregate.dimensions.recall.attempts+aggregate.dimensions.production.attempts,0);
   assert.ok(updated.progress.filter(l=>l.language!==lang.language).every(l=>l.checked===0));
   const recall=plan({...cfg,aim:'write'},[],now).choice;
   assert.equal(recall.item.direction,'en→'+lang.language);
 }
});
test('two authenticated learners retain separate maps across all fourteen languages and across browsers',async()=>{
 const db=dbAdapter(),cfg={person:'me',seconds:3600};
 const send=(id,action,config,extra={},cookie='')=>contentRequest(new Request('https://nabu.test/api/content-practice',{
   method:'POST',headers:{origin:'https://nabu.test','content-type':'application/json',cookie},body:JSON.stringify({config,action,...extra})}),db,now,id);
 try{
   const initial=await (await send('alpha','state',cfg)).json();
   for(const option of initial.state.progress){
     const c={...cfg,goal:option.goal};
     const {state}=await (await send('alpha','state',c)).json();const {choice}=state;
     const answer={item:choice.item.id,answer:choice.card,accountBinding:initial.accountBinding};
     assert.equal((await send('beta','answer',c,answer)).status,409);
     const checked=await (await send('alpha','answer',c,answer)).json();assert.equal(checked.receipt.independent,true);
   }
   const next=await (await send('alpha','state',cfg,{},'__Host-nabu-practice='+'d'.repeat(64))).json();
   assert.ok(next.state.progress.every(l=>l.checked===1));
   const beta=await (await send('beta','state',cfg,{owner:'alpha',accountBinding:initial.accountBinding})).json();
   assert.ok(beta.state.progress.every(l=>l.checked===0));
   assert.equal((await (await send('alpha','state',{...cfg,person:'beginner'})).json()).state.progress.some(l=>l.checked>0),false);
   const guest=await (await send(null,'state',cfg)).json();assert.ok(guest.state.progress.every(l=>l.checked===0));
 }finally{db.close();}
});
