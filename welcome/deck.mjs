import {knownLanguages, shipped, chooseLanguage, interfaceLanguage, nativeName, languageSelect} from '../locale/settings.mjs';
import {motives, levels, goals, recommend} from './recommend.mjs';

const slides = [
  ['Motivation', 'What brings you here?', 'Read a passage, tap a word for a clue, then try it in a new sentence.', motives, 'motive'],
  ['Languages', 'Which language comes first?', 'Pick a language with passages in the reader today.'],
  ['Starting point', 'How does reading feel?', 'Go with your impression. You can change it later.', levels, 'level'],
  ['First goal', 'What would you like to do first?', 'Reading checks can record a response. Speaking and writing are self-guided here.', goals, 'goal']
];
const illustrations = [
  ['house','sun'], ['book','house'], ['water','sun'], ['book','water'], ['sun','book']
];
const $ = id => document.getElementById(id);
function element(tag, text, cls) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
export function createDeck({languages, cases, getPreferences, getAttempts, onLaunch, onSkip}) {
  const footer = document.querySelector('.footer-links');
  if (footer && !footer.querySelector('a[href="./sandbox/"]')) {
    const studio = element('a', 'Patrick’s sandbox');
    studio.href = './sandbox/';
    footer.prepend(studio);
  }
  const dialog = $('intro-deck'), fields = $('intro-fields'), form = $('intro-form'), title = $('intro-title');
  let page = 0, draft, pick;
  function choices(data, key) {
    const group = element('fieldset', '', 'intro-choices');
    group.append(element('legend', slides[page][1], 'visually-hidden'));
    for (const [value, name] of Object.entries(data)) {
      const label = element('label', '', 'intro-choice');
      const input = element('input');
      input.type = 'radio'; input.name = key; input.value = value; input.required = true;
      input.checked = draft[key] === value;
      input.addEventListener('change', () => { draft[key] = value; });
      label.append(input, element('span', name)); group.append(label);
    }
    fields.append(group);
  }
  function languageFields() {
    const target = element('select');
    target.id = 'intro-target'; target.required = true;
    target.add(new Option('Choose a language', ''));
    for (const l of languages) target.add(new Option(l.name === l.nativeName ? l.name : l.name + ' · ' + l.nativeName, l.id));
    target.value = draft.target || '';
    target.addEventListener('change', () => { draft.target = target.value; });
    const targetLabel = element('label', 'I want to learn'); targetLabel.htmlFor = target.id;
    const known = element('select'); known.id='intro-known';known.required=true;
    const options=shipped;
    languageSelect(known,options,draft.base||'','Select a language');
    const knownLabel=element('label','Languages I already use');knownLabel.htmlFor=known.id;
    const other=element('select');other.id='intro-add-language';
    const otherLabel=element('label','Add another language');otherLabel.htmlFor=other.id;
    const chosen=element('div','','intro-note');
    function sync() {
      languageSelect(other,[...new Set([...knownLanguages(),...draft.known])].filter(code=>!draft.known.includes(code)),'','Add another language');
      other.disabled=draft.known.length>=16;
      chosen.replaceChildren(...draft.known.map(code=>{
        if(code===draft.base)return element('span',nativeName(code)+' ');
        const remove=element('button',nativeName(code)+' ×');remove.type='button';
        remove.setAttribute('aria-label','Remove '+nativeName(code));remove.dataset.removeKnown=code;remove.translate=false;
        remove.addEventListener('click',()=>{draft.known=draft.known.filter(item=>item!==code);sync();});
        return remove;
      }));
    }
    known.addEventListener('change',()=>{
      draft.base=known.value;
      if(!draft.known.includes(draft.base) && draft.known.length>=16){known.value=draft.base=draft.known[0];return;}
      draft.known=[...new Set([draft.base,...draft.known])];
      chooseLanguage(draft.base);sync();
    });
    other.addEventListener('change',()=>{if(other.value)draft.known.push(other.value);sync();});
    fields.append(targetLabel,target,knownLabel,known,element('small','Menus and meanings'),otherLabel,other,chosen);sync();
  }
  function result() {
    pick = recommend(draft, cases, getAttempts());
    if (!pick) {
      title.textContent = 'Choose another language';
      $('intro-description').textContent = 'There are no passages for that language in this reader yet.';
      $('intro-next').hidden = true;
      return;
    }
    const language = languages.find(l => l.id === draft.target);
    title.textContent = pick.mode === 'check' ? 'Try a reading check.' : pick.c.title;
    $('intro-description').textContent = pick.reason;
    const source = element('div', '', 'intro-source');
    source.append(element('p', language.name + (pick.mode === 'check' ? ' · Reading check' : ' · Reader'), 'intro-source-label'));
    if (pick.mode !== 'check') {
      const line = element('p', pick.c.passage.before + pick.c.passage.target + pick.c.passage.after, 'intro-quote');
      line.lang = language.id; line.dir = language.dir;
      source.append(line);
    }
    source.append(element('p', pick.instruction));
    fields.append(source);
    if (pick.mode==='check'){
      const sourceFirst=element('button','Read the original passage first','intro-alternative');
      sourceFirst.type='button';
      sourceFirst.addEventListener('click',()=>{dialog.close();onLaunch(draft,{...pick,mode:'read'});});
      fields.append(sourceFirst);
    }
    $('intro-next').textContent = pick.label;
  }
  function render() {
    const done = page === slides.length;
    const spec = slides[page];
    dialog.dataset.slide = String(page);
    const [front, back] = illustrations[page];
    $('intro-front').src = './art/' + front + '.svg';
    $('intro-back').src = './art/' + back + '.svg';
    $('intro-kicker').textContent = done ? 'Your first step' : spec[0] + ' · ' + (page + 1) + ' of ' + slides.length;
    $('intro-progress').style.setProperty('--complete', (Math.min(page+1,slides.length)/slides.length*100) + '%');
    fields.replaceChildren();
    $('intro-back-button').hidden = page === 0;
    $('intro-next').hidden = false;
    $('intro-next').textContent = page === 3 ? 'Find my first step' : 'Continue';
    if (done) result();
    else {
      title.textContent = spec[1]; $('intro-description').textContent = spec[2];
      if (page === 1) languageFields(); else choices(spec[3], spec[4]);
      if (page === 0) fields.append(element('p', 'Your answers stay in this browser unless you export your session.', 'intro-note'));
    }
    dialog.scrollTop = 0;
    title.focus({preventScroll:true});
  }
  function open() {
    if (dialog.open) return;
    const saved = getPreferences();
    draft = saved ? structuredClone(saved) : {motive:'', target:'', known:[], level:'', goal:''};
    // Migrate previously typed language names when the learner edits them.
    const normalize=name=>shipped.find(code=>[code,nativeName(code),languages.find(l=>l.id===code)?.name].some(n=>n?.toLocaleLowerCase()===name.toLocaleLowerCase()))||name;
    draft.known=[...new Set(draft.known.map(normalize))];
    draft.base=draft.base || draft.known.find(code=>shipped.includes(code)) || '';
    pick=null;page=0;
    dialog.showModal(); render();
  }
  function skip() { dialog.close(); onSkip(); }
  dialog.addEventListener('cancel', e => { e.preventDefault(); skip(); });
  $('intro-skip').addEventListener('click', skip);
  $('intro-back-button').addEventListener('click', () => { if (page > 0) { page--; render(); } });
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (page===1 && (!draft.base||!draft.known.includes(draft.base)))return;
    if (page < slides.length) { page++; render(); return; }
    if (pick) { dialog.close(); onLaunch(draft, pick); }
  });
  return {open};
}
