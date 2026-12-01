import {interfaceLanguage,script} from '../locale/settings.mjs';
import {romanized,termFor} from './terms.mjs';
import {drawGuide} from './guide.mjs';
const versions=new WeakMap();
export async function wordGuide(root,sense,lang,word) {
  const token={}; versions.set(root,token);root.replaceChildren();
  const base=interfaceLanguage();
  try {
    const [term,latin]=await Promise.all([termFor(sense,base),romanized(sense,lang)]);
    if(versions.get(root)!==token||!term||!root.isConnected)return;
    const differs=script(lang)!==script(base);
    const ipa=differs&&script(lang)==='Latn'&&latin?[latin]:null;
    const item={parts:[word],pronunciation:differs&&latin&&!ipa?[latin]:null,translation:[{ids:[0],text:term}]};
    drawGuide(root,item,lang,['ar','he'].includes(lang)?'rtl':'ltr',{translations:{[base]:item.translation},phonetic:ipa});
    if(item.pronunciation && ['ar','he'].includes(lang) && !['food.tea','food.water'].includes(sense)){
      const note=document.createElement('small');note.textContent='Letter transliteration. Short vowels depend on the reading.';root.append(note);
    }
  }catch{}
}
