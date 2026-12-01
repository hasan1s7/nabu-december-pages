import {shipped, nativeName, chosen, chooseLanguage, interfaceLanguage, languageSelect} from './settings.mjs';
import {primary} from './primary.mjs';
const selectors = document.querySelectorAll('[data-interface-language]');
for (const select of selectors) {
  languageSelect(select,shipped,chosen());
  select.addEventListener('change',()=>chooseLanguage(select.value));
}
const original=new WeakMap(),originalAttr=new WeakMap();
let pack={}, generation=0;
const excluded='script,style,svg,code,pre,.profile-details,.profile-control select,.selected-word .gloss,.selected-word .sense,dialog#exercise-dialog #question-sentence,#choices,#question-text,#exercise-hint,#answer-detail,.sentence,#passage,#selected-word,#v-name,#v-center,#v-list a,#v-map [data-neighbor],textarea,[translate=no],[dir=auto]:not(html),[lang]:not(html):not(body),#activity time,#wordListRows strong';
function value(text) {
  const key=text.trim().replace(/\s+/g,' ');
  return Object.hasOwn(pack,key) ? text.replace(text.trim(),()=>pack[key]) : text;
}
function apply(node, dictionary, key, current, write) {
  const last=dictionary.get(node)||{};
  const source=last[key]?.output===current?last[key].source:current;
  const output=value(source);
  if (output!==current) write(output);
  last[key]={source,output};dictionary.set(node,last);
}
function localize(root) {
  if(root.nodeType===3) {
    if(root.parentElement && !root.parentElement.closest(excluded))apply(root,original,'text',root.data,v=>root.data=v);
    return;
  }
  if(root.nodeType!==1||root.matches(excluded))return;
  for (const attr of ['aria-label','placeholder','title','alt']) if(root.hasAttribute(attr))
    apply(root,originalAttr,attr,root.getAttribute(attr),v=>root.setAttribute(attr,v));
  for(const child of root.childNodes)localize(child);
}
const observer=new MutationObserver(records=>{
  if(interfaceLanguage()==='en')return;
  for(const r of records){
    if(r.type==='childList'){for(const child of r.addedNodes)if(child.isConnected && !child.parentElement?.closest(excluded))localize(child);}
    else if(r.target.isConnected && !r.target.parentElement?.closest(excluded))localize(r.target);
  }
});
async function update(){
  const code=interfaceLanguage(),ticket=++generation;
  const base=primary[code]||{};
  pack=base;document.documentElement.lang=code;document.documentElement.dir=['ar','he'].includes(code)?'rtl':'ltr';
  for(const select of selectors) select.value=code;
  localize(document.body);
  if(code==='en')return;
  try {
    const response=await fetch(new URL(code+'.json',import.meta.url));
    if(!response.ok)return;
    const dictionary=await response.json();
    if(ticket!==generation)return;
    pack={...dictionary,...base}; localize(document.body);
  } catch {}
}
observer.observe(document.body,{subtree:true,childList:true,characterData:true});
window.addEventListener('nabu-language',update);
update();
