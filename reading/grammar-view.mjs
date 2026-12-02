import {compilePack, findReadings, forSelection, grammarBinding, sameReading, grammarEvents} from './grammar.mjs';
import {bundledPacks} from './grammar-packs.mjs';
import {drawGuide} from './guide.mjs';

const $ = id => document.getElementById(id);
function el(tag, text, language) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (language) { node.lang = language; node.dir = 'auto'; node.translate = false; }
  return node;
}
function button(label, click, lang) {
  const b = el('button',label,lang);
  b.type = 'button'; b.addEventListener('click',click);
  return b;
}
function sentence(binding) {
  const line = el('p',undefined,binding.language);
  line.className = 'grammar-sentence';
  let end = 0;
  const marks=[];
  for (const [a,b] of binding.spans) {
    if (marks.length && marks.at(-1)[1]===a) marks.at(-1)[1]=b;
    else marks.push([a,b]);
  }
  for (const [a,b] of marks) {
    line.append(binding.sentence.slice(end,a),el('mark',binding.sentence.slice(a,b)));
    end = b;
  }
  line.append(binding.sentence.slice(end));
  return line;
}
export function grammarExplorer({getEvents, record, allow, returnTo}) {
  const dialog = $('grammar-dialog'), out = $('grammar-content'), query = $('grammar-query'), filter = $('grammar-language');
  const search = $('grammar-search'), status = $('grammar-status'), back = $('grammar-back');
  const packs = new Map(bundledPacks.map(raw => [raw.id,compilePack(raw)]));
  const cacheKey = 'nabu.reader.grammar-packs.v1', maxBytes = 500000;
  let imports = [], origin, stack = [], version = 0;
  try {
    const raw = sessionStorage.getItem(cacheKey);
    if (raw && raw.length <= maxBytes) {
      const cached = JSON.parse(raw);
      if (Array.isArray(cached)) for (const p of cached) {
        const pack = compilePack(p);
        if (!packs.has(pack.id)) {packs.set(pack.id,pack); imports.push(p);}
      }
    }
  } catch { /* Imported content can always be reopened from its file. */ }
  const rows = () => Array.from(packs.values()).flatMap(p => p.rows);
  const events = () => grammarEvents(getEvents());
  function languages() {
    const prior = filter.value;
    filter.replaceChildren(new Option('All languages',''));
    const names = new Intl.DisplayNames(['en'],{type:'language'});
    for (const code of [...new Set(rows().map(r=>r.language))].sort()) filter.add(new Option(names.of(code),code));
    filter.value = prior;
  }
  function showRows(matches) {
    if (!matches.length) {
      out.append(el('p','No authored reading matches this lookup. Try a form, a pattern name, or another language pack.'));
      return;
    }
    const list = el('ul'); list.className = 'grammar-results';
    for (const r of matches) {
      const li = el('li');
      li.append(button(r.form,()=>visit('reading',r),r.language),el('span',r.meaning,r.glossLanguage));
      list.append(li);
    }
    out.append(list);
  }
  function visit(kind, row) {
    if (!allow()) return;
    if (row && !record('grammar_lookup',row,kind,origin.c)) return;
    stack.push({kind,row}); paint();
    out.focus();
  }
  function usage(r) {
    return events().filter(e => sameReading(e.binding,grammarBinding(r)));
  }
  function showReading(r) {
    const binding = grammarBinding(r), h = el('h3',r.form,r.language);
    out.append(h,el('p',r.meaning,r.glossLanguage),sentence(binding));
    const guide = el('div');
    drawGuide(guide,r.source,r.language,'auto',{selectedUnits:r.units,glossLanguage:r.glossLanguage,
      verbatimGloss:r.source.translation.some(t=>/^\s|\s$/u.test(t.text))});
    out.append(guide);
    if (!r.source.translation.some(t => t.ids.some(i => r.units.includes(i)))) {
      out.append(el('p','This form has no separately aligned expression in the translation.'));
    }
    out.append(button('Forms of this term',()=>visit('term',r)));
    out.append(el('h4','Grammar pattern'),button(r.pattern.label,()=>visit('pattern',r),r.glossLanguage));
    const log = usage(r), reported = log.some(e => e.type === 'conversation_use');
    const report = button(reported ? 'Conversation use recorded' : 'I used this in conversation',()=>{
      if (allow() && record('conversation_use',r,'reading',origin.c)) {
        paint(); status.textContent = 'Saved as self-reported use.'; out.querySelector('[data-usage]').focus();
      }
    });
    report.disabled = reported;
    const activity = el('p',log.filter(e=>e.type==='grammar_lookup').length+' lookups · '+(reported?'1 self-report':'0 self-reports')+' · Independent production unassessed');
    activity.tabIndex=-1; activity.dataset.usage='';
    out.append(el('h4','My activity for this reading'),activity,report);
  }
  function showPattern(r) {
    out.append(el('h3',r.pattern.label,r.glossLanguage),el('p',r.pattern.note,r.glossLanguage));
    const matches = packs.get(r.pack).rows.filter(other=>other.pattern.id === r.pattern.id);
    showRows(matches);
    out.append(el('h4','Sentence you came from'),sentence(grammarBinding(r)));
  }
  function showHistory() {
    out.append(el('h3','My grammar activity'));
    const records = events();
    if (!records.length) out.append(el('p','Your form lookups and self-reported conversation use will appear here.'));
    for (const e of records.reverse()) {
      const b=e.binding, item=el('article'), known=packs.get(b.pack)?.rows.find(r=>sameReading(grammarBinding(r),b));
      item.append(el('p',e.type==='conversation_use'?'Self-reported conversation use':e.detail==='pattern'?'Grammar pattern lookup':'Form lookup'),
        known?button(b.form,()=>visit('reading',known),b.language):el('strong',b.form,b.language),sentence(b));
      out.append(item);
    }
  }
  function paint() {
    const page = stack.at(-1);
    status.textContent = ''; out.replaceChildren();
    search.hidden = page.kind !== 'search';
    back.hidden = stack.length < 2;
    if (page.kind === 'history') return showHistory();
    if (page.kind === 'snapshot') {
      if (!page.event) {out.append(el('p','This activity is unavailable in the current reader session.'));return;}
      const b=page.event.binding, known=packs.get(b.pack)?.rows.find(r=>sameReading(grammarBinding(r),b));
      out.append(el('h3',b.form,b.language),sentence(b),el('p',page.event.type==='conversation_use'?'Self-reported conversation use':'Grammar lookup'));
      if (known) out.append(button('Open this reading',()=>visit('reading',known)));
      else out.append(el('p','Reload the original language pack to explore its pattern.'));
      return;
    }
    if (page.kind === 'term') {
      out.append(el('h3','Forms of this term'),el('p',page.row.form,page.row.language));
      return showRows(packs.get(page.row.pack).rows.filter(r=>r.term===page.row.term));
    }
    if (page.kind === 'reading') return showReading(page.row);
    if (page.kind === 'pattern') return showPattern(page.row);
    const q = query.value.trim(), options=rows();
    if (!q && !filter.value) {
      const matches = forSelection(options,origin.c,origin.span);
      if (matches.length) {out.append(el('h3','In this passage'));showRows(matches);}
      else out.append(el('p',origin.span ? 'No authored grammar reading for these exact pieces. You can search another form.' : 'Enter a form or question, or choose a language to browse its readings.'));
    } else showRows(findReadings(options,q,filter.value));
  }
  query.addEventListener('input',paint); filter.addEventListener('change',paint);
  search.addEventListener('submit',e=>{e.preventDefault();paint();});
  $('grammar-example').onclick=()=>{query.value='What’s the second-person singular of concentrated in Spanish?';filter.value='';paint();query.focus();};
  $('grammar-history').onclick=()=>visit('history');
  back.onclick=()=>{stack.pop();paint();(search.hidden ? out : query).focus();};
  $('grammar-return').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{version++; if (origin) returnTo(origin);origin=null;});
  $('grammar-file').addEventListener('change',async e=>{
    const input=e.target, file=input.files[0], ticket=version;
    input.value='';
    if (!file) return;
    try {
      if (file.size > maxBytes) throw Error('Choose a grammar pack smaller than 500 KB.');
      const raw=JSON.parse(await file.text()), pack=compilePack(raw);
      if (ticket!==version || !dialog.open) return;
      if (packs.has(pack.id)) throw Error('This pack ID is already loaded.');
      const next=[...imports,raw], serialized=JSON.stringify(next);
      if (new TextEncoder().encode(serialized).length>maxBytes) throw Error('Imported packs exceed the 500 KB tab limit.');
      let cached=true;
      try {sessionStorage.setItem(cacheKey,serialized);} catch {cached=false;}
      imports=next; packs.set(pack.id,pack); languages(); filter.value=raw.language;query.value='';
      stack=[{kind:'search'}];paint();status.textContent=cached?'Grammar pack loaded for this tab.':'Grammar pack loaded until the page reloads.';
    } catch (err) {if (ticket===version) status.textContent=err instanceof SyntaxError?'Invalid JSON in grammar pack.':err.message;}
  });
  languages();
  return {
    open(c, span=null, kind='search', eventId=null) {
      if (!allow() || dialog.open) return;
      origin={c,span}; version++; stack=[{kind,event:kind==='snapshot'?events().find(e=>e.id===eventId):null}]; query.value=''; filter.value='';
      // Seeing contextual answers is assistance even before a learner opens a pattern.
      if (kind==='search' && forSelection(rows(),c,span).length && !record('context',null,null,c)) {origin=null;return;}
      dialog.showModal();paint();(kind==='search'?query:out).focus();
    },
    close() {if (dialog.open) {origin=null;dialog.close();}},
    matches(c,span) {return forSelection(rows(),c,span).length > 0;}
  };
}
