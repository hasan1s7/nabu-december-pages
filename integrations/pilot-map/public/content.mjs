import {createMapRenderer3D} from './map-renderer-3d.mjs';
const $=id=>document.getElementById(id);
const el=(type,text='')=>{const n=document.createElement(type);n.textContent=text;return n;};
const fields=['goal','person','aim','seconds'];
const initial=new URLSearchParams(location.search);
for(const id of fields)if([...$(id).options].some(o=>o.value===initial.get(id)))$(id).value=initial.get(id);
let accountBinding=null,state,renderer,inspected,active,lastSpot,busy=false,allLanguages=false,jumpTarget=null,overrides={};
for(const id of ['days','limit'])if(/^\d{1,3}$/.test(initial.get(id)||''))overrides[id]=Number(initial.get(id));
const minutes=s=>s<60?s+' sec':Number((s/60).toFixed(1))+' min';
const skillName={recognition:'Contextual recognition',recall:'Cued written recall',production:'Constrained written production',speaking:'Spoken production'};
function config(){return {...Object.fromEntries(fields.map(k=>[k,k==='seconds'?Number($(k).value):$(k).value])),...overrides};}
function locked(value){
  busy=value;
  for(const control of document.querySelectorAll('#settings select,#try,#apply,#response button,#retry'))control.disabled=value;
  $('ready').setAttribute('aria-busy',String(value));
}
async function request(action='state',extra={}){
  if(busy)return;
  locked(true);$('notice').textContent='';$('retry').hidden=true;
  try{
    const response=await fetch('/api/content-practice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,config:config(),accountBinding,...extra})});
    const body=await response.json();
    if(!response.ok)throw Error(body.error||'Unable to load the next exercise.');
    accountBinding=body.accountBinding;state=body.state;
    const signed=body.accountScope==='account';
    $('identity').hidden=false;
    $('identity').querySelector('span').textContent=signed?'Signed in · Your personal map follows your account.':'Guest practice · Progress stays with this browser.';
    $('sign').href=(signed?'/signout-with-chatgpt':'/signin-with-chatgpt')+'?return_to='+encodeURIComponent(location.pathname+location.search);
    $('sign').textContent=signed?'Sign out':'Sign in for an account map';
    render();
    if(body.receipt){
      if(action==='hint')$('hint-line').textContent=body.receipt.note+' · Help recorded';
      else{
        lastSpot={source:state.source.id,span:body.receipt.span};$('question').close();
        $('receipt').textContent=body.receipt.note+' · '+skillName[body.receipt.mode]+'.';
        $('back').hidden=false;
      }
    }
    const url=new URL(location.href);url.search=new URLSearchParams(config()).toString();history.replaceState(null,'',url);
  }catch(error){
    if($('question').open)$('question').close();
    $('ready').hidden=true;$('retry').hidden=false;$('notice').textContent=error.message;
  }finally{locked(false);if(!state?.choice)$('try').disabled=true;
    if($('question').open&&$('hint-line').textContent)$('reveal').disabled=true;}
}
function highlighted(text,a,b){
  const mark=el('mark',text.slice(a,b)),fragment=document.createDocumentFragment();
  fragment.append(document.createTextNode(text.slice(0,a)),mark,document.createTextNode(text.slice(b)));return fragment;
}
function showSource(span,focus=false){
  const src=state.source,lines=src.text.split('\n');let offset=0;
  $('passage').replaceChildren(...lines.map((line,i)=>{
    const p=el('p');p.lang=src.lang;p.dir=['ar','he'].includes(src.lang)?'rtl':'ltr';
    if(i===span.line){p.append(highlighted(line,span.start-offset,span.end-offset));p.tabIndex=-1;p.id='spot';}
    else p.textContent=line;
    offset+=line.length+1;return p;
  }));
  const clip=$('media').querySelector('video');
  if(clip&&src.times){const t=src.times[span.line][0];if(focus||clip.paused){clip.currentTime=t;clip.pause();}}
  if(focus){$('spot').focus({preventScroll:true});$('spot').scrollIntoView({block:'nearest'});}
}
function badge(dimensions){
  if(!dimensions)return;
  return Object.fromEntries(Object.entries(dimensions).map(([mode,v])=>[mode,v.correct?'independent':v.attempts?'attempted':'unassessed']));
}
function openGoal(goal,target=null){
  if(busy)return;
  $('goal').value=goal;overrides={};allLanguages=false;jumpTarget=target;lastSpot=null;
  $('receipt').textContent='';$('back').hidden=true;request();
}
function graphClick(id){
  if(allLanguages){
    for(const lang of state.progress){
      if(id==='lang:'+lang.language){openGoal(lang.goal);return;}
      const target=lang.targets.find(n=>n.id===id);if(target){openGoal(target.goal,target.id);return;}
    }
  }else if(state.nodes.some(n=>n.id===id))inspect(id);
}
function overviewScene(){
  const nodes=[],edges=[];
  state.progress.forEach((lang,i)=>{
    const t=i*2.399963,r=.32+.16*Math.sqrt(i);
    const center={x:r*Math.cos(t),y:r*Math.sin(t),z:.3*Math.sin(i*1.9)},id='lang:'+lang.language;
    nodes.push({id,label:lang.name,languageName:lang.name,color:'#22583f',saved:true,showLabel:true,position:center,learningBadge:badge(lang.dimensions)});
    lang.targets.forEach((target,j)=>{
      const a=j*2.399963,rad=.06+.032*Math.sqrt(j);const seen=Object.values(target.dimensions).some(m=>m.attempts>0);
      nodes.push({id:target.id,label:target.label,languageName:lang.name,color:'#39795c',ghost:!seen,showLabel:seen,position:{x:center.x+rad*Math.cos(a),y:center.y+rad*Math.sin(a),z:center.z+.03*(j%3)},learningBadge:badge(target.dimensions)});
      edges.push({a:id,b:target.id,color:'#476951',opacity:seen?.65:.28});
    });
  });
  return {nodes,edges,selectedId:inspected,neighbors:new Set()};
}
function showGraph(){
  if(!renderer)renderer=createMapRenderer3D({canvas:$('graph'),labels:$('labels'),onSelect:graphClick});
  $('scope').setAttribute('aria-pressed',String(allLanguages));$('scope').textContent=allLanguages?'This source':'All languages';
  $('graph-title').textContent=allLanguages?'Progress across languages':'Source connections';
  if(allLanguages){renderer.setScene(overviewScene());$('edge-list').textContent='Select a language or a target to open its source. Skill indicators reflect the selected learner.';return;}
  const colors={suggested:'#24664a',source:'#835d28',anchor:'#2b7576',checked:'#46754c',target:'#708174'};
  const ns=state.graph.nodes.map(n=>({...n,color:colors[n.role],ghost:n.role==='target',saved:true,learningBadge:badge(state.nodes.find(v=>v.id===n.id)?.dimensions),languageName:n.meaning}));
  renderer.setScene({nodes:ns,edges:state.graph.edges.map(e=>({...e,color:e.type==='contains this root sense'?'#a56f33':'#356c4e',opacity:.65})),selectedId:inspected,neighbors:new Set(state.choice?.related.map(r=>r.node)||[])});
  const root=state.graph.edges.filter(e=>e.type==='contains this root sense');
  $('edge-list').textContent=root.length?root.map(e=>e.a.slice(2)+' contains 国').join(' · '):'Lines connect this source to the target occurrences. Drag to rotate.';
}
function inspect(id){
  const n=state.nodes.find(v=>v.id===id);if(!n)return;
  inspected=id;$('inspect').value=id;
  const d=n.dimensions;
  $('node-data').textContent=Object.entries(d).map(([k,v])=>k+' · '+(v.attempts?v.correct+'/'+v.attempts:'not assessed')).join('   |   ');
  if(n.history.length){let last=n.history.at(-1);$('node-data').append(el('p',last.task+' · '+(last.note||last.kind)));}
  showGraph();
}
function render(){
  const {source,config:c,choice,pace}=state;
  $('ready').hidden=false;$('source-title').textContent=source.title;$('source-type').textContent=source.kind+' · '+state.languageName;$('outcome').textContent=state.outcome;
  if($('media').dataset.source!==source.id){
    $('media').replaceChildren();$('media').dataset.source=source.id;
    if(source.media){const v=el('video');v.src=source.media;v.controls=true;v.preload='metadata';v.muted=true;v.playsInline=true;v.setAttribute('aria-label','Silent station film with Mandarin captions');$('media').append(v);}
  }
  showSource(state.anchor);$('source-foot').textContent=source.origin+' · '+state.nodes.filter(n=>!n.auxiliary).length+' selected targets';
  const target=state.nodes.find(n=>n.id===choice?.card);
  $('next-title').textContent=target?[target.form,target.roman].filter(Boolean).join(' · '):'Return to the content';
  $('reason').textContent=choice?.reason||state.reason;
  $('evidence').textContent=choice?[skillName[choice.item.mode],minutes(choice.item.seconds),...choice.related.map(e=>e.task)].join(' · '):'';
  $('try').hidden=!choice;
  $('days').value=c.days;$('limit').max=source.spans.filter(s=>s.id!=='r:国·country').length;$('limit').value=c.limit;
  $('estimate').textContent=pace.untimed?'Timing covers available exercises only. '+pace.untimed+' target(s) lack a fresh scored item.':
     pace.high?'Estimated exercise time · '+minutes(pace.low)+' to '+minutes(pace.high)+'.':'All selected targets have current evidence for this task.';
  $('capacity').textContent=minutes(state.remaining)+' available today · '+minutes(pace.budget)+' across '+pace.days+' days. '+({over:'Even one pass exceeds this allowance.',tight:'One pass fits. A second pass may need more time.',fits:'Both planned passes fit.',partial:'A complete estimate is unavailable.',short:'An item needs a longer daily session.'})[pace.fit];
  $('inspect').replaceChildren(...state.nodes.map(n=>new Option([n.form,n.roman].filter(Boolean).join(' · '),n.id)));
  inspect(state.nodes.some(n=>n.id===jumpTarget)?jumpTarget:choice?.card||state.nodes[0].id);jumpTarget=null;
  $('all-progress').replaceChildren(...state.progress.map(lang=>{
    const tr=el('tr'),cell=el('td'),button=el('button',lang.name+' · '+lang.title);button.onclick=()=>openGoal(lang.goal);cell.append(button);tr.append(cell,el('td',lang.exampleTargets),el('td',lang.days));
    for(const value of Object.values(lang.dimensions))tr.append(el('td',value.attempts?value.correct+' / '+value.attempts:'Not assessed'));
    tr.append(el('td',lang.hints+' / '+lang.assisted));return tr;
  }));
  const ns='http://www.w3.org/2000/svg',line=document.createElementNS(ns,'polyline');
  line.setAttribute('points',state.clock.points.map(p=>(7+p.day*11.6)+','+(56-p.weight*2.2)).join(' '));line.setAttribute('fill','none');line.setAttribute('stroke','#357657');line.setAttribute('stroke-width','3');$('curve').replaceChildren(line);
}
function question(){
  const item=state.choice.item;active=item.id;
  $('hint-line').textContent=state.nodes.find(n=>n.id===item.card).history.find(h=>h.item===item.id&&h.kind==='hint')?.note||'';
  $('task-meta').textContent=skillName[item.mode]+' · '+minutes(item.seconds);
  $('prompt').textContent=item.prompt;
  const targetLanguage=item.kind==='pick'||item.kind==='reply';$('cue').dir=targetLanguage&&['ar','he'].includes(state.source.lang)?'rtl':'auto';
  $('cue').replaceChildren(item.span?highlighted(item.cue,...item.span):document.createTextNode(item.cue));$('answers').replaceChildren();
  if(item.options)for(const o of item.options){
    const b=el('button',o.text);b.type='button';b.onclick=()=>request('answer',{item:active,answer:o.id});$('answers').append(b);
  }else{
    const input=el('input');input.className='typed';input.autocomplete='off';input.maxLength=250;input.id='typed';input.placeholder='Your response';input.setAttribute('aria-label','Your written response');input.dir='auto';
    const submit=el('button','Submit response');submit.type='submit';$('answers').append(input,submit);
  }
  $('reveal').disabled=!!$('hint-line').textContent;
  $('question').showModal();
}
$('response').onsubmit=e=>{e.preventDefault();const answer=$('typed')?.value;if(answer?.trim())request('answer',{item:active,answer});};
$('reveal').onclick=()=>request('hint',{item:active});$('cancel').onclick=()=>$('question').close();$('try').onclick=question;
$('inspect').onchange=()=>inspect($('inspect').value);$('labels').onclick=e=>{const id=e.target.closest('[data-select]')?.dataset.select;if(id)graphClick(id);};
$('scope').onclick=()=>{allLanguages=!allLanguages;showGraph();renderer.reset();};
$('reset').onclick=()=>renderer?.reset();$('retry').onclick=()=>request();
$('back').onclick=()=>{if(lastSpot?.source===state.source.id)showSource(lastSpot.span,true);};
for(const id of fields)$(id).onchange=()=>{if(id==='goal')overrides={};lastSpot=null;$('receipt').textContent='';$('back').hidden=true;request();};
$('apply').onclick=()=>{if(!$('days').reportValidity()||!$('limit').reportValidity())return;overrides={days:Number($('days').value),limit:Number($('limit').value)};request();};
request();

window.addEventListener('pageshow',e=>{if(e.persisted){$('ready').hidden=true;if($('question').open)$('question').close();request();}});
