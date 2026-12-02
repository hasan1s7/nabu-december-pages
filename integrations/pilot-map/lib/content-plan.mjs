import bank from '../data/content-bank.json' with {type:'json'};
import pilot from '../data/susan-pilot.json' with {type:'json'};
import scaleExamples from '../data/scale-examples.json' with {type:'json'};
import {pilotSnapshot} from './pilot-map.mjs';

export const languageNames={en:'English',ar:'Arabic','zh-CN':'Mandarin',fr:'French',ru:'Russian',es:'Spanish',tr:'Turkish',de:'German',ko:'Korean',ja:'Japanese',it:'Italian',pt:'Portuguese',sw:'Swahili',he:'Hebrew'};
const cards={...bank.cards},sources={...bank.sources};
for(const entry of Object.values(scaleExamples)){
  sources[entry.source.id]=entry.source;
  for(const card of entry.cards)cards[card.id]=card;
}
const dayMs=86400000;
export const goals={
  ...Object.fromEntries(Object.entries(scaleExamples).map(([id,entry])=>[id,entry.goal])),
  teacher:{label:'Read a greeting',source:'s4',days:7},
  menu:{label:'Read a Chinese menu',source:'menu',days:3},
  station:{label:'Read film subtitles',source:'film',days:7},
  baba:{label:'Baba · 20 phrases in 3 days',source:'family',days:3},
  department:{label:'Arabic department · 90-day pilot',source:'family',days:90}
};
export const people={me:'My progress',beginner:'Starting from zero',susan:'Susan · recognizes teacher',scribe:'Can spell China and the US',returning:'Returning menu reader'};
const modes={read:'recognition',write:'recall',reply:'production',speak:'speaking'};
const targetRoot='r:国·country';
const day=(time,age)=>time-age*dayMs;
function known(card,mode,at,task,kind='correct'){
  return {card,mode,at,task,kind,source:'Fictional starting record',independent:true};
}
function seeds(person,now){
  if(person==='susan'){
    const r=pilotSnapshot('start').profiles['w:老师'].history[0];
    return [known('w:老师','recognition',day(now,1),r.taskLabel)];
  }
  if(person==='scribe')return ['w:中国','w:美国'].map(id=>known(id,'recall',day(now,1),'Spelled '+cards[id].form+' from an English cue'));
  if(person==='returning')return sources.menu.spans.map((s,i)=>known(s.id,'recognition',day(now,i===0?12:1),'Identified '+cards[s.id].form+' on an earlier menu'));
  return [];
}
export function configuration(raw={}){
  const config={goal:'menu',person:'me',aim:'read',seconds:90,...raw};
  if(!Object.hasOwn(goals,config.goal)||!Object.hasOwn(people,config.person)||!Object.hasOwn(modes,config.aim))throw Error('Invalid goal, learner or task.');
  config.days??=goals[config.goal].days;
  const total=sources[goals[config.goal].source].spans.filter(s=>s.id!==targetRoot).length;
  config.limit??=total;
  if(!Number.isInteger(config.limit)||config.limit<1||config.limit>total)throw Error('Invalid target count.');
  if(!Number.isInteger(config.days)||config.days<1||config.days>365||!Number.isInteger(config.seconds)||config.seconds<5||config.seconds>3600)throw Error('Budget must be 5–3600 seconds and horizon 1–365 days.');
  return config;
}
const tasks={recognition:[22,30],recall:[45,55],production:[75],speaking:[]};
const fresh={'w:谢谢':['谢谢你的帮助。','谢谢你来接我。'],'w:老师':['她是老师。','我的老师来了。'],
  'w:中国':['她来自中国。','他在中国工作。'],'w:德国':['他去了德国。','她住在德国。'],
  'r:国·country':['法国','英国']};
function termsFor(card){return Object.values(cards).filter(c=>c.language===card.language && c.id!==card.id && c.sense!==card.sense);}
function readingItem(card,source,v){
  if(card.examples)return card.examples[v];
  if(fresh[card.id])return fresh[card.id][v];
  if(source.id==='menu')return v===0?'今日特价：'+card.form+'　¥12':'两份'+card.form+'，谢谢。';
  return (v===0?'قال سامي: «':'كتبت نور: «')+card.form+'»';
}
function exercise(card,source,mode,v){
  const kind=mode==='production'?'reply':mode==='recall'?'type':'pick';
  const item=source.id+'.'+source.revision.slice(0,12)+'.'+encodeURIComponent(card.id)+'.'+mode+'.'+v+'.v1';
  const row={id:item,card:card.id,mode,seconds:tasks[mode][v],kind,variant:v,scope:'single-target',direction:mode==='recognition'?card.direction:'en→'+card.language};
  if(kind==='pick'){
    const chars=readingItem(card,source,v);const start=chars.toLocaleLowerCase(card.language).indexOf(card.form.toLocaleLowerCase(card.language));
    if(start<0)throw Error('Missing authored target occurrence.');
    const distractors=termsFor(card);
    if(distractors.length<2){
      for(const [i,sense] of (scaleExamples[source.id]?.distractors||[]).entries()){
        if(sense!==card.sense&&!distractors.some(c=>c.sense===sense))distractors.push({id:'alternative:'+source.id+':'+i,sense});
      }
    }const salt=[...item].reduce((a,c)=>a+c.codePointAt(0),0);
    const choices=[card,...[0,1].map((_,i)=>distractors[(salt+i)%distractors.length])];
    choices.push(...choices.splice(0,salt%3));
    return {...row,prompt:card.id===targetRoot?'What does the highlighted part contribute to this country name?':'What does the highlighted part mean here?',
      cue:chars,span:[start,start+card.form.length],options:choices.map(c=>({id:c.id,text:c.sense})),answer:card.id};
  }
  if(kind==='type')return {...row,prompt:'Write the '+languageNames[card.language]+' form from this cue.',cue:card.sense,answer:card.form};
  return {...row,prompt:'A classmate just returned your book. Write a short Mandarin reply thanking them.',cue:'Your classmate: 这是你的书。',answer:['谢谢','谢谢你','谢谢你还给我','谢谢你把书还给我','谢谢你帮我']};
}
function available(card,source,mode){
  if(mode==='speaking'||(mode==='production'&&card.id!=='w:谢谢')||(card.id===targetRoot&&mode!=='recognition'))return [];
  // A second written recall cue would merely repeat the same item.
  return (mode==='recall'?[45]:tasks[mode]).map((_,i)=>exercise(card,source,mode,i));
}
function proofLinks(personRows,target){
  if(target!==targetRoot)return [];
  return personRows.filter(e=>e.kind==='correct'&&e.independent&&e.mode==='recall'&&pilot.edges.some(([a,b,k])=>a===e.card&&b===target&&k==='e-root'))
    .filter((e,i,all)=>all.findIndex(r=>r.card===e.card)===i);
}
function clean(raw){const {answer,...item}=raw;return item;}
function latestIndependent(records){return records.filter(r=>r.independent && ['correct','incorrect'].includes(r.kind)).sort((a,b)=>b.at-a.at)[0];}
function phase(age){return Math.round((1-Math.cos(age*2*Math.PI/7))*5)/10;}
function graphFor(source, nodes, choice){
  const focus=new Set(nodes.map(n=>n.id));
  for(const r of choice?.related||[])focus.add(r.node);
  const sourceId=source.id==='s4'?'x:s4':'source:'+source.id;
  const original=new Map(pilot.nodes.map(n=>[n.id,n]));
  const graphNodes=[...focus].map(id=>{
    const n=nodes.find(v=>v.id===id), card=cards[id];
    const ordinal=source.spans.findIndex(s=>s.id===id);
    const theta=ordinal*2.399963;
    const position=original.get(id)?.position??{x:Math.cos(theta)*(.45+.036*ordinal),y:Math.sin(theta)*(.45+.036*ordinal),z:0};
    return {id,label:card.form,meaning:card.sense,position,role:id===choice?.card?'suggested':choice?.related.some(r=>r.node===id)?'anchor':n?.status==='covered'?'checked':'target'};
  });
  graphNodes.push({id:sourceId,label:source.id==='s4'?source.text:source.title,meaning:'Source',role:'source',position:original.get(sourceId)?.position??{x:0,y:0,z:.6}});
  const edges=nodes.filter(n=>!n.auxiliary).map(n=>({a:sourceId,b:n.id,type:'occurs in source'}));
  for(const [a,b,k] of pilot.edges)if(focus.has(a)&&focus.has(b)&&k==='e-root')edges.push({a,b,type:'contains this root sense'});
  return {nodes:graphNodes,edges};
}
function skillCounts(rows){
  return Object.fromEntries(['recognition','recall','production'].map(mode=>{
    const tested=rows.filter(r=>r.mode===mode&&r.independent&&['correct','incorrect'].includes(r.kind));
    return [mode,{attempts:tested.length,correct:tested.filter(r=>r.kind==='correct').length}];
  }));
}
const defaultGoals={en:'invite',ar:'department','zh-CN':'menu',fr:'bakery',ru:'bookclub',es:'exit',tr:'ferry',de:'workshop',ko:'campus',ja:'locker',it:'rehearsal',pt:'flat',sw:'market',he:'notice'};
export function progressMap(person,stored=[],now=Date.now()){
  const rows=[...seeds(person,now),...stored];
  return Object.entries(defaultGoals).map(([language,goalId])=>{
    const goal=goals[goalId],src=sources[goal.source];
    const targets=new Set(Object.values(sources).filter(s=>s.lang===language).flatMap(s=>s.spans.map(a=>a.id)));
    const history=rows.filter(r=>targets.has(r.card));
    const linked=new Set(history.filter(r=>r.independent&&['correct','incorrect'].includes(r.kind)).map(r=>r.card));
    return {language,name:languageNames[language],goal:goalId,title:goal.label,days:goal.days,
      exampleTargets:src.spans.filter(s=>s.id!==targetRoot).length,available:targets.size,checked:linked.size,
      targets:[...targets].map(id=>{
        const home=Object.keys(goals).find(k=>sources[goals[k].source].spans.some(s=>s.id===id));
        const own=history.filter(r=>r.card===id);
        return {id,label:cards[id].form,goal:home,dimensions:skillCounts(own),assisted:own.some(r=>!r.independent&&r.kind==='correct')};
      }),
      dimensions:skillCounts(history),hints:history.filter(r=>r.kind==='hint').length,
      assisted:history.filter(r=>!r.independent&&['correct','incorrect'].includes(r.kind)).length};
  });
}
export function plan(raw,stored=[],now=Date.now()){
  const config=configuration(raw), goal=goals[config.goal],source=sources[goal.source],mode=modes[config.aim];
  const spans=source.spans.filter(s=>s.id!==targetRoot).slice(0,config.limit);
  if(source.id==='film'&&spans.some(s=>s.id==='w:德国'))spans.push(source.spans.find(s=>s.id===targetRoot));
  const rows=[...seeds(config.person,now),...stored];
  const spent=stored.filter(r=>r.kind!=='hint'&&Math.floor(r.at/dayMs)===Math.floor(now/dayMs)).reduce((n,r)=>n+(r.seconds||0),0);
  const remaining=Math.max(0,config.seconds-spent);
  const options=[],nodes=[],counts={missing:0,due:0,covered:0,unavailable:0};let workload=0,reserve=0,untimed=0,tooShort=0;
  for(const span of spans){
    const card=cards[span.id], observed=rows.filter(e=>e.card===card.id), skillRows=observed.filter(e=>e.mode===mode);
    const recent=latestIndependent(skillRows), age=recent?Math.max(0,(now-recent.at)/dayMs):0;
    const auxiliary=card.id===targetRoot, related=proofLinks(rows,card.id);
    const status=recent?.kind==='correct'?(age>=7?'due':'covered'):'missing';
    const items=available(card,source,mode);
    const seen=new Set(stored.filter(r=>r.kind!=='hint').map(r=>r.item));
    const next=items.find(it=>!seen.has(it.id));
    if(!auxiliary){
      counts[status]++;if(!items.length)counts.unavailable++;
      if(status!=='covered'){if(next){workload+=next.seconds;reserve+=(items[next.variant+1]??next).seconds;if(next.seconds>config.seconds)tooShort++;}else untimed++;}
    }
    const dimensions=skillCounts(observed);
    nodes.push({...card,span,status,dimensions,history:observed,auxiliary});
    if(status==='covered'||!next||next.seconds>remaining||(auxiliary&&related.length<2))continue;
    const spacing=status==='due'?Math.min(age,30)+phase(age):0;
    const anchorRows=source.id==='s4'&&card.id==='w:谢谢'?rows.filter(e=>e.card==='w:老师'&&e.mode==='recognition'&&e.kind==='correct'&&e.independent):[];
    const proofs=auxiliary?related:anchorRows;
    const score=(recent?.kind==='incorrect'?140:status==='missing'?100:50)+spacing+(auxiliary?30:0);
    options.push({card:card.id,item:clean(next),score,related:proofs.map(r=>({node:r.card,task:r.task})),
      reason:auxiliary?'Two spelling checks share this exact root sense. Test its meaning separately.':anchorRows.length?'Susan recognized 老师 in an unaided check. 谢谢 shares this sentence and still needs its own check.':recent?.kind==='incorrect'?'The previous independent response missed this target. A different item is available.':status==='due'?'The last successful check was '+Math.floor(age)+' days ago. A fresh review fits this session.':'This source uses the target and the requested skill has no successful independent check.',
      age:Math.floor(age),wasDue:status==='due'});
  }
  const result=options.sort((a,b)=>b.score-a.score)[0]??null;
  const budget=remaining+config.seconds*(config.days-1);
  const reason=result?null:counts.covered===spans.filter(s=>s.id!==targetRoot).length?'The selected content already has current evidence for this task.':counts.unavailable?'This bank has no scored exercise for the remaining task.':untimed&&workload===0?'The available fresh items have been used. Return to the source or choose another goal.':'No eligible exercise fits this session.';
  const anchor=nodes.find(n=>n.id===result?.card)?.span??nodes[0].span;
  return {config,source,languageName:languageNames[source.lang],outcome:goal.outcome||({s4:'Understand who is being thanked.',menu:'Identify what to order from a printed menu.',film:'Follow the country names in the captions.',family:'Read a family phrase sheet.'})[source.id],mode,nodes,choice:result,reason,anchor,counts,
    last:stored.filter(e=>source.spans.some(s=>s.id===e.card)).slice(-4),
    pace:{days:config.days,budget,low:workload,high:workload+reserve,untimed,fit:untimed?'partial':tooShort?'short':workload+reserve<=budget?'fits':workload>budget?'over':'tight'},
    graph:graphFor(source,nodes,result),progress:progressMap(config.person,stored,now),remaining,spent,revision:'content-policy-1',clock:{interval:7,points:Array.from({length:22},(_,age)=>({day:age,weight:age+phase(age)}))}};
}
export function adjudicate(config,rows,{item,answer,action},time=Date.now()){
  const state=plan(config,rows,time), choice=state.choice;
  if(!choice||choice.item.id!==item)throw Error('This item is no longer current. Refresh the plan.');
  const src=state.source, card=cards[choice.card],obs=exercise(card,src,choice.item.mode,choice.item.variant);
  const prior=rows.filter(e=>e.item===item), hinted=prior.some(e=>e.kind==='hint');
  const base={item,card:card.id,mode:obs.mode,at:time,source:src.id,revision:src.revision,span:state.anchor,task:obs.prompt,seconds:obs.seconds,direction:obs.direction,sense:card.sense,
    exerciseSource:{id:obs.id,text:obs.cue,span:obs.span||null,provenance:'Nabu authored exercise v1',scope:obs.scope},
    trainingHelp:rows.filter(e=>e.card===card.id&&e.kind==='hint'&&e.item!==item).map(e=>e.item)};
  if(action==='hint')return {...base,kind:'hint',independent:false,note:card.form+' · '+card.roman+' · '+card.sense};
  if(action!=='answer'||typeof answer!=='string'||answer.length>250||!answer.trim())throw Error('Submit a valid response.');
  const normalize=s=>s.normalize('NFC').trim().replace(/[。.!！؟?،،]+$/u,'').trim();
  if(obs.kind==='pick'&&!obs.options.some(o=>o.id===answer))throw Error('Choose one of the offered answers.');
  const ok=Array.isArray(obs.answer)?obs.answer.includes(normalize(answer)):normalize(answer)===normalize(obs.answer);
  const kind=ok?'correct':obs.kind==='reply'?'unscored':'incorrect';
  return {...base,kind,independent:!hinted&&kind!=='unscored',note:kind==='unscored'?'Open wording needs human review.':(hinted?'With a clue · ':'Unaided · ')+kind};
}
