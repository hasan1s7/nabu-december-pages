import {motives, levels, goals, recommend, englishListed} from './recommend.mjs';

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
function knownList(text) {
  const parts = text.normalize('NFC').split(/[,،、;；，]/u).map(x => x.trim()).filter(Boolean);
  return parts.filter((s, i) => parts.findIndex(t => t.toLocaleLowerCase() === s.toLocaleLowerCase()) === i);
}
export function createDeck({languages, cases, getPreferences, getAttempts, onLaunch, onSkip}) {
  const footer = document.querySelector('.footer-links');
  if (footer && !footer.querySelector('a[href="./sandbox/"]')) {
    const studio = element('a', 'Patrick’s sandbox');
    studio.href = './sandbox/';
    footer.prepend(studio);
  }
  const dialog = $('intro-deck'), fields = $('intro-fields'), form = $('intro-form'), title = $('intro-title');
  let page = 0, draft, pick, languageText = '';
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
    const known = element('input');
    known.id = 'intro-known'; known.type = 'text'; known.maxLength = 300; known.dir = 'auto';
    known.placeholder = 'e.g. Arabic, English'; known.value = languageText;
    known.addEventListener('input', () => { languageText = known.value; known.setCustomValidity(''); });
    const knownLabel = element('label', 'Languages I already use (optional)'); knownLabel.htmlFor = known.id;
    const note = element('p', 'Include any languages, separated by commas. The reader currently gives clues in English.', 'intro-note');
    note.id = 'intro-language-note'; known.setAttribute('aria-describedby', note.id);
    fields.append(targetLabel, target, knownLabel, known, note);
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
    if ((draft.known.length || pick.mode === 'check') && !englishListed(draft.known)) {
      fields.append(element('p', 'Clues and check questions are in English.', 'intro-note'));
    }
    if (pick.mode === 'check') {
      const sourceFirst = element('button', 'Read the original passage first', 'intro-alternative');
      sourceFirst.type = 'button';
      sourceFirst.addEventListener('click', () => { dialog.close(); onLaunch(draft, {...pick, mode:'read'}); });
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
    languageText = draft.known.join(', '); pick = null; page = 0;
    dialog.showModal(); render();
  }
  function skip() { dialog.close(); onSkip(); }
  dialog.addEventListener('cancel', e => { e.preventDefault(); skip(); });
  $('intro-skip').addEventListener('click', skip);
  $('intro-back-button').addEventListener('click', () => { if (page > 0) { page--; render(); } });
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (page === 1) {
      draft.known = knownList(languageText);
      if (draft.known.length > 16 || draft.known.some(s => s.length > 60 || /[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(s))) {
        const input = $('intro-known'); input.setCustomValidity('Use up to 16 language names, each 60 characters or fewer.'); input.reportValidity(); return;
      }
    }
    if (page < slides.length) { page++; render(); return; }
    if (pick) { dialog.close(); onLaunch(draft, pick); }
  });
  return {open};
}
