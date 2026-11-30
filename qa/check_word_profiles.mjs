import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {catalogIndex,conceptFor,languageForWord,wordHref,profileEvidence} from '../vocabulary/model.mjs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const {CASES}=runInNewContext(html.slice(html.indexOf('const Catalog=(()=>{'),html.indexOf('const Session=(()=>{'))+'\nCatalog',{URL});
const data=JSON.parse(readFileSync(new URL('../vocabulary/catalog.json',import.meta.url)));
const ids=catalogIndex(data,CASES);
const links=new Set();
for(const r of ids.values()){
  assert.deepEqual(Object.keys(r.terms).sort(),Object.keys(data.languages).sort());
  for(const [lang,label] of Object.entries(r.terms)){
    assert(data.languages[lang] && label.trim());
    const route=new URLSearchParams(wordHref(r.id,lang).slice(1));
    assert.equal(ids.get(route.get('word')).terms[route.get('lang')],label);
    links.add(route.toString());
  }
}
for(const [source,neighbors] of Object.entries(data.near)){
  assert(ids.has(source));assert.equal(neighbors.length,4);
  for(const n of neighbors)assert(ids.has(n)&&n!==source);
}
const empty={evidence:[],attempts:{},items:{},helpEvents:[],saves:{}};
for(const c of CASES)assert(profileEvidence(empty,CASES,conceptFor(c),languageForWord(c.language)).bound.includes(c));
const c=CASES.find(c=>c.id==='picture-water');
const evidence={...empty,evidence:[{itemId:c.item.id,itemRevision:c.item.revision,source:c.source,modality:'reading',skill:c.item.skill,scope:'one_exact_authored_item',assistance:'unaided',firstItemResponse:true,result:'correct'}]};
assert.equal(profileEvidence(evidence,CASES,'food.water','zh-CN').direct.length,1);
for(const [sense,language] of [['food.water','en'],['food.tea','zh-CN']])assert.equal(profileEvidence(evidence,CASES,sense,language).direct.length,0);
for(const delta of [{itemRevision:'different'},{assistance:'assisted'},{firstItemResponse:false},{scope:'compound'}]){
 assert.equal(profileEvidence({...empty,evidence:[{...evidence.evidence[0],...delta}]},CASES,'food.water','zh-CN').direct.length,0);
}
console.log(links.size+' unique term/language profiles, '+ids.size+' senses, '+Object.keys(data.languages).length+' languages, '+Object.keys(data.near).length+' embedded senses and '+CASES.length+' source bindings verified.');
