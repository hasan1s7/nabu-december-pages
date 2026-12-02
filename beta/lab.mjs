import {lines} from './lines.mjs';

const names=new Intl.DisplayNames(['en'],{type:'language'});
const languages=new Map();
for(const [id,line] of Object.entries(lines)){
  const lang=id.startsWith('picture-')?'zh':id.split('-')[0];
  if(!languages.has(lang))languages.set(lang,[]);
  languages.get(lang).push({id,...line});
}
const titles=['Rebuild the line','Trace the subtitle','Catch the edit','Call the bridge','Change the scene'];
const $=id=>document.getElementById(id);
function el(tag,text){const n=document.createElement(tag);n.textContent=text;return n;}
function btn(label,fn){const b=el('button',label);b.onclick=fn;return b;}
function textLine(value,lang){const p=el('p',value);p.lang=lang;p.dir='auto';p.className='sentence';return p;}
function shuffled(a){
  const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}
  if(b.length>1 && b.every((v,i)=>v===a[i]))b.push(b.shift());return b;
}
let task=0,round=0,bridge;
const menu=$('menu'),box=$('exercise'),selector=$('language');
for(const code of [...languages.keys()].sort((a,b)=>names.of(a).localeCompare(names.of(b))))selector.add(new Option(names.of(code),code));
selector.value=languages.has(new URLSearchParams(location.search).get('lang'))?new URLSearchParams(location.search).get('lang'):'fr';
selector.onchange=()=>{round=0;render();};
titles.forEach((title,i)=>menu.append(btn(title,()=>{task=i;round=0;render();})));
function render(){
  const lang=selector.value,list=languages.get(lang),line=list[round%list.length],whole=line.parts.join(''),meaning=line.translation.map(t=>t.text).join(' ');
  box.replaceChildren(el('h3',titles[task]));
  [...menu.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===task)));
  const note=el('p',''), choices=el('div',''),feedback=el('p',''),next=btn('Try another round',()=>{round++;render();});
  choices.className='choices';next.hidden=true;box.append(note);
  function end(message){feedback.textContent=message;next.hidden=false;choices.querySelectorAll('button').forEach(b=>b.disabled=true);}
  const ids=line.parts.map((_,i)=>i);
  if(task===0){
    note.textContent='Use the meaning to rebuild the original sentence. Tap a piece again in the answer to undo it.';
    box.append(textLine(meaning,'en'));const answer=el('div','');answer.className='answer';answer.dir='auto';box.append(answer);
    const used=[],order=shuffled(ids);
    function update(){answer.replaceChildren();choices.replaceChildren();for(const i of used)answer.append(btn(line.parts[i].trim(),()=>{used.splice(used.indexOf(i),1);update();}));
      for(const i of order){const b=btn(line.parts[i].trim(),()=>{used.push(i);update();});b.disabled=used.includes(i);choices.append(b);}
      if(used.length===ids.length){answer.querySelectorAll('button').forEach(b=>b.disabled=true);end(used.map(i=>line.parts[i]).join('')===whole?'You reconstructed the source.':'Compare with the original: '+whole);}
    }update();
  }else if(task===1){
    const target=line.translation[round%line.translation.length],picked=new Set();note.textContent='Select every source piece linked to the quoted subtitle, then check your trace.';
    box.append(textLine('“'+target.text+'”','en'));for(const i of ids){const b=btn(line.parts[i].trim(),()=>{if(picked.has(i))picked.delete(i);else picked.add(i);b.setAttribute('aria-pressed',String(picked.has(i)));});b.setAttribute('aria-pressed','false');choices.append(b);}
    choices.append(btn('Check trace',()=>end(target.ids.length===picked.size&&target.ids.every(i=>picked.has(i))?'Exact authored alignment.':'This subtitle links to '+target.ids.map(i=>line.parts[i].trim()).join(' + ')+'.')));
  }else if(task===2){
    note.textContent='Read the original, then hide it. Find the one piece missing from the edited line.';
    const show=textLine(whole,lang);box.append(show);const missing=round%ids.length;
    choices.append(btn('Hide one piece',()=>{show.textContent=line.parts.map((p,i)=>i===missing?' ____ ':p).join('');choices.replaceChildren();
      for(const i of shuffled(ids))choices.append(btn(line.parts[i].trim(),()=>end(i===missing?'Restored: '+whole:'The missing piece was '+line.parts[missing].trim()+'. Original: '+whole)));}));
  }else if(task===3){
    const pack=bridge?.find(p=>p.sourceLanguage===lang||(lang==='zh'&&p.sourceLanguage==='zh-CN'));
    if(!pack){note.textContent='The sentence replay could not load. Reload to retry.';return;}
    const states=['teacher','neither','both'],s=states[round%3],v=pack.states[s];
    note.textContent='You choose the next move for this fictional learner. Use the evidence below.';
    box.append(textLine(pack.source.text,lang),el('p',({teacher:'Recognizes '+pack.knownForm+'. No evidence yet for '+pack.target.form+'.',neither:'Recognition has not been demonstrated for either term.',both:'Recognition is demonstrated for both terms.'})[s]));
    for(const [id,title] of [['teacher','Offer the target beside its known neighbor'],['neither','Wait for a demonstrated anchor'],['both','Look for a new target']])choices.append(btn(title,()=>end((s===id?'That matches the replay. ':'Compare with the replay. ')+(v.reason||('The known neighbor supports offering '+pack.target.form+'.')))));
  }else{
    note.textContent='Write a new sentence that changes one detail: the person, place, quantity, or time. Keep the rest of the message recognizable.';
    box.append(textLine(whole,lang),el('p',meaning));const draft=el('textarea','');draft.lang=lang;draft.dir='auto';draft.setAttribute('aria-label','Your changed sentence');box.append(draft);
    const lock=btn('Keep first draft',()=>{if(!draft.value.trim()){draft.focus();return;}draft.readOnly=true;choices.replaceChildren();feedback.textContent='Read the two versions to a partner. Can they identify the changed detail?';
      for(const t of ['Partner identified it','Meaning was unclear','No partner yet'])choices.append(btn(t,()=>end(t+'. Your first draft is preserved for this round.')));});choices.append(lock);
  }
  box.append(choices,feedback,next);
}
try{const response=await fetch('../sentences/replay.json');if(response.ok)bridge=await response.json();}catch{}
render();
