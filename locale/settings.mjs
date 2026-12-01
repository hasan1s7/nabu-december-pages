// The learner's interface language is separate from the language being studied.
export const shipped = 'en ar zh fr ru es tr de ko ja it sw he pt'.split(' ');
export const knownLanguages = () => [...shipped,...originalCodes.filter(code=>!shipped.includes(code))];
const originalCodes='aa ab ae af ak am an ar as av ay az ba be bg bi bm bn bo br bs ca ce ch co cr cs cu cv cy da de dv dz ee el en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht hu hy hz ia id ie ig ii ik io is it iu ja jv ka kg ki kj kk kl km kn ko kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg mh mi mk ml mn mr ms mt my na nb nd ne ng nl nn no nr nv ny oc oj om or os pa pi pl ps pt qu rm rn ro ru rw sa sc sd se sg sh si sk sl sm sn so sq sr ss st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty ug uk ur uz ve vi vo wa wo xh yi yo za zh zu'.split(' ');
const storage = 'nabu.interface-language.v1';
export function tag(code) { try { return new Intl.Locale(code).language; } catch { return ''; } }
export function script(code) { try { return new Intl.Locale(code).maximize().script; } catch { return ''; } }
export function nativeName(code) {
  try { if(!tag(code))return code; return new Intl.DisplayNames([code], {type:'language'}).of(code); } catch { return code; }
}
export function chosen() {
  try { return tag(localStorage.getItem(storage)) || 'en'; } catch { return 'en'; }
}
let current = chosen();
export const interfaceLanguage = () => current;
export function chooseLanguage(code) {
  if (!tag(code)) return;
  current = tag(code);
  try { localStorage.setItem(storage,current); } catch {}
  window.dispatchEvent(new CustomEvent('nabu-language', {detail:current}));
}
export function languageSelect(select, codes, value, placeholder) {
  select.replaceChildren();
  if (placeholder) select.add(new Option(placeholder,''));
  for (const code of codes) {
    const opt = new Option(nativeName(code), code); opt.lang = code; opt.dir = 'auto'; opt.translate=false; select.add(opt);
  }
  select.value = value || '';
}
