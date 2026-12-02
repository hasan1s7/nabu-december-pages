import test from 'node:test';
import assert from 'node:assert/strict';
import {pilotSnapshot,readPilot} from '../lib/pilot-map.mjs';
const target='w:谢谢';
const allStages=['start','help','check','week','month','year'];
const asRequest=url=>new Request('https://test.invalid/api/pilot-map'+url);
test('all pilot nodes and typed edges remain fixed while exploration advances',()=>{
  const first=pilotSnapshot();const ids=new Set(first.nodes.map(n=>n.id));
  assert.equal(ids.size,206);assert.equal(first.edges.length,424);
  assert.equal(first.nodes.filter(n=>n.kind==='Term').length,74);
  assert.ok(first.edges.every(([a,b,kind])=>ids.has(a)&&ids.has(b)&&kind));
  assert.ok(new Set(first.nodes.map(n=>n.position.z)).size>2);
  const layout=s=>s.nodes.map(n=>[n.id,n.position]);
  let previous=[];
  for(const [i,stage] of allStages.entries()){
    const state=pilotSnapshot(stage);
    assert.deepEqual(layout(state),layout(first));assert.deepEqual(state.edges,first.edges);
    const visited=state.nodes.filter(n=>n.visited).map(n=>n.id);
    assert.ok(previous.every(id=>visited.includes(id)));previous=visited;
    assert.equal(visited.length,[1,3,3,23,76,206][i]);assert.equal(state.terms,[1,2,2,5,36,74][i]);
  }
});
test('hint and save keep the ladder unchanged; the fresh item changes contextual recognition only',()=>{
  const [start,help,check]=allStages.slice(0,3).map(pilotSnapshot);
  assert.deepEqual(start.profiles[target].dimensions,help.profiles[target].dimensions);
  assert.deepEqual(help.profiles[target].activity.map(e=>e.kind),['help','save']);
  assert.deepEqual(check.profiles[target].activity,help.profiles[target].activity);
  assert.equal(help.bridge.suggested,target);assert.equal(check.bridge.suggested,null);
  assert.deepEqual(check.profiles[target].dimensions.recognition,{correct:1,tried:1,state:'independent'});
  assert.equal(check.profiles[target].dimensions.recall.state,'unassessed');assert.equal(check.profiles[target].dimensions.production.state,'unassessed');
  assert.equal(check.profiles[target].history[0].newContext,true);
  assert.notEqual(check.bridge.source.revisionId,check.bridge.fresh.revisionId);
  for(const src of [check.bridge.source,check.bridge.fresh])assert.equal(src.text.slice(src.span.start,src.span.end),'谢谢');
});
test('counts derive from dated observations and rewinding hides later results',()=>{
  for(const [stage,combined] of [['week',[[2,3],[0,0],[0,0]]],['month',[[5,6],[2,3],[0,0]]],['year',[[9,10],[5,7],[3,4]]],['week',[[2,3],[0,0],[0,0]]]]){
    const s=pilotSnapshot(stage);const p=s.profiles[target];
    assert.ok(p.history.every(e=>e.day<=s.day));assert.deepEqual(Object.values(p.dimensions).map(v=>[v.correct,v.tried]),combined);
    assert.equal(s.profiles['r:面·face'],undefined);assert.equal(s.profiles['r:面·noodle'],undefined);
    assert.equal(Object.keys(s.profiles).length,2);
  }
});
test('read-only public endpoint rejects arbitrary profiles, ambiguous parameters and invalid stages',async()=>{
  for(const query of ['?stage=toString','?stage=year&stage=week','?account=susan','?stage=tomorrow'])assert.equal(readPilot(asRequest(query)).status,400);
  assert.equal(readPilot(new Request(asRequest(''),{method:'POST'})).status,405);
  assert.equal(await readPilot(new Request(asRequest(''),{method:'HEAD'})).text(),'');
  const data=await readPilot(asRequest('?stage=month')).json();assert.equal(data.fictional,true);assert.equal(data.terms,36);
});
