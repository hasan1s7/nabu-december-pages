import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { motives, levels, goals, recommend, validPreferences, englishListed } from '../welcome/recommend.mjs';

// Load the reader's shipped catalog rather than maintaining a parallel fixture.
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const catalogCode = html.slice(html.indexOf('const Catalog=(()=>{'), html.indexOf('const Session=(()=>{'));
const { LANGUAGE_REGISTRY: languages, CASES: cases } = runInNewContext(catalogCode + '\nCatalog', {URL});
let combinations = 0;
for (const {id: target} of languages) {
  const available = cases.filter(c => c.language === target);
  const asAttempt = c => ({source:c.source, itemId:c.item.id, itemRevision:c.item.revision});
  const histories = [[], available.slice(0,1).map(asAttempt), available.map(asAttempt)];
  for (const motive of Object.keys(motives)) for (const level of Object.keys(levels)) for (const goal of Object.keys(goals)) {
    for (const known of [[], ['English'], ['العربية']]) for (const history of histories) {
      const p = {target, motive, level, goal, known};
      assert(validPreferences(p, languages));
      const {c, mode, label, reason} = recommend(p, cases, history);
      assert(available.includes(c) && c.source.anchor && c.source.revision && label && reason);
      assert.equal(c.item.modality, 'reading');
      if (goal === 'check') {
        const fresh = available.filter(item => !history.some(attempt => attempt.source === item.source));
        assert.equal(mode, fresh.length ? 'check' : 'read');
        if (fresh.length) assert(fresh.includes(c));
      } else if (goal !== 'read') {
        assert.equal(mode, goal);
      } else if (level === 'new' || level === 'unsure') {
        assert.equal(mode, known[0] !== 'العربية' ? 'guided' : c.id.startsWith('picture-') ? 'picture' : 'read');
      } else assert.equal(mode, 'read');
      combinations++;
    }
  }
}
console.log('PASS', combinations, 'preference, language-support and item-history combinations across', languages.length, 'languages');
const base = {target:'zh', motive:'travel', level:'new', goal:'read', known:['English']};
assert.equal(recommend(base, cases).mode, 'guided');
assert.equal(recommend({...base, known:['Français']}, cases).mode, 'picture');
assert.equal(recommend({...base, target:'fr', known:['العربية']}, cases).mode, 'read');
assert.equal(recommend({...base, target:'unsupported'}, cases), null);
assert.equal(recommend({...base, motive:'stories'}, cases).c.id, 'picture-book');
assert.equal(recommend({...base, level:'reader'}, cases).mode, 'read');
for (const patch of [{goal:['read']}, {target:'xx'}, {known:['English\n']}, {motive:'constructor'}, {mastery:1}]) {
  assert(!validPreferences({...base, ...patch}, languages));
}
const target = cases.find(c => c.id === 'he-tea');
const check = {...base, target:'he', goal:'check'};
const attempt = {source:target.source, itemId:target.item.id, itemRevision:target.item.revision};
assert.equal(recommend(check, cases, [attempt]).mode, 'read');
assert.equal(recommend(check, cases, [{...attempt, source:{...attempt.source, anchor:'another'}}]).mode, 'check');
console.log('PASS motivation, language support, unsupported targets, validated self-report and exact-item freshness');

for (const value of ['en-US', 'EN-gb', 'en-Latn-CA', 'inglés', 'English']) {
  assert(englishListed([value]), value);
}
for (const value of ['en-', 'en-???', 'engagement', 'english-speaking', 'fr-CA', '中文']) {
  assert(!englishListed([value]), value);
}
assert(!englishListed([]));
console.log('PASS English language tags, localized names, invalid prefixes and omitted support language');
