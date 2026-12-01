const asset=name=>fetch(new URL(name,import.meta.url)).then(r=>{if(!r.ok)throw Error('Reading asset unavailable');return r.json()});
let readings, terms, alignments, sounds;
export async function phonetics(){return sounds??=asset('phonetics.json').catch(e=>{sounds=null;throw e});}
export function translatedLines(){return alignments??=asset('translations.json').catch(e=>{alignments=null;throw e})}
export async function termFor(sense,lang){
  const index=await (terms??=asset('../vocabulary/catalog.json').then(data=>new Map(data.rows.map(([id,,,,t])=>[id,t]))).catch(e=>{terms=null;throw e}));
  return index.get(sense)?.[lang==='zh'?'zh-CN':lang];
}
export async function romanized(sense,lang){
  const values=await (readings??=asset('term-readings.json').catch(e=>{readings=null;throw e}));
  return values[sense]?.[lang==='zh'?'zh-CN':lang];
}
