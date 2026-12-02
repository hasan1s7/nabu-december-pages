import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {bundledPacks} from '../reading/grammar-packs.mjs';
import {compilePack, findReadings, forSelection, boundTo, grammarBinding, validGrammarBinding} from '../reading/grammar.mjs';

const rows=bundledPacks.flatMap(p=>compilePack(p).rows);
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const html=read('index.html');
const {CASES}=vm.runInNewContext(html.slice(html.indexOf('const Catalog=(()=>{'),html.indexOf('const Session=(()=>{'))+';Catalog',{URL});
const fi=JSON.parse(read('reading/example-finnish.json'));
test('every linked source round-trips against the actual reader revision, anchor and text',()=>{
  for (const c of CASES) {
    assert(rows.some(r=>boundTo(r,c)), 'Missing grammar for '+c.id);
    assert(new Set(rows.filter(r=>r.language===c.language).map(r=>r.pattern.label)).size>=2, c.language);
  }
  for (const r of rows) {
    assert(validGrammarBinding(grammarBinding(r)),r.id);
    if (!r.source.reader) continue;
    const c=CASES.find(c=>boundTo(r,c));
    assert(c,r.id);
    for (const k of ['revision','anchor','sourceId','language']) assert(!boundTo(r,{...c,source:{...c.source,[k]:'changed'}}));
    assert(!boundTo(r,{...c,passage:{...c.passage,after:'changed'}}));
  }
});
test('question constraints and surface ambiguity survive lookup in either query language',()=>{
  const question='What’s the second-person singular of “concentrated” in Spanish?';
  for (const q of [question,'¿Cuál es la segunda persona del singular de concentrated en español?']) {
    assert.deepEqual(findReadings(rows,q).map(r=>r.form),['te concentraste','estás concentrado','estás concentrada','concentraste']);
  }
  assert.deepEqual(findReadings(rows,question,'fr'),[]);
  assert.deepEqual(findReadings(rows,question.replace('singular','plural')),[]);
  assert.deepEqual(findReadings(rows,'книги').map(r=>r.pattern.id),['genitive','nominative','accusative']);
  assert.equal(findReadings(rows,'كلمت').length,3);
  assert.equal(findReadings(rows,'كلّمتُ').length,1);
});
test('source-piece references express splits, reordered translations and zero counterparts',()=>{
  const fr=rows.find(r=>r.language==='fr'), zh=rows.find(r=>r.language==='zh');
  assert.deepEqual(grammarBinding(fr).spans,[[5,7],[13,16]]);
  const c=CASES.find(c=>boundTo(fr,c));
  assert.equal(forSelection(rows,c,{start:8,end:12,text:'boit'}).length,0);
  assert(!zh.source.translation.some(t=>t.ids.includes(zh.units[0])));
  const [r]=compilePack(fi).rows;
  assert.deepEqual(r.source.translation.map(t=>t.ids),[[0],[2],[],[1],[3]]);
  assert.equal(findReadings([r],'What is the inessive singular of house in Finnish?')[0],r);
});
test('an external pack can use a reordered question and the second of two identical forms',()=>{
  const raw=structuredClone(fi);
  raw.questionFrames=['{language} / {term} / {feature}'];
  raw.sources[0].parts=['talo ','talo']; raw.sources[0].translation=[{ids:[1],text:'house'}];
  raw.readings[0].units=[1];
  const [r]=compilePack(raw).rows;
  assert.equal(findReadings([r],'Finnish / house / inessive singular')[0],r);
  assert.deepEqual(grammarBinding(r).spans,[[5,9]]);
});
test('invalid alignments, language tags, duplicate and dangling IDs fail before use',()=>{
  for (const change of [
    p=>{p.language='a broken tag';},p=>p.readings.push(p.readings[0]),
    p=>{p.readings[0].units=[2,1];},p=>{p.sources[0].translation[0].ids=[5];},
    p=>{p.readings[0].pattern='absent';},p=>{p.readings[0].source='absent';},
    p=>{p.questionFrames=['{term}{term}'];},p=>{p.sources[0].parts[1]='\ud800';}
  ]) {
    const p=structuredClone(fi);change(p);assert.throws(()=>compilePack(p));
  }
  const b=grammarBinding(rows[0]);assert(!validGrammarBinding({...b,spans:[[1,99999]]}));
});
