// Pilot contributions are replayed, then deduplicated by the reviewer's participant code.
const intents=['unknown','interest','practice','both'];
const origins=['unknown','independent','recommended'];
export const validIntent=e=>intents.includes(e.intent)&&origins.includes(e.origin)&&(e.goal===undefined||(typeof e.goal==='string'&&e.goal.length<=120));
export function mediaURL(input) {
  const u=new URL(input);
  if(!['https:','http:'].includes(u.protocol)||u.username||u.password) throw Error('Use a public HTTP or HTTPS link.');
  u.hash='';
  for(const k of [...u.searchParams.keys()]) if(k.startsWith('utm_'))u.searchParams.delete(k);
  const video=u.hostname==='youtu.be'?u.pathname.slice(1):['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)&&u.pathname==='/watch'?u.searchParams.get('v'):null;
  if(video && /^[\w-]{11}$/.test(video))return 'https://www.youtube.com/watch?v='+video;
  return u.href;
}
export function validMedia(e){
  try{return validIntent(e)&&typeof e.url==='string'&&e.url.length<=1500&&mediaURL(e.url)===e.url&&
    typeof e.language==='string'&&e.language.length<=64&&Intl.getCanonicalLocales(e.language).length===1&&
    typeof e.title==='string'&&e.title.trim().length>0&&e.title.length<=150&&
    Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&e.end<=604800;}catch{return false;}
}
export function openMedia(e){
  const url=new URL(e.url);
  if(url.hostname==='www.youtube.com' && url.pathname==='/watch')url.searchParams.set('t',e.start+'s');
  else url.hash='t='+e.start+','+e.end;
  return url.href;
}
const sourceKey=s=>JSON.stringify([s.language,s.sourceId,s.revision,s.anchor]);
export function recordedOrigin(state,source){
  const key=sourceKey(source);
  for(const r of state.eventLog){
    const e=r.event;
    if(r.status!=='applied'||!e.source||sourceKey(e.source)!==key)continue;
    if(e.type==='source_opened' && e.origin==='recommended')return 'recommended';
    if(e.type==='save_intent' && e.origin!=='unknown')return e.origin;
  }
  return null;
}
export function observations(state,cases){
  const rows=new Map(), provenance=new Map(), catalog=new Map(cases.map(c=>[sourceKey(c.source),c]));
  for(const rec of state.eventLog){
    if(rec.status!=='applied')continue;
    const e=rec.event;
    if(e.type==='media_saved'){
      const source=JSON.stringify(['media',e.language,e.url]),key=JSON.stringify([source,e.start,e.end]);
      if(!provenance.has(source)&&e.origin!=='unknown')provenance.set(source,e.origin);
      const first=rows.get(key)?.origin;
      rows.set(key,{key,source,title:e.title,label:e.start+'–'+e.end+' s',language:e.language,url:openMedia(e),intent:e.intent,origin:first&&first!=='unknown'?first:e.origin,goal:e.goal||''});continue;
    }
    if(!e.source)continue;
    const key=sourceKey(e.source),c=catalog.get(key);if(!c)continue;
    if(!provenance.has(key) && e.origin && e.origin!=='unknown' && ['source_opened','save_intent'].includes(e.type))provenance.set(key,e.origin);
    if(e.type==='save'){
      if(!e.saved){rows.delete(key);continue;}
      if(!rows.has(key))rows.set(key,{key,source:JSON.stringify(['reader',c.language,c.source.sourceId,c.source.revision]),title:c.title,label:c.passage.before+c.passage.target+c.passage.after,language:c.language,url:'#'+new URLSearchParams({read:c.id,rev:c.source.revision,anchor:c.source.anchor}),intent:'unknown',origin:provenance.get(key)||'unknown',since:e.at});
    } else if(e.type==='save_intent'&&rows.has(key))Object.assign(rows.get(key),{intent:e.intent,origin:provenance.get(key)||e.origin,goal:e.goal||''});
  }
  for(const a of Object.values(state.attempts)){
    const row=rows.get(sourceKey(a.source));
    if(!row||a.openedAt<row.since||a.status!=='completed')continue;
    row.tried=true;
    if(a.evidenceEligible)row.outcome=a.correct?'correct':'incorrect';
  }
  return [...rows.values()].map(r=>({...r,sourceOrigin:provenance.get(r.source)||r.origin}));
}
export function review(cohort,n){
  const segments=new Map(),sources=new Map();
  for(const [participant,rows] of cohort){
    for(const r of rows){
      if(!sources.has(r.source))sources.set(r.source,new Set());
      if((r.sourceOrigin||r.origin)==='independent')sources.get(r.source).add(participant);
      if(!segments.has(r.key))segments.set(r.key,{...r,learners:0,independent:0,recommended:0,unknown:0,interest:0,practice:0,both:0,unspecified:0,tried:0,eligible:0,correct:0,goals:new Map()});
      const g=segments.get(r.key);g.learners++;g[r.origin]++;g[r.intent==='unknown'?'unspecified':r.intent]++;
      if(['both','practice'].includes(r.intent)&&r.goal){const goal=r.goal.normalize('NFC').trim().toLowerCase();g.goals.set(goal,(g.goals.get(goal)||0)+1);}
      if(r.tried)g.tried++;if(r.outcome){g.eligible++;if(r.outcome==='correct')g.correct++;}
    }
  }
  return [...segments.values()].map(g=>({...g,sourceDemand:sources.get(g.source).size,mediaReview:sources.get(g.source).size>=n,lessonReview:[...g.goals.values()].some(count=>count>=n)})).sort((a,b)=>Number(b.lessonReview||b.mediaReview)-Number(a.lessonReview||a.mediaReview)||b.learners-a.learners);
}
