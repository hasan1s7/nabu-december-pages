import {showBridge} from '../reading/bridge.mjs';
const card = document.querySelector('#card');
const language = document.querySelector('#language');
const scenario = document.querySelector('#scenario');
const key = 'nabu.public.sentence-replay.v1';
const phases = ['offer', 'help', 'returned', 'check', 'result', 'reviewed'];
let packs, pack, state;
let persistent = true;
const names = new Intl.DisplayNames(['en'], {type: 'language'});

function node(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}
function annotated(source, focus = false) {
  const {text, span} = source;
  if (text.slice(span.start, span.end) !== span.text) throw Error('The source revision differs from its recorded span.');
  const p = node('p', undefined, 'sentence');
  p.dir = 'auto'; p.lang = pack.sourceLanguage;
  const mark = node('mark', span.text);
  mark.tabIndex = -1;
  p.append(text.slice(0, span.start), mark, text.slice(span.end));
  if (focus) requestAnimationFrame(() => mark.focus());
  return p;
}
function initial(p, which) {
  const options = Object.keys(p.responses);
  for (let end = options.length - 1; end > 0; end--) {
    const index = Math.floor(Math.random() * (end + 1));
    [options[index], options[end]] = [options[end], options[index]];
  }
  return {revision:p.pack, which, phase:'offer', options, answer:null};
}
function valid(s, p) {
  if (!s || s.revision !== p.pack || !Object.hasOwn(p.states,s.which) || !phases.includes(s.phase)) return false;
  if (s.phase !== 'offer' && !p.states[s.which].offer) return false;
  if (!Array.isArray(s.options) || s.options.length !== Object.keys(p.responses).length ||
      new Set(s.options).size !== s.options.length || !s.options.every(o => Object.hasOwn(p.responses,o))) return false;
  return ['result','reviewed'].includes(s.phase) ? Object.hasOwn(p.responses,s.answer) : s.answer === null;
}
function save() {
  try { sessionStorage.setItem(key, JSON.stringify(state)); }
  catch { persistent = false; }
  if (!persistent) document.querySelector('.foot').textContent = 'Fictional evidence · this browser cannot retain the replay on refresh.';
}
function reset(p, which) {
  pack = p; state = initial(p,which); save(); draw();
}
function action(name, label, fn, primary = true) {
  const b = node('button',label,primary?'primary':'');
  b.type = 'button'; b.dataset.action = name; b.addEventListener('click', fn); return b;
}
function go(phase) { state.phase = phase; save(); draw(true); }
function details(source) {
  const d = node('details'); d.append(node('summary','Source and evidence'));
  d.append(node('p',source.provenance+' · '+source.sourceId+' · UTF-16 ['+source.span.start+', '+source.span.end+').'));
  d.append(node('p','Sense '+pack.target.senseId+' · '+pack.sourceLanguage+' → '+pack.helpLanguage+'.'));
  d.append(node('p','Source revision '+source.revisionId+'.'));
  return d;
}
function draw(focus = false) {
  const policy = pack.states[state.which];
  language.value = pack.sourceLanguage; scenario.value = state.which;
  scenario.options[0].textContent = 'Recognizes '+pack.knownForm;
  const isCheck = state.phase === 'check';
  document.querySelector('#settings').hidden = isCheck;
  document.querySelector('.intro').hidden = isCheck;
  card.replaceChildren();
  const heading = node('h2');
  heading.tabIndex = -1;
  const controls = node('div', undefined, 'actions');
  const source = isCheck || state.phase === 'result' ? pack.fresh : pack.source;
  if (isCheck) {
    heading.textContent = 'Fresh reading check';
    card.append(heading, annotated(source), node('p',pack.prompt));
    controls.lang = pack.helpLanguage;
    for (const text of state.options) controls.append(action('answer',text,() => {
      state.answer = text; go('result');
    },false));
    card.append(controls);
  } else if (state.phase === 'reviewed') {
    heading.textContent = 'Back at your word';
    card.append(heading, annotated(pack.source,focus),node('p',pack.responses[state.answer].after.reason));
    card.append(node('p','Recall and production: not assessed.','extra'));
    controls.append(action('again','Replay this starting state',() => reset(pack,state.which),false));
    card.append(controls,details(pack.source));
  } else if (state.phase === 'result') {
    const result = pack.responses[state.answer];
    heading.textContent = result.outcome === 'correct' ? 'Correct in this sentence' : 'Incorrect in this sentence';
    card.append(heading, annotated(source), node('p','You chose “'+state.answer+'”.'));
    card.append(node('p','Contextual recognition only. Earlier help: sentence translation and term gloss. Hints during this check: '+result.checkHelpCount+'.'));
    card.append(node('p',result.after.reason),node('p','Recall and production: not assessed.','extra'));
    controls.append(action('source','Return to '+pack.source.span.text,() => go('reviewed')));
    card.append(controls,details(source));
  } else {
    heading.textContent = !policy.offer ? 'No suggestion' :
      state.phase === 'help' ? pack.target.form : state.phase === 'returned' ? 'Back at your word' : 'Why '+pack.target.form+' next?';
    card.append(heading);
    if (policy.offer) card.append(annotated(source,focus && state.phase==='returned'));
    else { const p=node('p',source.text,'sentence'); p.lang=pack.sourceLanguage; p.dir='auto'; card.append(p); }
    const translation = node('p',pack.translation,'translation'); translation.lang = pack.helpLanguage;
    card.append(translation);
    if (state.phase === 'help') {
      const guide=node('div');card.append(guide);showBridge(guide,pack);
      const gloss=node('p',pack.target.meaning); gloss.lang=pack.helpLanguage; card.append(gloss);
      controls.append(action('return','Return to '+source.span.text,() => go('returned')));
    } else if (state.phase === 'returned') {
      card.append(node('p','The earlier gloss is recorded.'));
      controls.append(action('check','Try a fresh reading check',() => go('check')));
    } else {
      card.append(node('p',policy.reason),node('p','Recall and production: not assessed.','extra'));
      if (policy.offer) controls.append(action('help','Open contextual help',() => go('help')));
    }
    card.append(controls,details(source));
  }
  if (focus && !['returned','reviewed'].includes(state.phase)) heading.focus();
}
async function start() {
  const response = await fetch('./replay.json');
  if (!response.ok) throw Error('The authored replay is unavailable. Reload to try again.');
  packs = await response.json();
  for (const p of packs) language.add(new Option(names.of(p.sourceLanguage)+' → '+names.of(p.helpLanguage),p.sourceLanguage));
  let previous;
  try {previous = JSON.parse(sessionStorage.getItem(key));} catch {previous = null;}
  pack = packs.find(p=>valid(previous,p)) || packs[0];
  state = valid(previous,pack) ? previous : initial(pack,'teacher');
  language.addEventListener('change',()=>reset(packs.find(p=>p.sourceLanguage===language.value),'teacher'));
  scenario.addEventListener('change',()=>reset(pack,scenario.value));
  save(); draw();
}
start().catch(error=>card.replaceChildren(node('p',error.message)));

window.addEventListener('nabu-language',()=>{if(pack)draw();});
