import {createIncidenceIndex} from "./nabu-graph-kernel.js";
const fixtures=[
  {
    "code": "es",
    "name": "Spanish",
    "form": "hablamos",
    "note": "The surface alone cannot distinguish present from preterite.",
    "nodes": [
      [
        "lex",
        "lexeme",
        "hablar"
      ],
      [
        "stem",
        "root / stem",
        "habl-"
      ],
      [
        "pat",
        "pattern",
        "-amos"
      ],
      [
        "a",
        "analysis",
        "present · 1PL"
      ],
      [
        "b",
        "analysis",
        "preterite · 1PL"
      ],
      [
        "sense",
        "sense",
        "speak"
      ]
    ],
    "relations": [
      [
        "lexical identity",
        [
          "form",
          "lex"
        ]
      ],
      [
        "composition",
        [
          "form",
          "stem",
          "pat"
        ]
      ],
      [
        "candidate reading",
        [
          "form",
          "a"
        ]
      ],
      [
        "candidate reading",
        [
          "form",
          "b"
        ]
      ],
      [
        "meaning",
        [
          "lex",
          "sense"
        ]
      ]
    ]
  },
  {
    "code": "zh-CN",
    "name": "Chinese",
    "form": "大学",
    "note": "A compound can involve multiple components; a character is not automatically a known root.",
    "nodes": [
      [
        "lex",
        "lexeme",
        "大学"
      ],
      [
        "s1",
        "script unit",
        "大"
      ],
      [
        "s2",
        "script unit",
        "学"
      ],
      [
        "r1",
        "root / stem",
        "大 · big"
      ],
      [
        "r2",
        "root / stem",
        "学 · learn"
      ],
      [
        "sense",
        "sense",
        "university"
      ]
    ],
    "relations": [
      [
        "lexical identity",
        [
          "form",
          "lex"
        ]
      ],
      [
        "written with",
        [
          "form",
          "s1",
          "s2"
        ]
      ],
      [
        "composition",
        [
          "lex",
          "r1",
          "r2"
        ]
      ],
      [
        "script association",
        [
          "s1",
          "r1"
        ]
      ],
      [
        "script association",
        [
          "s2",
          "r2"
        ]
      ],
      [
        "meaning",
        [
          "lex",
          "sense"
        ]
      ]
    ]
  },
  {
    "code": "ar",
    "name": "Arabic",
    "form": "مكتوب",
    "note": "Root and pattern are separate associations; unvowelled text can remain ambiguous.",
    "nodes": [
      [
        "lex",
        "lexeme",
        "مكتوب"
      ],
      [
        "root",
        "root / stem",
        "ك ت ب"
      ],
      [
        "pat",
        "pattern",
        "مفعول"
      ],
      [
        "a",
        "analysis",
        "passive participle"
      ],
      [
        "sense",
        "sense",
        "written"
      ]
    ],
    "relations": [
      [
        "lexical identity",
        [
          "form",
          "lex"
        ]
      ],
      [
        "composition",
        [
          "form",
          "root",
          "pat"
        ]
      ],
      [
        "candidate reading",
        [
          "form",
          "a"
        ]
      ],
      [
        "meaning",
        [
          "lex",
          "sense"
        ]
      ]
    ]
  },
  {
    "code": "ru",
    "name": "Russian",
    "form": "книги",
    "note": "Context distinguishes нет книги (genitive singular) from книги лежат (nominative plural). Other compatible readings can exist.",
    "nodes": [
      [
        "lex",
        "lexeme",
        "книга"
      ],
      [
        "a",
        "analysis",
        "genitive · singular"
      ],
      [
        "b",
        "analysis",
        "nominative · plural"
      ],
      [
        "c",
        "analysis",
        "accusative · plural"
      ],
      [
        "sense",
        "sense",
        "book"
      ]
    ],
    "relations": [
      [
        "lexical identity",
        [
          "form",
          "lex"
        ]
      ],
      [
        "candidate reading",
        [
          "form",
          "a"
        ]
      ],
      [
        "candidate reading",
        [
          "form",
          "b"
        ]
      ],
      [
        "candidate reading",
        [
          "form",
          "c"
        ]
      ],
      [
        "meaning",
        [
          "lex",
          "sense"
        ]
      ]
    ]
  },
  {
    "code": "en",
    "name": "English",
    "form": "saw",
    "note": "Identical spellings can belong to different lexemes.",
    "nodes": [
      [
        "lex",
        "lexeme",
        "see"
      ],
      [
        "lex2",
        "lexeme",
        "saw"
      ],
      [
        "a",
        "analysis",
        "past · see"
      ],
      [
        "b",
        "analysis",
        "noun · tool"
      ],
      [
        "s1",
        "sense",
        "perceive"
      ],
      [
        "s2",
        "sense",
        "cutting tool"
      ]
    ],
    "relations": [
      [
        "lexical identity",
        [
          "form",
          "lex"
        ]
      ],
      [
        "lexical identity",
        [
          "form",
          "lex2"
        ]
      ],
      [
        "candidate reading",
        [
          "form",
          "a"
        ]
      ],
      [
        "candidate reading",
        [
          "form",
          "b"
        ]
      ],
      [
        "meaning",
        [
          "lex",
          "s1"
        ]
      ],
      [
        "meaning",
        [
          "lex2",
          "s2"
        ]
      ]
    ]
  },
  {
    "code": "fr",
    "name": "French",
    "form": "parlons",
    "note": "An inflected form and its dictionary identity are distinct.",
    "nodes": [
      [
        "lex",
        "lexeme",
        "parler"
      ],
      [
        "stem",
        "root / stem",
        "parl-"
      ],
      [
        "pat",
        "pattern",
        "-ons"
      ],
      [
        "a",
        "analysis",
        "present · 1PL"
      ],
      [
        "sense",
        "sense",
        "speak"
      ]
    ],
    "relations": [
      [
        "lexical identity",
        [
          "form",
          "lex"
        ]
      ],
      [
        "composition",
        [
          "form",
          "stem",
          "pat"
        ]
      ],
      [
        "candidate reading",
        [
          "form",
          "a"
        ]
      ],
      [
        "meaning",
        [
          "lex",
          "sense"
        ]
      ]
    ]
  },
  {
    "code": "de",
    "name": "German",
    "form": "ging",
    "note": "Irregular inflection should not require a fabricated productive pattern.",
    "nodes": [
      [
        "lex",
        "lexeme",
        "gehen"
      ],
      [
        "a",
        "analysis",
        "simple past"
      ],
      [
        "sense",
        "sense",
        "go"
      ]
    ],
    "relations": [
      [
        "lexical identity",
        [
          "form",
          "lex"
        ]
      ],
      [
        "candidate reading",
        [
          "form",
          "a"
        ]
      ],
      [
        "meaning",
        [
          "lex",
          "sense"
        ]
      ]
    ]
  },
  {
    "code": "it",
    "name": "Italian",
    "form": "ciao",
    "note": "The same greeting can serve an arrival or departure.",
    "nodes": [
      [
        "lex",
        "lexeme",
        "ciao"
      ],
      [
        "a",
        "sense",
        "hello"
      ],
      [
        "b",
        "sense",
        "goodbye"
      ]
    ],
    "relations": [
      [
        "lexical identity",
        [
          "form",
          "lex"
        ]
      ],
      [
        "meaning",
        [
          "lex",
          "a"
        ]
      ],
      [
        "meaning",
        [
          "lex",
          "b"
        ]
      ]
    ]
  },
  {
    "code": "ja",
    "name": "Japanese",
    "form": "食べる",
    "note": "An orthographic form, reading and lexical meaning are separate records.",
    "nodes": [
      [
        "lex",
        "lexeme",
        "食べる"
      ],
      [
        "script",
        "script unit",
        "食"
      ],
      [
        "read",
        "analysis",
        "たべる"
      ],
      [
        "sense",
        "sense",
        "eat"
      ]
    ],
    "relations": [
      [
        "lexical identity",
        [
          "form",
          "lex"
        ]
      ],
      [
        "written with",
        [
          "form",
          "script"
        ]
      ],
      [
        "reading",
        [
          "form",
          "read"
        ]
      ],
      [
        "meaning",
        [
          "lex",
          "sense"
        ]
      ]
    ]
  },
  {
    "code": "ko",
    "name": "Korean",
    "form": "먹어요",
    "note": "A polite ending is a structural association, not a mastery claim.",
    "nodes": [
      [
        "lex",
        "lexeme",
        "먹다"
      ],
      [
        "stem",
        "root / stem",
        "먹-"
      ],
      [
        "pat",
        "pattern",
        "-어요"
      ],
      [
        "sense",
        "sense",
        "eat"
      ]
    ],
    "relations": [
      [
        "lexical identity",
        [
          "form",
          "lex"
        ]
      ],
      [
        "composition",
        [
          "form",
          "stem",
          "pat"
        ]
      ],
      [
        "meaning",
        [
          "lex",
          "sense"
        ]
      ]
    ]
  },
  {
    "code": "pt",
    "name": "Portuguese",
    "form": "falamos",
    "note": "This form may support present or past readings; variety and context matter.",
    "nodes": [
      [
        "lex",
        "lexeme",
        "falar"
      ],
      [
        "stem",
        "root / stem",
        "fal-"
      ],
      [
        "pat",
        "pattern",
        "-amos"
      ],
      [
        "a",
        "analysis",
        "present · 1PL"
      ],
      [
        "b",
        "analysis",
        "preterite · 1PL"
      ],
      [
        "sense",
        "sense",
        "speak"
      ]
    ],
    "relations": [
      [
        "lexical identity",
        [
          "form",
          "lex"
        ]
      ],
      [
        "composition",
        [
          "form",
          "stem",
          "pat"
        ]
      ],
      [
        "candidate reading",
        [
          "form",
          "a"
        ]
      ],
      [
        "candidate reading",
        [
          "form",
          "b"
        ]
      ],
      [
        "meaning",
        [
          "lex",
          "sense"
        ]
      ]
    ]
  },
  {
    "code": "tr",
    "name": "Turkish",
    "form": "evler",
    "note": "A plural suffix links a form to its base without inferring learner competence.",
    "nodes": [
      [
        "lex",
        "lexeme",
        "ev"
      ],
      [
        "stem",
        "root / stem",
        "ev"
      ],
      [
        "pat",
        "pattern",
        "-ler"
      ],
      [
        "a",
        "analysis",
        "plural"
      ],
      [
        "sense",
        "sense",
        "house"
      ]
    ],
    "relations": [
      [
        "lexical identity",
        [
          "form",
          "lex"
        ]
      ],
      [
        "composition",
        [
          "form",
          "stem",
          "pat"
        ]
      ],
      [
        "candidate reading",
        [
          "form",
          "a"
        ]
      ],
      [
        "meaning",
        [
          "lex",
          "sense"
        ]
      ]
    ]
  }
];
function buildFixture(f) {
 const sourceId="illustration:"+f.code;
 return {schemaVersion:1,id:"pages-fixture:"+f.code,version:"2026-11-26.preview.1",sources:[{sourceId,lineageId:null,locator:"Authored static example; not qualified linguistic review",kind:"illustration"}],nodes:[{id:"form",type:"form",text:f.form,language:f.code,provenanceRefs:[sourceId]},...f.nodes.map(([id,type,text])=>({id,type,text,language:f.code,provenanceRefs:[sourceId]}))],factors:f.relations.map(([type,members],i)=>({id:"factor:"+i,type,semantics:"association",status:"authored-unreviewed",fixtureOnly:true,provenanceRefs:[sourceId],members:members.map((nodeId,j)=>({nodeId,role:j===0?"subject":"associate"}))}))};
}
function initialLedger() { return {online:true,generation:1,observedGeneration:1,next:1,queue:[],records:[],last:null,replays:0,rejected:0,log:["Ready — isolated memory only."],knowledgeEstimate:null,masteryUpdated:false}; }
function reduceLedger(old,action) {
 const s=JSON.parse(JSON.stringify(old));const note=m=>{s.log=[m,...s.log].slice(0,7)};
 const deliver=c=>{if(c.generation!==s.generation){s.rejected++;note("Rejected "+c.id+" — stale history generation.");return;}if(s.records.some(r=>r.id===c.id)){s.replays++;note("Idempotent replay "+c.id+" — no new record.");return;}s.records.push(c);note("Recorded "+c.id+" — encounter only.");};
 if(action.type==="capture"){if(s.next>9999)return s;const c={id:"C"+String(s.next++).padStart(3,"0"),generation:s.observedGeneration,form:String(action.form||"sample").slice(0,64)};s.last=c;if(s.online)deliver(c);else{s.queue.push(c);note("Queued "+c.id+" under generation "+c.generation+".");}}
 else if(action.type==="toggle"){s.online=!s.online;if(s.online){note("Reconnected; delivering original commands.");const q=s.queue;s.queue=[];for(const c of q)deliver(c);s.observedGeneration=s.generation;}else note("Client offline.");}
 else if(action.type==="replay"){if(s.last){if(s.online)deliver(s.last);else if(!s.queue.some(c=>c.id===s.last.id)){s.queue.push(s.last);note("Queued original command for replay.");}else note("Command already queued.");}}
 else if(action.type==="clear"){s.generation++;s.records=[];if(s.online)s.observedGeneration=s.generation;note("Other client cleared history; generation "+s.generation+".");}
 else if(action.type==="reset")return initialLedger();
 return s;
}
function startLab(createIncidenceIndex,fixtures,buildFixture,initialLedger,reduceLedger){
 const $=id=>document.getElementById(id),set=(id,value)=>{$(id).textContent=String(value)},option=(label,value)=>{const o=document.createElement("option");o.textContent=label;o.value=value;return o},el=(name,attrs={},value)=>{const n=document.createElementNS("http://www.w3.org/2000/svg",name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(value!==undefined)n.textContent=value;return n};
 let fixture=fixtures[0],index,graph,selected="form",ledger=initialLedger();
 for(const f of fixtures)$("language").append(option(f.name+" · "+f.form,f.code));
 function refreshFixture(){fixture=fixtures.find(f=>f.code===$("language").value)||fixtures[0];graph=buildFixture(fixture);index=createIncidenceIndex(graph);selected="form";$("relation").replaceChildren(option("All associations",""));for(const r of [...new Set(graph.factors.map(f=>f.type))])$("relation").append(option(r,r));renderGraph();renderLedger();}
 function choose(id){selected=id;renderGraph();const node=[...$("graph").querySelectorAll("[data-node]")].find(n=>n.getAttribute("data-node")===id);if(node)node.focus();}
 function renderGraph(){
  const depth=Number($("depth").value),type=$("relation").value,types=type?[type]:[...new Set(graph.factors.map(f=>f.type))],q=index.queryNeighborhood({seedIds:[selected],relationTypes:types,maxDepth:depth,includeFixtures:true}),visible=new Set([selected,...q.answers.map(a=>a.nodeId)]),activeFactors=new Set(q.answers.flatMap(a=>a.witness.factorIds)),stats=index.stats(),svg=$("graph");
  set("depth-value",depth);set("graph-language",fixture.name.toUpperCase()+" / "+fixture.code);set("node-count",stats.nodeCount);set("factor-count",stats.factorCount);set("answer-count",q.answers.length);set("edge-count",stats.pairwiseEdgesMaterialized);
  const positions=new Map([["form",[380,232]]]),others=graph.nodes.filter(n=>n.id!=="form");others.forEach((n,i)=>{const angle=-Math.PI/2+i*2*Math.PI/others.length;positions.set(n.id,[380+253*Math.cos(angle),232+158*Math.sin(angle)]);});
  svg.replaceChildren();const deco=el("g",{"aria-hidden":"true",fill:"none",stroke:"#315154","stroke-width":"1","stroke-dasharray":"2 8"});deco.append(el("ellipse",{cx:380,cy:232,rx:255,ry:158}),el("ellipse",{cx:380,cy:232,rx:170,ry:105}));svg.append(deco);
  for(let i=0;i<graph.factors.length;i++){const f=graph.factors[i],p=f.members.map(m=>positions.get(m.nodeId)),cx=p.reduce((a,b)=>a+b[0],0)/p.length,cy=p.reduce((a,b)=>a+b[1],0)/p.length,active=activeFactors.has(f.id),g=el("g",{"aria-hidden":"true"});for(const [x,y] of p)g.append(el("line",{x1:cx,y1:cy,x2:x,y2:y,class:"link-line"+(active?"":" dim")}));const d=el("path",{d:"M "+cx+" "+(cy-8)+" L "+(cx+8)+" "+cy+" L "+cx+" "+(cy+8)+" L "+(cx-8)+" "+cy+" Z",class:"factor-shape"+(active?"":" dim")});d.append(el("title",{},f.type+" · "+f.members.map(m=>m.role+": "+index.getNode(m.nodeId).text).join(" | ")));g.append(d);svg.append(g)}
  for(const n of graph.nodes){const [x,y]=positions.get(n.id),g=el("g",{class:"graph-node"+(n.id===selected?" selected":"")+(visible.has(n.id)?"":" dim"),tabindex:"0",role:"button","aria-label":n.type+": "+n.text,"aria-pressed":n.id===selected?"true":"false","data-node":n.id});const width=Math.max(105,Math.min(202,Array.from(n.text).length*8+32));g.append(el("rect",{x:x-width/2,y:y-26,width,height:52,rx:9}));const label=el("text",{x,y:y-2,"text-anchor":"middle"},n.text);if(n.language==="ar")label.setAttribute("direction","rtl");g.append(label,el("text",{x,y:y+16,"text-anchor":"middle",class:"type"},n.type));g.addEventListener("click",()=>choose(n.id));g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose(n.id)}});svg.append(g);}
  const node=index.getNode(selected);set("node-text",node.text);set("node-type",node.type+" · authored / unreviewed");set("graph-note",fixture.note);$("node-list").replaceChildren();
  if(!q.answers.length){const p=document.createElement("p");p.className="muted";p.textContent="No related records within this query."; $("node-list").append(p)}
  for(const a of q.answers){const n=index.getNode(a.nodeId),b=document.createElement("button"),span=document.createElement("span"),small=document.createElement("small");span.textContent=n.text;span.dir="auto";small.textContent=n.type;b.append(span,small);b.addEventListener("click",()=>choose(n.id));$("node-list").append(b)}
  set("witness",JSON.stringify(q.answers[0]?.witness||{answers:[],automaticEvidenceTransfer:false},null,2));
 }
 function renderLedger(){set("network",ledger.online?"ONLINE":"OFFLINE");$("network").classList.toggle("offline",!ledger.online);set("ledger-form",fixture.form);set("offline",ledger.online?"Go offline":"Reconnect");set("generation",ledger.generation);set("pending",ledger.queue.length);set("records",ledger.records.length);set("rejected",ledger.rejected+" / "+ledger.replays);$("replay").disabled=!ledger.last;$("events").replaceChildren();for(const message of ledger.log){const li=document.createElement("li");li.textContent=message;$("events").append(li);}}
 const actions={capture:"capture",replay:"replay",offline:"toggle",clear:"clear","ledger-reset":"reset"};for(const [id,type] of Object.entries(actions))$(id).addEventListener("click",()=>{ledger=reduceLedger(ledger,{type,form:fixture.form});renderLedger()});
 $("language").addEventListener("change",refreshFixture);$("relation").addEventListener("change",renderGraph);$("depth").addEventListener("input",renderGraph);$("graph-reset").addEventListener("click",()=>{$("depth").value="2";selected="form";$("relation").value="";renderGraph()});
 const scores=[["Constant prior",.250000,.250000],["Smoothed count",.227501,.250505],["Raw Bayesian",.225200,.244358],["Recalibrated",.225796,.252205]];
 function renderChart(){const shifted=$("condition").value==="shifted";$("bars").replaceChildren();for(const [name,m,s] of scores){const v=shifted?s:m,row=document.createElement("div"),head=document.createElement("div"),label=document.createElement("span"),value=document.createElement("b"),track=document.createElement("div"),meter=document.createElement("meter");head.className="bar-head";label.textContent=name;value.textContent=v.toFixed(4);head.append(label,value);track.className="bar-track";meter.min=0;meter.max=.30;meter.value=v;meter.setAttribute("aria-label",name+" Brier score "+v.toFixed(4));if(name==="Raw Bayesian")meter.className="raw";track.append(meter);row.append(head,track);$("bars").append(row)}set("chart-note",shifted?"Shifted condition: recalibration worsens both Brier score and log loss.":"Matched condition: raw Bayesian improvement is modest; no superiority or human learning claim.");}
 $("condition").addEventListener("change",renderChart);refreshFixture();renderChart();
}
startLab(createIncidenceIndex,fixtures,buildFixture,initialLedger,reduceLedger);
