// These authored bindings are reviewed by source ID. A spelling match cannot attach a result.
const concepts = {
  'zh-two-volumes':'reader.two-books','ko-two-books':'reader.two-books',
  'tr-three':'reader.three-books','ja-three-books':'reader.three-books','pt-three':'reader.three-books',
  'it-negation':'reader.i-dont-drink','pt-negation':'reader.i-dont-drink',
  'picture-water':'food.water', 'picture-book':'work.book', 'picture-house':'home.house',
  'picture-sun':'nature.sun', 'picture-bank':'city.bank', 'sw-tea':'food.tea', 'he-tea':'food.tea',
  'en-left-direction':'travel.left','ar-she-pronoun':'reference.she', 'ar-books-number':'work.book',
  'ru-poor-folk-books':'work.book', 'zh-yesterday':'time.yesterday','tr-yesterday':'time.yesterday',
  'ja-yesterday':'time.yesterday','ko-yesterday':'time.yesterday', 'ru-tomorrow':'time.tomorrow',
  'fr-tomorrow':'time.tomorrow','it-tomorrow':'time.tomorrow','de-tomorrow':'time.tomorrow'
};
const compound = new Set(['zh-two-volumes','fr-negation','es-no-hay','tr-three','ko-two-books',
  'ja-three-books','it-negation','pt-three','pt-negation']);
export const conceptFor = c => concepts[c.id] || 'passage.' + c.id;
export const languageForWord = code => code === 'zh' ? 'zh-CN' : code;
export const wordHref = (id, lang) => '#' + new URLSearchParams({word:id,lang:languageForWord(lang)});
export const sourceHref = c => '#' + new URLSearchParams({read:c.id,rev:c.source.revision,anchor:c.source.anchor});
const sourceKey = s => JSON.stringify([s?.language,s?.sourceId,s?.revision,s?.anchor]);

export function catalogIndex(data,cases) {
  const rows = new Map(data.rows.map(([id,sense,kind,topic,terms])=>[id,{id,sense,kind,topic,terms}]));
  for (const c of cases) {
    const id=conceptFor(c), lang=languageForWord(c.language);
    if (!rows.get(id)?.terms[lang]) throw Error('Missing reader sense: '+c.id);
  }
  return rows;
}

export function profileEvidence(state, cases, id, lang) {
  const bound=cases.filter(c=>conceptFor(c)===id && languageForWord(c.language)===lang);
  const direct=[], assisted=[], repeated=[], compounds=[];
  const matches=(entry,c)=>sourceKey(entry.source)===sourceKey(c.source) &&
    entry.itemId===c.item.id && entry.itemRevision===c.item.revision;
  for(const c of bound) {
    for(const e of state.evidence) {
      if(!compound.has(c.id) && matches(e,c) && e.modality==='reading' && e.skill===c.item.skill &&
        e.scope==='one_exact_authored_item' && e.firstItemResponse && e.assistance==='unaided') direct.push(e);
    }
    for(const a of Object.values(state.attempts)) {
      const item=state.items[a.itemKey];
      if(a.status!=='completed' || !item || item.id!==c.item.id || item.revision!==c.item.revision ||
        sourceKey(item.source)!==sourceKey(c.source)) continue;
      if(compound.has(c.id)) compounds.push(a);
      else if(a.repeated) repeated.push(a);
      else if(a.assistance==='assisted') assisted.push(a);
    }
  }
  const isBound=s=>bound.some(c=>sourceKey(c.source)===sourceKey(s));
  return {bound,direct,assisted,repeated,compounds,
    help:state.helpEvents.filter(h=>isBound(h.source)).length,
    saves:Object.values(state.saves).filter(s=>s.saved&&isBound(s.source)).length};
}
