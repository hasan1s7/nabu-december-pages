import {drawGuide,arabicExample} from './guide.mjs';
import {translatedLines} from './terms.mjs';
const root=document.querySelector('#pieces');
const dictionary=await translatedLines().catch(()=>({}));
function render(){drawGuide(root,arabicExample,'ar','rtl',{translations:dictionary['ar-speech']});}
window.addEventListener('nabu-language',render);render();
