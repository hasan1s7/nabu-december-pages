import pilot from '../data/susan-pilot.json' with {type:'json'};
import {normalizeLearnerEvidence, projectLearnerProfiles, LEARNER_MODALITIES} from '../public/learner-profile.mjs';

const profileId = 'fixture.susan.pilot08';
const timeOrigin = Date.UTC(2026, 0, 1);
const dayMs = 86400000;
const stages = {
  start: {day:1, minute:0, visited:1, title:'A familiar word', detail:'Susan recognized 老师 (teacher). Its sentence gives her a way into 谢谢.'},
  help: {day:1, minute:2, visited:3, title:'A clue in the sentence', detail:'Susan opens the meaning of 谢谢 and saves the passage. Her check counts stay the same.'},
  check: {day:1, minute:3, visited:3, title:'The first unaided check', detail:'In 谢谢你的帮助。, Susan identifies the thanks without a hint. This is one contextual recognition check.'},
  week: {day:7, minute:1439, visited:23, title:'One week of exploration', detail:'Susan has read 谢谢 in several contexts. One meaning check was missed. Recall and production are still open questions.'},
  month: {day:30, minute:1439, visited:76, title:'A word she can retrieve', detail:'Susan can now retrieve 谢谢 from an English cue. Her first recall attempt was a miss.'},
  year: {day:365, minute:1439, visited:206, title:'The whole pilot is open', detail:'Susan has explored all 74 terms. She used 谢谢 in a dialogue, then missed a later recall cue.'},
};
const names = {w:'Term', x:'Sentence', r:'Root sense', h:'Character', p:'Pattern', c:'Category', s:'Source', t:'Word class'};
const cards = pilot.targets.map(target => ({
  id:target.nodeId, conceptId:target.senseId, language:target.language, glossLanguage:target.outputLanguage, context:'', form:target.form
}));
const [teacher, thanks] = cards;
// Authored fictional observations from the film. Each row is a separate item.
// Help and save are activity receipts and never enter the assessment ledger.
const tasks = {recognition:'Identify the meaning in a new sentence', recall:'Retrieve the Chinese term from an English cue', production:'Use the term in a new dialogue'};
const attempts = [
  [1,'recognition',1],[3,'recognition',0],[7,'recognition',1],[10,'recognition',1],
  [13,'recall',0],[17,'recall',1],[20,'recognition',1],[27,'recall',1],[30,'recognition',1],
  [55,'recognition',1],[78,'recall',1],[100,'production',0],[125,'production',1],[151,'recognition',1],
  [178,'recall',1],[205,'production',1],[240,'recognition',1],[267,'production',1],
  [281,'recall',1],[312,'recognition',1],[364,'recall',0]
];
function observation(card, day, minute, modality, correct, taskLabel) {
  const id = 'susan.' + day + '.' + minute;
  return {id, binding:{profileId,nodeId:card.id,language:card.language,glossLanguage:card.glossLanguage,conceptId:card.conceptId,context:card.context},
    day, at:timeOrigin+(day-1)*dayMs+minute*60000, modality, result:correct?'correct':'incorrect', assistance:'unaided',
    scope:'isolated', newContext:modality==='recognition', taskId:'item.'+id, taskLabel};
}
const observations = [
  observation(teacher,1,0,'recognition',1,'Interpret 老师 in 她是老师。'),
  ...attempts.map(([day,mode,ok])=>observation(thanks,day,day===1?3:720,mode,ok,day===1?'Interpret 谢谢 in 谢谢你的帮助。':tasks[mode]))
];
const ledger = normalizeLearnerEvidence({schemaVersion:1,profileId,timeOrigin,records:observations},
  {nodes:cards,sourceProfileId:profileId,profileId,provenance:'fictional'});
const activity = [
  {day:1,minute:1,kind:'help',label:'Opened the contextual meaning in 谢谢老师。'},
  {day:1,minute:2,kind:'save',label:'Saved the source sentence and exact 谢谢 span'}
];

export function pilotSnapshot(stage='start') {
  if (!Object.hasOwn(stages, stage)) return null;
  const {day,minute,visited,title,detail}=stages[stage];
  const cutoff=timeOrigin+(day-1)*dayMs+minute*60000;
  const profile={id:profileId,isDemo:true,nodes:cards,maxDay:365,learnerEvidence:{
    ...ledger,records:ledger.records.filter(record=>record.at<=cutoff)
  }};
  const view=projectLearnerProfiles(profile,{day,currentDay:365,now:cutoff});
  const profiles=Object.fromEntries(cards.map(card=>{
    const record=view.byNode.get(card.id);
    const dimensions=Object.fromEntries(LEARNER_MODALITIES.map(mode=>{
      const value=record.modalities[mode];
      return [mode,{correct:value.unaidedCorrect,tried:value.unaidedTotal,state:value.state}];
    }));
    return ['w:'+card.form,{dimensions,badge:record.badge,next:record.nextAction.title,history:record.history,
      binding:{account:profileId,card:card.id,sense:card.conceptId,from:card.language,to:card.glossLanguage},
      activity:card===thanks?activity.filter(event=>event.day<day || event.minute<=minute):[]}];
  }));
  const source=pilot.source;
  const anchored=profiles['w:老师'].dimensions.recognition.correct>0;
  const offered=anchored && profiles['w:谢谢'].dimensions.recognition.correct===0;
  return {schemaVersion:1, fictional:true,revision:pilot.pack,policy:'one-demonstrated-neighbour-v1',stage,day,title,detail,
    nodes:pilot.nodes.map(({visit,t,...node})=>({...node,kind:names[t],visited:visit<=visited})),edges:pilot.edges,profiles,
    visited,terms:pilot.nodes.filter(node=>node.t==='w'&&node.visit<=visited).length,
    bridge:{source,anchor:pilot.anchor,fresh:pilot.fresh,suggested:offered?'w:谢谢':null,
      reason:offered?'老师 has a successful meaning check. 谢谢 is the other indexed term in this sentence.':'Both indexed terms have a successful recognition check. This sentence offers no further target.'}};
}

export function readPilot(request) {
  if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
  const params=new URL(request.url).searchParams;
  if ([...params.keys()].some(key=>key!=='stage') || params.getAll('stage').length>1)
    return Response.json({error:'Choose a single replay stage.'},{status:400});
  const result=pilotSnapshot(params.get('stage')??'start');
  if (!result) return Response.json({error:'Unknown replay stage.'},{status:400});
  return new Response(request.method==='HEAD'?null:JSON.stringify(result),{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=60','X-Content-Type-Options':'nosniff'}});
}
