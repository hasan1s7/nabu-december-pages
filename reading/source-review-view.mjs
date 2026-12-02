import {mediaURL,openMedia,observations,review} from './source-review.mjs';
export function setupSourceReview({session,cases,emit,restore,allowed}){
  const $=id=>document.getElementById(id), dlg=$('source-review-dialog'), imported=new Map();
  const current=()=>session(), localCode=()=>'session:'+current().id;
  const rows=()=>observations(current().state,cases);
  const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
  function paint(){
    const local=rows(), cohort=new Map(imported);
    // Loading a session into the reader must not add that participant twice.
    if(![...cohort.values()].some(v=>v.id===current().id))cohort.set(localCode(),{id:current().id,rows:local});
    const n=$('review-threshold').valueAsNumber;
    const area=$('review-queue');area.replaceChildren();
    if(!Number.isInteger(n)||n<1||n>10000){area.textContent='Choose a threshold from 1 to 10,000.';return;}
    for(const r of review(new Map([...cohort].map(([k,v])=>[k,v.rows])),n)){
      const card=el('article',''),link=el('a',r.title+' · '+r.language);link.href=r.url;
      if(r.url.startsWith('#'))link.onclick=()=>dlg.close();
      else{link.target='_blank';link.rel='noopener noreferrer';}
      const label=el('p',r.label);label.dir='auto';label.lang=r.language;
      card.append(link,label,el('strong',[r.mediaReview&&'Review source for catalog',r.lessonReview&&'Review segment for a lesson'].filter(Boolean).join(' · ')||'Below review threshold'),
        el('p',r.sourceDemand+' independent finders across this source. Segment discovery: '+r.independent+' independent, '+r.recommended+' Nabu-recommended, '+r.unknown+' unspecified.'),
        el('p','Reason saved: '+r.interest+' interest only, '+r.practice+' practice only, '+r.both+' both, '+r.unspecified+' unspecified.'),
        el('p',r.goals.size?'Practice goals: '+[...r.goals].map(([goal,n])=>goal+' ('+n+')').join(', '):'No specific practice goal recorded.'),
        el('p',r.tried+' of '+r.learners+' savers completed a check after saving. '+r.eligible+' gave an independent first response; '+r.correct+' of those were correct.'));
      area.append(card);
    }
    if(!area.children.length)area.textContent='Save a passage or a media segment to see its counts here.';
    $('review-cohort').textContent=imported.size+' imported participant snapshots. Reimporting a code replaces its snapshot.';
  }
  $('open-source-review').onclick=()=>{if(allowed()){dlg.showModal();paint();}};
  $('close-source-review').onclick=()=>dlg.close();
  $('review-threshold').oninput=paint;
  $('media-segment').onsubmit=e=>{
    e.preventDefault();const form=e.target, f=new FormData(form),msg=$('media-message');msg.textContent='';
    try{
      const data={url:mediaURL(f.get('url')),title:f.get('title').trim(),language:Intl.getCanonicalLocales(f.get('language').trim())[0],start:Number(f.get('start')),end:Number(f.get('end')),goal:f.get('sourceGoal').trim(),intent:f.get('intent'),origin:f.get('origin')};
      if(data.end<=data.start)throw Error('Choose an end time after the start.');
      if(!allowed()||!emit('media_saved',data))throw Error('The segment could not be saved.');
      const a=el('a','Open saved moment');a.href=openMedia(data);a.target='_blank';a.rel='noopener noreferrer';msg.replaceChildren(a);paint();
    }catch(err){msg.textContent=err.message;}
  };
  $('review-import').onsubmit=async e=>{
    e.preventDefault();const f=new FormData(e.target),file=f.get('file'),code=f.get('participant').trim(),status=$('review-import-status');
    try{
      if(!code||code.startsWith('session:')||file.size>1000000)throw Error('Use a participant code and a reader session export under 1 MB.');
      const result=restore(await file.text());if(!result.ok)throw Error('This file could not be replayed as a Nabu reader session.');
      const id=result.report.sessionId;
      if([...imported].some(([k,v])=>k!==code&&v.id===id))throw Error('That session is already associated with another participant code.');
      imported.set(code,{id,rows:observations(result.state,cases)});paint();status.textContent='Loaded '+code+'.';
    }catch(err){status.textContent=err.message;}
  };
}
