import {hebrewTea,arabicReadings} from './curated.mjs';
import {lines, arabicExample} from './lines.mjs';
import {interfaceLanguage} from '../locale/settings.mjs';


export function drawGuide(root, entry, language, dir, {translations, target, phonetic, selectedUnits, glossLanguage, verbatimGloss = false, onSelect} = {}) {
  root.replaceChildren();
  const buttons = [];
  function highlight(ids, active) {
    for (const other of buttons) {
      const linked = other.dataset.units && other.dataset.units.split(',').some(i => ids.includes(Number(i)));
      other.setAttribute('aria-pressed', String(other === active || Boolean(linked)));
    }
  }
  function row(label, fragments, code, direction, style, verbatim = false) {
    const group=document.createElement('div'); group.className='guide-row';
    const caption=document.createElement('small'); caption.textContent=label;
    const content=document.createElement('div'); content.dir=direction;
    content.className='guide-text '+style; if(code)content.lang=code;
    for(const [ids,text] of fragments) {
      if (verbatim) content.append(text.slice(0, text.length - text.trimStart().length));
      const b=document.createElement('button'); b.type='button'; b.textContent=text.trim();
      b.lang=code; b.dir='auto'; b.translate=false; b.dataset.units=ids.join(','); b.setAttribute('aria-pressed','false');
      b.addEventListener('click',()=>{highlight(ids,b);onSelect?.(ids,b);});
      buttons.push(b);
      content.append(b,document.createTextNode(verbatim ? text.slice(text.trimEnd().length) : ' '));
    }
    group.append(caption,content);root.append(group);
  }
  const indexed=parts=>parts.map((t,i)=>[[i],t]);
  row('Original',indexed(entry.parts),language,dir,'original',true);
  if(entry.pronunciation || phonetic) {
    row(phonetic?'Pronunciation · IPA':'Latin reading',indexed(phonetic||entry.pronunciation),language+'-Latn','ltr','reading');
  }
  const base=interfaceLanguage();
  const curated=entry===lines['he-tea']?hebrewTea:entry===arabicExample?arabicReadings:null;
  const supplied=curated?.[base] || translations?.[base];
  const meaning=supplied||entry.translation;
  row(glossLanguage || supplied || base === 'en' ? 'Meaning' : 'Meaning · English',meaning.map(t=>[t.ids,t.text]),glossLanguage || (supplied ? base : 'en'),'auto','meaning',verbatimGloss);
  const note=entry.note;
  if(note) {const p=document.createElement('p');p.textContent=note;root.append(p);}
  const match=target && entry.parts.findIndex(p=>p.trim().replace(/[.!?。،,、…]+$/u,'')===target);
  if (selectedUnits) {highlight(selectedUnits);return;}
  const initial = typeof match === 'number' && match >= 0 ? match : 0;
  highlight([initial],buttons[initial]);
}
// The consumer binds a guide only to the exact revision, anchor and full text.
export function forPassage(c) {
  const r=lines[c.id];const text=c.passage.before+c.passage.target+c.passage.after;
  if (!r || r.parts.join('')!==text) return null;
  const legacy=c.id==='ru-poor-folk-books';
  if(c.source.revision!==(legacy?'rvb-excerpt-20261127-v1':'authored-2026-11-27-v1') ||
      c.source.anchor!==(legacy?'knigi-excerpt-one':'occurrence-'+c.id)) return null;
  return r;
}
export {arabicExample};
