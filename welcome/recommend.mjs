export const motives = {
  people: 'Family & friends', travel: 'Travel & everyday life',
  stories: 'Books & stories', study: 'Work & study', curious: 'Just exploring'
};
export const levels = {
  new: 'I’m just starting', words: 'I recognize some words',
  reader: 'I can follow a passage', unsure: 'I’m not sure yet'
};
export const goals = {
  read: 'Understand a passage', check: 'Check what I recognize',
  speak: 'Say something aloud', write: 'Write a line of my own'
};

// Editorial tags describe the source text. A preference never marks a word known.
const interests = {
  people: ['es-letter', 'ko-yesterday', 'ar-she-pronoun', 'picture-house', 'sw-tea', 'he-tea', 'fr-negation', 'pt-negation', 'it-negation'],
  travel: ['picture-water', 'en-left-direction', 'zh-yesterday', 'de-tomorrow', 'fr-tomorrow', 'it-tomorrow', 'ru-tomorrow', 'tr-yesterday', 'es-no-hay', 'sw-tea', 'he-tea'],
  stories: ['ru-poor-folk-books', 'picture-book', 'es-letter', 'en-river-bank', 'ja-yesterday', 'ko-two-books', 'pt-three', 'tr-three', 'ar-books-number'],
  study: ['zh-two-volumes', 'picture-book', 'ar-she-pronoun', 'ja-three-books', 'ko-two-books', 'ar-books-number', 'pt-three', 'tr-three']
};
const scenes = {
  people: 'a passage about people or daily life', travel: 'an everyday situation',
  stories: 'a passage connected to reading or storytelling', study: 'a passage connected to work or study'
};
const actions = {
  guided: ['Open with a clue', 'Read the sentence with its contextual clue.'],
  picture: ['Open the illustrated clue', 'Use the picture beside the word, then read the sentence again. An English clue is also available.'],
  read: ['Open the passage', 'Read the whole line first. Tap the highlighted word if you want a clue.'],
  check: ['Start the reading check', 'Choose a meaning in a new sentence before opening a hint.'],
  speak: ['Open a line to say aloud', 'Read the line aloud once. Speaking practice here is self-guided and unscored.'],
  write: ['Open a writing model', 'Read the line, then write one of your own on paper. You can save the source as a model. Writing is unscored.']
};
const englishNames = new Set(['english', 'en', 'eng']);
if (typeof Intl.DisplayNames === 'function') {
  for (const locale of ['ar','de','es','fr','he','it','ja','ko','pt','ru','sw','tr','zh']) {
    englishNames.add(new Intl.DisplayNames([locale], {type:'language'}).of('en').toLocaleLowerCase());
  }
}
export function englishListed(known) {
  return known.some(language => englishNames.has(language.toLocaleLowerCase()));
}
export function validPreferences(p, languages) {
  return Boolean(p && ((!Object.hasOwn(p,'base') && Object.keys(p).length === 5) || (Object.keys(p).length === 6 && typeof p.base === 'string' && languages.some(l=>l.id===p.base) && Array.isArray(p.known) && p.known.includes(p.base))) &&
    languages.some(l => l.id === p.target) &&
    typeof p.motive === 'string' && Object.hasOwn(motives, p.motive) &&
    typeof p.level === 'string' && Object.hasOwn(levels, p.level) && typeof p.goal === 'string' && Object.hasOwn(goals, p.goal) &&
    Array.isArray(p.known) && p.known.length <= 16 && p.known.every(s => typeof s === 'string' && s.length > 0 && s.length <= 60 && s === s.trim() && !/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(s)));
}
export function recommend(p, catalog, attempts = []) {
  const candidates = catalog.filter(c => c.language === p.target);
  if (!candidates.length) return null;
  const used = c => attempts.some(a => a.itemId === c.item.id && a.itemRevision === c.item.revision &&
    a.source.language === c.language && a.source.sourceId === c.source.sourceId && a.source.revision === c.source.revision && a.source.anchor === c.source.anchor);
  const fresh = candidates.filter(c => !used(c));
  const pool = p.goal === 'check' && fresh.length ? fresh : candidates;
  const tags = interests[p.motive] || [];
  function score(c) {
    const index = tags.indexOf(c.id);
    let weight = index < 0 ? 0 : 10 - index / 100;
    if (p.level === 'new' && c.id.startsWith('picture-')) weight += 2;
    if (p.level === 'reader' && c.id === 'ru-poor-folk-books') weight += 2;
    return weight;
  }
  const c = pool.reduce((best, next) => score(next) > score(best) ? next : best);
  let mode = p.goal;
  if (mode === 'check' && !fresh.length) mode = 'read';
  if (mode === 'read' && ['new', 'unsure'].includes(p.level) && p.goal !== 'check') mode = 'guided';
  const sourceFirst = mode === 'guided' && !p.base && p.known.length > 0 && !englishListed(p.known);
  if (sourceFirst) mode = c.id.startsWith('picture-') ? 'picture' : 'read';
  const match = tags.includes(c.id);
  let reason = match ? 'Your interest points to ' + scenes[p.motive] + '.'
    : 'This passage is available in your chosen language.';
  if (p.goal === 'check' && !fresh.length) reason = 'You’ve opened every available check in this language. Revisit a source passage.';
  else if (sourceFirst) reason += mode === 'picture' ? ' You can start with the illustration.' : ' Start in the original language. English clues are optional.';
  else if (mode === 'guided') reason += ' A clue gives you a place to start.';
  else if (mode === 'check') reason += ' This reading check is new to this session.';
  const [label, baseInstruction] = actions[mode];
  let instruction = baseInstruction;
  if (mode === 'speak' && p.level === 'new') instruction = 'Start by saying the highlighted word, then read the line aloud. This speaking activity is unscored.';
  if (mode === 'write' && p.level === 'new') instruction = 'Look at the reading and meaning first. Then try writing one part. Writing is unscored.';
  return {c, mode, label, instruction, reason};
}
