// Each reading points into an immutable sentence revision. Piece IDs are local
// to that sentence. Translations keep their own order and may omit a source piece.
const list = (v, limit) => Array.isArray(v) && v.length > 0 && v.length <= limit;
const string = (v, limit = 256) => typeof v === 'string' && v.trim().length > 0 && v.length <= limit && wellFormed(v);
const wellFormed = s => !/[\uD800-\uDFFF]/u.test(s);
const id = v => string(v, 96) && /^[a-z0-9][a-z0-9._-]*$/i.test(v);
const validIds = (v, len, allowEmpty = false) => Array.isArray(v) && (allowEmpty || v.length > 0) &&
  v.length <= len && new Set(v).size === v.length && v.every(i => Number.isInteger(i) && i >= 0 && i < len);
function requireValue(ok, detail) { if (!ok) throw new Error('Invalid grammar pack. ' + detail); }
function language(tag) {
  try { return string(tag, 64) && !!Intl.getCanonicalLocales(tag)[0]; } catch { return false; }
}
function byId(values, name) {
  requireValue(list(values, 500), 'Expected ' + name + '.');
  const result = new Map();
  for (const v of values) {
    requireValue(v && id(v.id) && !result.has(v.id), 'Invalid or duplicate ' + name + ' ID.');
    result.set(v.id, v);
  }
  return result;
}
const norm = s => s.normalize('NFC').toLowerCase().replace(/[’‘]/gu, "'").replace(/[-‐‑–]/gu,' ')
  .replace(/[¿?¡!.。？“”"]/gu, '').replace(/\s+/gu, ' ').trim();

export function compilePack(raw) {
  requireValue(raw?.schema === 1 && id(raw.id) && id(raw.revision) && language(raw.language) && language(raw.glossLanguage), 'Check the version, identifiers and language tags.');
  const sources = byId(raw.sources, 'source'), patterns = byId(raw.patterns, 'pattern');
  for (const p of patterns.values()) requireValue(string(p.label) && string(p.note, 1200), 'A pattern needs a label and explanation.');
  for (const s of sources.values()) {
    requireValue(list(s.parts, 128) && s.parts.every(t => string(t, 512)) && s.parts.join('').length <= 4000, 'Invalid source pieces.');
    requireValue(list(s.translation, 128) && s.translation.every(t => string(t?.text, 512) && validIds(t.ids, s.parts.length, true)), 'Invalid translation alignment.');
    if (s.reader) requireValue(['sourceId','revision','anchor'].every(k => string(s.reader[k])), 'Incomplete reader binding.');
  }
  const templates = raw.questionFrames || [];
  requireValue(Array.isArray(templates) && templates.length <= 12, 'Invalid question frames.');
  const frames = templates.map(template => {
    requireValue(string(template) && ['{term}','{feature}','{language}'].every(slot => template.split(slot).length === 2), 'Each question frame needs one term, feature and language.');
    return norm(template);
  });
  requireValue(raw.languageNames === undefined || (list(raw.languageNames,32) && raw.languageNames.every(n=>string(n))), 'Invalid language names.');
  const languageNames = [raw.language, ...(raw.languageNames || []), ...['en',raw.language,raw.glossLanguage].map(l => new Intl.DisplayNames([l],{type:'language'}).of(raw.language))].map(norm);
  const rows = [];
  for (const r of byId(raw.readings, 'reading').values()) {
    const source = sources.get(r.source), pattern = patterns.get(r.pattern);
    requireValue(source && pattern && id(r.term) && string(r.form) && string(r.meaning) &&
      validIds(r.units, source.parts.length) && r.units.every((v,i) => !i || v > r.units[i-1]), 'Invalid reading or source reference.');
    for (const key of ['queries','features']) requireValue(r[key] === undefined ||
      (list(r[key], 32) && r[key].every(v => string(v))), 'Invalid search terms.');
    // Pass only checked source fields to the renderer, including for imported packs.
    const checkedSource = {id:source.id, parts:source.parts, translation:source.translation, reader:source.reader};
    rows.push({ ...r, source:checkedSource, pattern, frames, languageNames, pack: raw.id, revision: raw.revision, language: raw.language, glossLanguage: raw.glossLanguage });
  }
  return {id: raw.id, revision: raw.revision, rows};
}

export function findReadings(rows, query, filter = '') {
  const all = rows.filter(r => !filter || r.language === filter);
  if (query.length > 512) return [];
  const q = norm(query);
  if (!q) return all;
  // The frame extracts only what the user supplied. A person/number constraint
  // has to be explicitly licensed by the reading, including in languages with zero marking.
  const frame = /^(?:what is|what's|show me|give me) (?:the )?(.+?) (?:form )?of (.+?) in (.+)$/.exec(q);
  const matches = (r, term) => [r.form, r.meaning, r.pattern.label, ...(r.queries || [])].some(a => norm(a) === term);
  return all.filter(r => {
    if (matches(r, q)) return true;
    if (frame) {
      const [, feature, term, target] = frame;
      if (r.languageNames.includes(target) && matches(r,term) && r.features?.some(f=>norm(f)===feature)) return true;
    }
    // Pack authors may supply a question with slots in any order or script.
    for (const template of r.frames) for (const feature of r.features || []) {
      for (const term of [r.form,...(r.queries || [])]) {
        if (!q.includes(norm(term)) || !q.includes(norm(feature))) continue;
        if (r.languageNames.some(name => template.replace(/\{(feature|term|language)\}/g,
          (_,slot) => ({feature:norm(feature),term:norm(term),language:name})[slot]) === q)) return true;
      }
    }
    return false;
  });
}

export function rangesFor(parts, ids) {
  const ranges = [];
  let offset = 0;
  parts.forEach((part, i) => {
    if (ids.includes(i)) {
      const start = offset + part.length - part.trimStart().length;
      const end = offset + part.trimEnd().length;
      ranges.push([start, end]);
    }
    offset += part.length;
  });
  return ranges;
}

export function boundTo(row, c) {
  const binding = row.source.reader;
  return !!binding && row.language === c.source.language &&
    ['sourceId','revision','anchor'].every(k => c.source[k] === binding[k]) &&
    row.source.parts.join('') === c.passage.before + c.passage.target + c.passage.after;
}
export function forSelection(rows, c, span) {
  return rows.filter(r => {
    if (!boundTo(r, c)) return false;
    if (!span) return true;
    const ranges = rangesFor(r.source.parts, r.units);
    if (span.ranges) return span.ranges.length > 0 && span.ranges.every(([a,b]) => ranges.some(([x,y])=>x===a && y===b));
    const rowText = r.source.parts.join('');
    return span.start < span.end && rowText.slice(span.start,span.end) === span.text && ranges.some(([a]) => a === span.start) && ranges.some(([,b]) => b === span.end);
  });
}

export function grammarBinding(r) {
  return {pack:r.pack, revision:r.revision, language:r.language, reading:r.id, term:r.term,
    pattern:r.pattern.id, occurrence:r.source.id, form:r.form, sentence:r.source.parts.join(''),
    spans:rangesFor(r.source.parts, r.units)};
}
export function validGrammarBinding(b) {
  return !!b && Object.keys(b).length === 10 &&
    ['pack','revision','reading','term','pattern','occurrence'].every(k => id(b[k])) &&
    language(b.language) && string(b.form) && string(b.sentence,4000) && list(b.spans,128) &&
    b.spans.every((pair,i) => Array.isArray(pair) && pair.length === 2 &&
      pair.every(Number.isSafeInteger) && pair[0] >= (i ? b.spans[i-1][1] : 0) &&
      pair[0] < pair[1] && pair[1] <= b.sentence.length);
}
export function sameReading(a, b) {
  return ['pack','revision','reading','language','term','pattern','occurrence','form','sentence'].every(k => a[k] === b[k]) &&
    JSON.stringify(a.spans) === JSON.stringify(b.spans);
}

export function grammarEvents(records) {
  return records.filter(r => r?.status === 'applied' && ['grammar_lookup','conversation_use'].includes(r.event?.type)
    && validGrammarBinding(r.event.binding)).map(r => r.event);
}
