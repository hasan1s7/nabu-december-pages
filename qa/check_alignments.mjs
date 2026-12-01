import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {forPassage} from '../reading/guide.mjs';
import {arabicExample,bridgeLines} from '../reading/lines.mjs';
import {hebrewTea} from '../reading/curated.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const page=read('index.html');
const catalog=vm.runInNewContext(page.slice(page.indexOf('const Catalog=(()=>{'),page.indexOf('const Session=(()=>{'))+';Catalog',{URL});
for(const c of catalog.CASES){
  assert(forPassage(c),c.id);
  assert.equal(forPassage({...c,source:{...c.source,anchor:'different-anchor'}}),null);
  assert.equal(forPassage({...c,passage:{...c.passage,after:'changed'}}),null);
}
for(const pack of JSON.parse(read('sentences/replay.json')))assert.equal(bridgeLines[pack.sourceLanguage].parts.join(''),pack.source.text);
for(const l of Object.values(hebrewTea))assert.deepEqual([...new Set(l.flatMap(x=>x.ids))].sort(),[0,1,2,3,4]);
assert.deepEqual(arabicExample.translation[1].ids,[1,2]);assert.deepEqual(arabicExample.translation[2].ids,[1,4]);
const terms=JSON.parse(read('vocabulary/catalog.json')), readings=JSON.parse(read('reading/term-readings.json'));
let n=0;
for(const [id,,,,words] of terms.rows){
  for(const code of Object.keys(terms.languages)){
    assert(words[code]?.trim(),id+code);
    assert(readings[id][code]?.trim(),id+code);
    ++n;
  }
}
console.log('Passed 31 occurrence bindings, 14 sentence packs, 14 Hebrew meaning lines, overlapping Arabic units, and '+n+' vocabulary labels.');
