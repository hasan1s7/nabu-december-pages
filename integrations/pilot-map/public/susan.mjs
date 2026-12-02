import {createMapRenderer3D} from './map-renderer-3d.mjs';

const $=id=>document.getElementById(id);
const stages=[...document.querySelectorAll('[data-stage]')];
const names={recognition:'Recognition',recall:'Recall',production:'Production'};
const colors={Term:'#22664c',Sentence:'#995c21','Root sense':'#307a70',Character:'#4b6985'};
let snapshot=null, chosen='w:谢谢', renderer=null, requestNumber=0;
const el=(tag,value)=>{const node=document.createElement(tag);node.textContent=value;return node;};
const nodeText=node=>[node.label,node.reading,node.meaning].filter(Boolean).join(' · ');
const matches=(a,b)=>a===chosen||b===chosen;
function choose(id){
  if(!snapshot.nodes.some(node=>node.id===id))return;
  chosen=id;
  showNode();
  updateScene();
}
function updateScene(){
  if(!renderer)return;
  const visited=new Set(snapshot.nodes.filter(n=>n.visited).map(n=>n.id));
  const links=snapshot.edges.filter(([a,b])=>matches(a,b));
  const near=new Set(links.map(([a,b])=>a===chosen?b:a));
  const nodes=snapshot.nodes.map(n=>({...n,color:colors[n.kind]||'#616e44',ghost:!n.visited,
    showLabel:n.visited&&(n.kind==='Term'||n.kind==='Sentence'||near.has(n.id)),saved:n.visited,
    languageName:n.meaning||n.kind,learningBadge:snapshot.profiles[n.id]?.badge}));
  const edges=snapshot.edges.map(([a,b])=>{
    const open=visited.has(a)&&visited.has(b);
    return {a,b,color:open?'#477e63':'#65796c',opacity:open ? .34 : .16};
  });
  renderer.setScene({nodes,edges,selectedId:chosen,neighbors:near});
}
function showNode(){
  const node=snapshot.nodes.find(n=>n.id===chosen);
  const profile=snapshot.profiles[chosen];
  $('node').value=chosen;
  $('node-title').textContent=node.label;
  $('translation').textContent=[node.reading,node.meaning,node.kind,node.visited?'Explored':'Available to explore'].filter(Boolean).join(' · ');
  $('ladder-target').textContent=node.label;
  $('dimensions').replaceChildren(...Object.entries(names).map(([key,name])=>{
    const div=el('div',name), value=profile?.dimensions[key];
    div.classList.toggle('checked',!!value?.tried);
    div.append(el('strong',node.kind!=='Term'?'—':value?.tried?value.correct+' / '+value.tried:'Not assessed'));
    return div;
  }));
  $('next').textContent=node.kind!=='Term'?'This node connects vocabulary. Select a linked term to see its checks.':profile?'Next practice idea · '+profile.next:'There are no recorded checks for this term.';
  const rows=el('ul','');rows.className='rows';
  for(const record of profile?.history||[]){
    rows.append(el('li','Day '+record.day+' · '+record.taskLabel+' · '+record.result+' without help'));
  }
  for(const event of profile?.activity||[]) rows.append(el('li','Day '+event.day+' · '+event.label+' · activity only'));
  if(!rows.children.length)rows.append(el('li','No checks or saved activity for this node at this point.'));
  const source=snapshot.bridge.source;
  $('records').replaceChildren(rows,el('p','Bridge sentence · '+source.provenance+' · '+source.span.text+' ['+source.span.start+', '+source.span.end+'), '+snapshot.bridge.anchor.text+' ['+snapshot.bridge.anchor.start+', '+snapshot.bridge.anchor.end+').'),
    el('p','Source revision · '+source.revisionId));
  if(profile)$('records').append(el('p','Binding · '+[profile.binding.account,profile.binding.sense,profile.binding.from+' → '+profile.binding.to].join(' · ')));
  const near=snapshot.edges.filter(([a,b])=>matches(a,b)).map(([a,b])=>snapshot.nodes.find(n=>n.id===(a===chosen?b:a)));
  $('neighbors').replaceChildren(...near.map(n=>{const b=el('button',nodeText(n)+' · '+n.kind);b.onclick=()=>choose(n.id);return b;}));
  if(!near.length)$('neighbors').textContent='This pilot node has no indexed connections.';
}
function render(data){
  snapshot=data;
  $('explorer').hidden=false;
  if(!renderer)renderer=createMapRenderer3D({canvas:$('map'),labels:$('labels'),onSelect:choose});
  $('count').textContent=data.terms+' / 74 terms · '+data.visited+' / 206 nodes';
  $('stamp').textContent='Susan · Day '+data.day;
  $('story').textContent=data.title;$('narrative').textContent=data.detail;
  $('why').textContent=data.bridge.reason;
  $('node').replaceChildren(...data.nodes.map(n=>new Option(nodeText(n)+' · '+n.kind,n.id)));
  showNode();updateScene();
}
async function load(stage){
  const number=++requestNumber;
  $('status').textContent='Loading the replay…';
  $('explorer').setAttribute('aria-busy','true');
  try{
    const response=await fetch('/api/pilot-map?stage='+encodeURIComponent(stage));
    if(!response.ok)throw Error();
    const data=await response.json();
    if(number!==requestNumber)return;
    render(data);
    for(const b of stages){if(b.dataset.stage===stage)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');}
    $('status').textContent='';
  }catch{
    if(number!==requestNumber)return;
    $('explorer').hidden=true;
    for(const b of stages)b.removeAttribute('aria-current');
    $('status').textContent='The replay could not load. Choose a point on the timeline to retry.';
  }finally{if(number===requestNumber)$('explorer').setAttribute('aria-busy','false');}
}
function fromLocation(){const key=new URL(location.href).searchParams.get('stage');return stages.some(b=>b.dataset.stage===key)?key:'start';}
for(const button of stages)button.onclick=()=>{
  const url=new URL(location.href);url.searchParams.set('stage',button.dataset.stage);
  if(url.href!==location.href)history.pushState(null,'',url);
  load(button.dataset.stage);
};
window.addEventListener('popstate',()=>load(fromLocation()));
$('node').onchange=e=>choose(e.target.value);
$('labels').onclick=e=>{const b=e.target.closest('[data-select]');if(b)choose(b.dataset.select);};
$('fit').onclick=()=>renderer?.reset();$('in').onclick=()=>renderer?.zoom(1.2);$('out').onclick=()=>renderer?.zoom(1/1.2);
load(fromLocation());
