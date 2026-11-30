import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { motives, levels, goals, recommend, validPreferences } from '../welcome/recommend.mjs';

// Load the reader's shipped catalog rather than maintaining a parallel fixture.
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const catalogCode = html.slice(html.indexOf('const Catalog=(()=>{'), html.indexOf('const Session=(()=>{'));
const { LANGUAGE_REGISTRY: languages, CASES: cases } = runInNewContext(catalogCode + '\nCatalog', {URL});
let combinations = 0;
for (const {id: target} of languages) {
  for (const motive of Object.keys(motives)) for (const level of Object.keys(levels)) for (const goal of Object.keys(goals)) {
    const p = {target, motive, level, goal, known:['English']};
    assert(validPreferences(p, languages));
    const {c, mode} = recommend(p, cases);
    assert(cases.includes(c) && c.language === target && c.source.anchor && c.source.revision);
    assert(c.item.modality === 'reading');
    if (goal !== 'read') assert.equal(mode, goal);
    combinations++;
  }
}
console.log('PASS', combinations, 'preference combinations reach existing sources in', languages.length, 'languages');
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
