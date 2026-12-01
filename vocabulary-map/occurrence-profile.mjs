/** The inspector and export consume these records. The layout worker only receives nodes. */

export function readOccurrenceProfiles(raw, nodes, sourceProfileId) {
  if (raw == null) return {};
  const byId = new Map(nodes.map(n => [n.id,n]));
  const invalid = () => { throw new Error('Invalid occurrence profile in this vocabulary file.'); };
  if (typeof raw !== 'object' || Array.isArray(raw)) invalid();
  const records = new Map();
  for (const [cardId, profile] of Object.entries(raw)) {
    const node = byId.get(cardId);
    if (!node || !profile || !Array.isArray(profile.occurrences)) invalid();
    const anchors = new Map();
    for (const o of profile.occurrences) {
      if (!o || typeof o.id !== 'string' || anchors.has(o.id) || o.cardId !== cardId || o.accountId !== sourceProfileId || !Number.isSafeInteger(o.savedAt) ||
          o.sourceLanguage !== node.language || o.outputLanguage !== node.glossLanguage ||
          o.label !== node.label || o.gloss !== node.gloss || typeof o.senseId !== 'string' ||
          typeof o.span?.text !== 'string' || !Number.isSafeInteger(o.span.start) || o.span.start < 0 ||
          o.span.start + o.span.text.length !== o.span.end || !Array.isArray(o.cues) ||
          o.cues.some(c => typeof c?.text !== 'string') || !Array.isArray(o.candidates) ||
          o.candidates.some(c => typeof c?.id !== 'string' || (c.label != null && typeof c.label !== 'string'))) invalid();
      anchors.set(o.id,o);
    }
    const attempts = new Set();
    for (const key of ['recognition','recall','production','contextChecks']) {
      if (!Array.isArray(profile[key])) invalid();
      for (const r of profile[key]) {
        const o = anchors.get(r?.occurrenceId);
        if (!o || attempts.has(r.attemptId) || typeof r.attemptId !== 'string' || r.senseId !== o.senseId || r.sourceHash !== o.sourceHash || !Number.isSafeInteger(r.at) ||
            r.sourceLanguage !== node.language || r.outputLanguage !== node.glossLanguage ||
            typeof r.result !== 'string' || typeof r.assistance !== 'string' ||
            (r.response != null && typeof r.response !== 'string')) invalid();
        attempts.add(r.attemptId);
      }
    }
    records.set(cardId,profile);
  }
  return Object.fromEntries(records);
}

export function occurrenceEvents(profile, node, profileId, timeOrigin) {
  if (!profile) return [];
  return [...profile.recognition, ...profile.contextChecks].filter(r => !r.reopened &&
    r.result !== 'skipped' && r.modality === 'recognition').map(r => ({
    id:r.attemptId, profileId, nodeId:node.id, modality:'recognition', at:r.at,
    day:Math.floor((r.at-timeOrigin)/86400000)+1,
    result:r.result, assistance:r.assistance==='no-recorded-assistance'?'unaided':'assisted',
    scope:r.taskScope==='lexical-choice'?'isolated':'compound', newContext:r.freshness?.differentSourceText===true,
    taskLabel:r.itemKey, response:r.response, source:'lexa-evaluation-ledger-v1'
  }));
}

export function renderOccurrenceProfile(profile, connected, asOf, modality, model) {
  const el = document.createElement('section');
  el.className = 'neighbors-section';
  const title = document.createElement('h3');
  title.textContent = connected ? 'Source occurrences' : 'Imported source occurrences';
  el.append(title);
  const through = asOf.at ?? 0;
  const m = model?.marginals.find(x=>x.modality===modality);
  const estimate=document.createElement('p');
  estimate.textContent = m ? 'Modeled probability of latent '+modality+' availability · '+m.mean.toFixed(3)+
    ' · '+m.inferenceStatus+' · '+model.modelVersion+' · '+model.inputFingerprint :
    'Model estimate unavailable for this skill. A reviewed, exactly bound score and item model are required.';
  el.append(estimate);
  const history=[...profile.recognition,...profile.contextChecks].filter(r=>r.at<=through);
  for (const r of history.filter(r=>r.modality===modality || r.modality==='context')) {
    const line=document.createElement('p');
    const scope = r.reopened ? 'reopened check' : r.taskScope === 'lexical-choice' ? 'single word' : 'compound check';
    line.textContent=[r.response,r.result,scope,r.assistance==='no-recorded-assistance'?'no recorded help':'with help',
      r.itemText,r.itemKey,new Date(r.at).toISOString()].filter(Boolean).join(' · ');
    el.append(line);
  }
  for (const o of profile.occurrences.filter(o=>o.savedAt<=through)) {
    const line = document.createElement('p');
    const reading = o.candidates.filter(c=>c.status==='supported').map(c=>c.label || c.id).join(', ');
    line.append([o.span.text,reading,o.cues.map(c=>c.text).join(' / '),
      'UTF-16 ['+o.span.start+', '+o.span.end+')'].filter(Boolean).join(' · '));
    if (connected && !asOf.historical) {
      const closed=history.some(r=>r.occurrenceId===o.id);
      for (const [action,label] of [['return','Return to passage'],['check',closed?'View check':'Open fresh check']]) {
        const link=document.createElement('a');
        link.href='/lexa?'+new URLSearchParams({occurrence:o.id,action,card:o.cardId});
        link.textContent=label;
        line.append(' ',link);
      }
    }
    el.append(line);
  }
  return el;
}
