import {drawGuide} from './guide.mjs';
import {bridgeLines} from './lines.mjs';
import {termFor,phonetics} from './terms.mjs';
import {interfaceLanguage,script} from '../locale/settings.mjs';
import {hebrewTea} from './curated.mjs';
export async function showBridge(root,pack) {
  const lang=pack.sourceLanguage,line=bridgeLines[lang];
  if(!line || line.parts.join('')!==pack.source.text)return;
  const base=interfaceLanguage();
  let meaning;
  if(lang==='zh-CN'){
    const [thanks,teacher]=await Promise.all(['essentials.thanks','people.teacher'].map(id=>termFor(id,base)));
    if(thanks&&teacher)meaning=[{text:thanks,ids:[0]},{text:teacher,ids:[1]}];
  }else{
    // Map each source's roles to this phrase's translation. One source suffix
    // can carry several roles, as in Russian чаю or Turkish çaya.
    const roles={'I':[0],'I prefer':[0,1],prefer:[1],coffee:[2],over:[3],'tea.':[4],'to tea.':[3,4],'to black tea.':[3,4]};
    const translated=hebrewTea[base];
    // Japanese specifically says black tea. Preserve this more precise meaning.
    if(translated && !(lang==='ja'&&base!=='ja'))meaning=translated.map(({text,ids})=>({
      text,ids:[...new Set(line.translation.filter(t=>roles[t.text]?.some(role=>ids.includes(role))).flatMap(t=>t.ids))]
    }));
  }
  let ipa=null;
  if(!line.pronunciation && script(lang)!==script(base))ipa=(await phonetics().catch(()=>({})))['bridge-'+lang];
  if(root.isConnected&&base===interfaceLanguage())drawGuide(root,line,lang,['ar','he'].includes(lang)?'rtl':'ltr',{translations:meaning?{[base]:meaning}:{},phonetic:ipa});
}
