import {grammarEvents} from '../reading/grammar.mjs';

// This is the browser reader's session. The selected sample/import on the 3D map
// has a different identity and never receives these events.
const key = 'nabu.push-pull.local.v2';
export function attachReaderExpressions(root) {
  const entries = root.querySelector('ul'), status = root.querySelector('p');
  function refresh() {
    entries.replaceChildren();
    try {
      const raw = localStorage.getItem(key);
      if (raw && raw.length > 4000000) throw Error();
      const session = raw && JSON.parse(raw).envelope;
      const events = session?.format==='nabu-local-session' ? session.events : [];
      if (!Array.isArray(events) || events.length > 1001) throw Error();
      const terms = new Map();
      for (const e of grammarEvents(events)) {
        const b=e.binding, term=JSON.stringify([b.pack,b.language,b.term]);
        if (!terms.has(term)) terms.set(term,{forms:new Map(),lookups:0,reports:0});
        const item=terms.get(term);
        item.forms.set(JSON.stringify([b.reading,b.revision]),e);
        if (e.type==='conversation_use') item.reports++;
        else item.lookups++;
      }
      status.textContent = terms.size ? 'From your current browser reader session.' : 'Your reader session has no recorded grammar activity.';
      for (const item of terms.values()) {
        const li=document.createElement('li');
        for (const e of item.forms.values()) {
          const a=document.createElement('a');
          a.href='../#'+new URLSearchParams({'grammar-event':e.id});
          a.lang=e.binding.language; a.dir='auto'; a.translate=false;
          a.textContent=e.binding.form; li.append(a,document.createTextNode(' '));
        }
        const counts=document.createElement('small');
        counts.textContent=item.lookups+' lookup'+(item.lookups===1?'':'s')+' · '+item.reports+' self-report'+(item.reports===1?'':'s');
        li.append(counts);entries.append(li);
      }
    } catch {status.textContent='The local reader session could not be read.';}
  }
  root.hidden=false;
  root.addEventListener('toggle',()=>{if(root.open) refresh();});
  window.addEventListener('pageshow',refresh);
  window.addEventListener('storage',e=>{if(e.key===key || e.key===null) refresh();});
  refresh();
}
