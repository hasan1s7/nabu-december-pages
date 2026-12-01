import {wordGuide} from '../reading/profile.mjs';
import {catalogIndex, profileEvidence, sourceHref, wordHref} from './model.mjs';

const names={en:'English',ar:'العربية','zh-CN':'中文',fr:'Français',ru:'Русский',es:'Español',de:'Deutsch',it:'Italiano',ja:'日本語',ko:'한국어',pt:'Português',tr:'Türkçe',he:'עברית',sw:'Kiswahili'};
const make=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;return el;};
const skills={recognition:'Recognition',recall:'Recall',production:'Production'};
const caps=['Recognize','Recall','Produce'];
const size=24;
export function createVocabulary({root,cases,session,onPractice}) {
  const get=id=>root.querySelector('#v-'+id);
  let data,rows,loading,entry,lang='en',previousLang,skill='recognition',page=0,token=0,lastState='',list=[],animation;
  let query='',nextCase=null;
  let transit = [];
  function changeLabels(update, moving) {
    for (const cancel of transit) cancel();
    transit = [];
    const map=get('map');
    const animate=moving && !matchMedia('(prefers-reduced-motion: reduce)').matches && map.animate;
    const old = animate ? Array.from(map.querySelectorAll('#v-center,[data-neighbor]:not([hidden])')).map(el=>{
      const copy=make('span',el.textContent);
      copy.className='v-old-label';
      copy.setAttribute('aria-hidden','true');
      copy.lang=el.lang;copy.dir='auto';
      const box=el.getBoundingClientRect(),parent=map.getBoundingClientRect();
      Object.assign(copy.style,{left:(box.left-parent.left)+'px',top:(box.top-parent.top)+'px',
        width:box.width+'px',font:getComputedStyle(el).font});
      return copy;
    }) : [];
    update();
    if (!animate) return;
    for(const copy of old){
      map.append(copy);
      const fade=copy.animate([{opacity:.8},{opacity:0}],{duration:135,easing:'ease-out',fill:'forwards'});
      const remove=()=>{fade.cancel();copy.remove();};
      fade.onfinish=remove;transit.push(remove);
    }
    for(const node of map.querySelectorAll('#v-center,[data-neighbor]:not([hidden])')){
      const fade=node.animate([{opacity:0},{opacity:1}],{duration:190,easing:'ease-in-out'});
      transit.push(()=>fade.cancel());
    }
  }
  function resetList() {page=0;query=get('search').value.trim().toLocaleLowerCase();paintList();}
  function paintList(){
    const collator=new Intl.Collator(lang,{sensitivity:'base',numeric:true});
    list=[...rows.values()].filter(r=>r.terms[lang] &&
      (!query || (r.terms[lang]+' '+r.sense).toLocaleLowerCase().includes(query)))
      .sort((a,b)=>collator.compare(a.terms[lang],b.terms[lang])||a.id.localeCompare(b.id));
    page=Math.min(page,Math.max(0,Math.ceil(list.length/size)-1));
    const ul=get('list');ul.replaceChildren();
    for(const r of list.slice(page*size,(page+1)*size)){
      const li=document.createElement('li'),a=make('a',r.terms[lang]);
      a.lang=lang;a.dir='auto';a.href=wordHref(r.id,lang);
      if(r.id===entry?.id)a.setAttribute('aria-current','true');
      li.append(a,make('small',r.sense));ul.append(li);
    }
    get('count').textContent=list.length?(page*size+1)+'–'+Math.min((page+1)*size,list.length)+' of '+list.length.toLocaleString():'No matching words';
    get('prev').disabled=!page;get('next').disabled=(page+1)*size>=list.length;
  }
  function paintEvidence(force=false){
    if(!entry)return;
    const {state,identity,blocked}=session();
    const key=[identity,state.eventLog.length,blocked,lang,entry.id,skill].join('/');
    if(!force&&key===lastState)return;
    lastState=key;
    const e=profileEvidence(state,cases,entry.id,lang);
    const observed=!blocked&&e.direct.length>0;
    const score=get('score'),detail=get('detail'),history=get('history');
    get('dimension').textContent=skills[skill];
    root.querySelectorAll('[data-v-skill]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vSkill===skill)));
    root.querySelectorAll('[data-ring]').forEach(r=>{
      r.dataset.observed=String(r.dataset.ring==='recognition'&&observed);
      r.dataset.selected=String(r.dataset.ring===skill);
    });
    score.textContent=blocked?'Session paused':skill==='recognition'&&observed?
      e.direct.filter(x=>x.result==='correct').length+' of '+e.direct.length:'Not assessed';
    detail.textContent=blocked?'Reload the current reader session to see its evidence.':
      skill==='recognition'&&observed?'Correct on independent contextual recognition checks in this reader session.':
      skill==='recognition'?'No independent recognition response is recorded for this sense in this language.':
      skill==='recall'?'Unaided retrieval has not been assessed for this sense in this language.':
      'Independent use has not been assessed for this sense in this language.';
    history.replaceChildren();
    if(!blocked&&skill==='recognition'){
      const labels=[[e.assisted.length,'assisted response'],[e.repeated.length,'repeat response'],[e.compounds.length,'compound check'],[e.help,'clue opened'],[e.saves,'passage saved']];
      for(const [n,label] of labels)if(n)history.append(make('li',n+' × '+label));
      for(const response of e.direct){const c=e.bound.find(c=>c.item.id===response.itemId);history.append(make('li',(response.result==='correct'?'Correct':'Incorrect')+' · '+c.title+' · '+new Date(response.at).toLocaleDateString()));}
    }
    const sources=get('sources');sources.replaceChildren();
    for(const c of e.bound){const a=make('a','Read '+c.passage.target+' in its passage');a.href=sourceHref(c);sources.append(a);}
    if(!e.bound.length)sources.append(make('span','No linked reader check for this sense yet.'));
    const attempts=Object.values(state.attempts);
    nextCase=e.bound.find(c=>!attempts.some(a=>state.items[a.itemKey]?.id===c.item.id && state.items[a.itemKey]?.revision===c.item.revision));
    get('practice').hidden=blocked || !nextCase || skill!=='recognition' || !!state.activeAttemptId;
  }
  function paintMap(){
    const graph=get('map');const title=entry.terms[lang];
    get('center').textContent=title||'—';get('center').lang=lang;
    const pairs=data.bridges[entry.id]||[];
    const neighbors=data.near[entry.id] || [...new Set(pairs.map(p=>p[0]))];
    const visible=neighbors.map(id=>rows.get(id)).filter(x=>x?.terms[lang]).slice(0,4);
    const tags=graph.querySelectorAll('[data-neighbor]');
    tags.forEach((el,i)=>{
      const r=visible[i];el.hidden=!r;graph.querySelector('[data-spoke="'+i+'"]').style.visibility=r?'visible':'hidden';
      if(r){el.textContent=r.terms[lang];el.lang=lang;el.dir='auto';el.href=wordHref(r.id,lang);el.title=r.sense;}
    });
    get('map-caption').textContent=visible.length?(data.near[entry.id]?'Nearby senses by multilingual vector similarity.':'Related senses from the authored vocabulary graph.'):'This sense has no published neighbours in this language.';
  }
  async function open(route){
    const ticket=++token;
    get('status').textContent=rows?'':'Loading vocabulary…';
    try{
      data=await (loading??=fetch(new URL('./catalog.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('catalog');return r.json();}));
    }catch{loading=null;if(ticket===token)get('status').textContent='Vocabulary could not load. Reopen Vocabulary to retry.';return;}
    if(ticket!==token)return;
    if(!rows){
      rows=catalogIndex(data,cases);
      for(const [code,label] of Object.entries(data.languages)){const o=make('option',names[code]===label?label:label+' · '+(names[code]||code));o.value=code;get('language').append(o);}
    }
    const next=route.get('lang')||'en',id=route.get('word')||'food.water';
    const word=rows.get(id);
    if(!word||!Object.hasOwn(data.languages,next)){
      entry=null;get('content').hidden=true;get('status').textContent='This word or language is unavailable.';get('recover').hidden=false;return;
    }
    const changed=entry&&lang!==next;
    if(changed)previousLang=lang;
    const prior=entry;entry=word;lang=next;
    if(!prior || prior.id!==id)skill='recognition';
    get('recover').hidden=true;get('content').hidden=false;get('status').textContent='';
    get('language').value=lang;
    get('swap').hidden=!previousLang||previousLang===lang;
    get('swap').textContent=previousLang?'↔ '+(names[previousLang]||data.languages[previousLang]):'';
    get('swap').setAttribute('aria-label','Switch back to '+(data.languages[previousLang]||''));
    get('name').textContent=word.terms[lang] || word.sense;
    wordGuide(get('reading'),id,lang,word.terms[lang]);
    get('name').lang=word.terms[lang]?lang:'en';get('name').dir='auto';
    get('meta').textContent=data.languages[lang]+' · '+word.sense+(word.terms[lang]?'':' · Translation unavailable');
    get('provenance').textContent=data.near[entry.id]?'Shipped multilingual graph · authored vocabulary.':'Authored vocabulary.';
    if (['sw','he'].includes(lang) || entry.topic==='reader') get('provenance').textContent+=' Draft equivalent · native review pending.';
    get('original').hidden=entry.id!=='food.water';
    if(changed){page=0;get('search').value='';query='';}
    changeLabels(paintMap,changed);paintList();paintEvidence(true);
    if(changed||prior?.id!==id){
      animation?.cancel();
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches && get('identity').animate)
        animation=get('identity').animate([{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:190,easing:'ease-out'});
      get('announcement').textContent=(word.terms[lang]||'Translation unavailable')+' · '+data.languages[lang];
    }
  }
  const go=code=>{if(entry&&code!==lang)location.hash=wordHref(entry.id,code).slice(1);};
  get('practice').addEventListener('click',()=>{if(nextCase&&!get('practice').hidden)onPractice(nextCase);});
  get('language').addEventListener('change',e=>go(e.target.value));
  get('swap').addEventListener('click',()=>go(previousLang));
  get('search').addEventListener('input',resetList);
  get('prev').addEventListener('click',()=>{page--;paintList();});
  get('next').addEventListener('click',()=>{page++;paintList();});
  root.querySelectorAll('[data-v-skill]').forEach((b,i)=>{
    b.textContent=caps[i];b.addEventListener('click',()=>{skill=b.dataset.vSkill;paintEvidence(true);});
  });
  return {open,refresh:paintEvidence,leave(){token++;for(const cancel of transit)cancel();transit=[];}};
}
