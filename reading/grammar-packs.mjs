import {lines} from './lines.mjs';

const revision = '2026-12-02.1';
const pattern = (id, label, note) => ({id,label,note});
const source = (id, parts, translation, reader) => ({
  id, parts, translation:translation.map(([ids,text]) => ({ids,text})), ...(reader && {reader})
});
const reading = (id, term, form, meaning, pattern, source, units, queries, features) =>
  ({id,term,form,meaning,pattern,source,units,queries,features});
function pack(language, patterns, sources, readings) {
  return {schema:1, id:'nabu.'+language, revision, language, glossLanguage:'en', patterns, sources, readings};
}
const second = ['second person singular','2nd person singular','segunda persona del singular','tú'];
const past = pattern('tu-ar-past','tú · preterite','For these regular -ar verbs, -aste marks tú in the preterite. In the pronominal forms, te comes before the finite verb.');
const state = pattern('estar-agreement','estar · adjective agreement','Estás carries second-person singular. Concentrado and concentrada agree with the person described.');
const spanish = pack('es',[past,state],[
  source('text',['Te ','concentr','aste',' en el texto.'],[[[2],'You '],[[0,1,2],'concentrated '],[[3],'on the text.']]),
  source('attention',['Concentr','aste',' tu atención.'],[[[1],'You '],[[0,1],'concentrated '],[[2],'your attention.']]),
  source('focused-m',['Estás ','concentrado','.'],[[[0],'You are '],[[1],'focused'],[[2],'.']]),
  source('focused-f',['Estás ','concentrada','.'],[[[0],'You are '],[[1],'focused'],[[2],'.']]),
  source('task',['Te ','enfoc','aste',' en la tarea.'],[[[2],'You '],[[0,1,2],'focused '],[[3],'on the task.']]),
  source('detail',['Te ','fij','aste',' en el detalle.'],[[[2],'You '],[[0,1,2],'noticed '],[[3],'the detail.']])
],[
  reading('act','concentrarse.attend','te concentraste','You concentrated on something.',past.id,'text',[0,1,2],['concentrated','concentrarse','you concentrated on the text'],second),
  reading('masc','concentrado.focused','estás concentrado','You are focused (masculine singular).',state.id,'focused-m',[0,1],['concentrated','focused','you are focused'],second),
  reading('fem','concentrado.focused','estás concentrada','You are focused (feminine singular).',state.id,'focused-f',[0,1],['concentrated','focused','you are focused'],second),
  reading('transitive','concentrar.direct','concentraste','You concentrated something, such as your attention.',past.id,'attention',[0,1],['concentrated','concentrar'],second),
  reading('focus','enfocarse.attend','te enfocaste','You focused on the task.',past.id,'task',[0,1,2],['enfocarse'],second),
  reading('notice','fijarse.notice','te fijaste','You noticed the detail.',past.id,'detail',[0,1,2],['fijarse'],second)
]);

spanish.questionFrames = ['¿Cuál es la {feature} de {term} en {language}?'];

// Bind existing reader passages by all source coordinates and their verbatim text.
// Reuse the reader's alignments unless this reading needs a finer morpheme boundary.
function linked(language, passage, rule, term, form, meaning, units, queries, custom) {
  const line = lines[passage], legacy = passage === 'ru-poor-folk-books';
  const binding = legacy ? {sourceId:'rvb-poor-folk-bookshelf',revision:'rvb-excerpt-20261127-v1',anchor:'knigi-excerpt-one'} :
    {sourceId:'authored-'+passage,revision:'authored-2026-11-27-v1',anchor:'occurrence-'+passage};
  const s = custom ? source(passage, ...custom, binding) : {id:passage,parts:line.parts,translation:line.translation,reader:binding};
  if (s.parts.join('') !== line.parts.join('')) throw Error('Source text changed: '+passage);
  return pack(language,[rule],[s],[reading('example',term,form,meaning,rule.id,passage,units,queries)]);
}
const french = linked('fr','fr-negation',pattern('negative','ne … pas','Ne and pas surround the finite verb boit. Both pieces express negation.'),'ne-pas.negative','ne … pas','does not',[1,3],['negation','ne pas','ne boit pas']);
const chinese = linked('zh','zh-two-volumes',pattern('classifier','Numeral + classifier + noun','本 is the classifier for books here. English pluralizes books and leaves the classifier unspoken.'),'ben.classifier','本','classifier for books',[3],['classifier','measure word','两本'],[
  ['我','买了','两','本','书','。'],[[[0],'I '],[[1],'bought '],[[2],'two '],[[4],'books'],[[5],'.']]
]);
const turkish = linked('tr','tr-yesterday',pattern('dative','Dative suffix','The suffix -a marks the destination. English places to before the noun.'),'dative.goal','-a','to (a destination)',[2],['dative','parka'],[
  ['Dün ','park','a ','gittim.'],[[[0],'Yesterday '],[[3],'I went '],[[2],'to '],[[1],'the park.']]
]);
const russian = linked('ru','ru-poor-folk-books',pattern('genitive','Genitive singular','Ни одной calls for the genitive singular книги in this passage.'),'kniga.book','книги','of a book (genitive singular)',[3],['book'],[
  ['…ничего ','не читала, ','ни одной ','книги','…'],[[[1],'…had read '],[[0],'nothing, '],[[2],'not a single '],[[3],'book'],[[4],'…']]
]);
russian.patterns.push(pattern('nominative','Nominative plural','Книги is the plural subject of лежат.'),pattern('accusative','Accusative plural','Книги is the plural direct object of вижу.'));
russian.sources.push(source('shelf',['Книги ','лежат ','на полке.'],[[[0],'The books '],[[1],'lie '],[[2],'on the shelf.']]),source('see',['Я ','вижу ','книги','.'],[[[0],'I '],[[1],'see '],[[2],'books'],[[3],'.']]));
russian.readings.push(reading('subject','kniga.book','книги','books (plural subject)','nominative','shelf',[0],['book']),reading('object','kniga.book','книги','books (plural object)','accusative','see',[2],['book']));

const arabic = linked('ar','ar-she-pronoun',pattern('pronoun','Independent subject pronoun','هي refers back to Layla in the second sentence.'),'hiya.she','هي','she',[2],['هي','she']);
arabic.patterns.push(pattern('perfect','Perfect · subject suffix','Without vowel marks, كلمت can have several readings. In these readings the short vowel on ت distinguishes I, you (masculine) and you (feminine).'));
// The unvowelled source can be read three ways. Each translation belongs to its own reading.
for (const [key,suffix,subject] of [['speaker','تُ','I'],['addressee-m','تَ','You (masculine)'],['addressee-f','تِ','You (feminine)']]) {
  arabic.sources.push(source(key,['كلم','ت',' مريم.'],[[[1],subject+' '],[[0,1],'spoke to '],[[2],'Mary.']]));
  arabic.readings.push(reading(key,'kallama.speak','كلّم'+suffix,subject+' spoke to Mary.','perfect',key,[0,1],['كلمت']));
}

export const bundledPacks = [spanish,french,chinese,turkish,russian,arabic,
  linked('de','de-tomorrow',pattern('v2','Verb-second order','With Morgen first in this statement, the finite verb besuchen comes before its subject wir.'),'besuchen.visit','besuchen','will visit',[1],['word order','verb second']),
  linked('ja','ja-yesterday',pattern('goal','Destination particle に','に follows the destination. English places to before the library.'),'ni.goal','に','to (destination)',[2],['particle','destination'],[
    ['昨日、','図書館','に','行きました。'],[[[0],'Yesterday, '],[[3],'I went '],[[2],'to '],[[1],'the library.']]
  ]),
  linked('ko','ko-yesterday',pattern('object','Object particle 를','를 follows 친구 and marks the friend as the object of 만났어요.'),'reul.object','를','object marker',[2],['particle','object marker'],[
    ['어제 ','친구','를 ','만났어요.'],[[[3],'I met '],[[1],'a friend '],[[0],'yesterday.']]
  ]),
  linked('it','it-negation',pattern('negative','Non + finite verb','Non comes before bevo. The ending of bevo identifies the first-person singular subject.'),'non.negative','non','not',[0],['negation']),
  linked('pt','pt-negation',pattern('negative','Não + finite verb','Não precedes the verb bebo in this statement.'),'nao.negative','não','not',[1],['negation']),
  linked('he','he-tea',pattern('comparison','Comparative expression','על פני introduces the alternative in this expression of preference.'),'al-pnei.preference','על פני','over (in preference to)',[3],['preference']),
  linked('sw','sw-tea',pattern('subject','Subject prefix ni-','Ni- marks the first-person singular subject of ninapendelea.'),'ni.subject','ni-','I (subject prefix)',[0],['subject prefix'],[
    ['Ni','napendelea ','kahawa ','kuliko ','chai.'],[[[0],'I '],[[1],'prefer '],[[2],'coffee '],[[3],'over '],[[4],'tea.']]
  ]),
  linked('en','en-left-direction',pattern('imperative','Imperative','Turn begins the instruction. The addressee is understood.'),'turn.direction','turn','change direction',[1],['imperative'])
];

// Additional constructions in the reader's original, revision-bound sentences.
// Separate pack IDs keep previously exported occurrence histories resolvable.
const constructions = [
  ['ar','ar-books-number','number agreement','ثلاثة','three',1,'ثلاثة counts the plural noun كتب here.'],
  ['de','de-without','preposition','ohne','without',3,'Ohne introduces what is excluded from the drink.'],
  ['en','en-river-bank','prepositional phrase','on the bank','location',1,'On the bank tells us where the speakers sat.'],
  ['es','es-letter','preterite','recibió','received',1,'Recibió marks a completed event with Marta as its subject.'],
  ['es','es-no-hay','negative existential','No hay','there is no',0,'No hay expresses the absence of bread.'],
  ['fr','fr-tomorrow','time reference','demain','tomorrow',3,'Demain gives a future interpretation to the present-tense allons.'],
  ['he','he-tea','present agreement','מעדיף','prefer',1,'מעדיף is masculine singular here. אני identifies the speaker.'],
  ['it','it-tomorrow','understood subject','Partiamo','we leave',0,'The verb ending supplies the plural subject. Domani places the event tomorrow.'],
  ['ja','ja-three-books','counter','三冊','three volumes',2,'冊 counts bound volumes. The quantity follows 本が here.'],
  ['ko','ko-two-books','counting unit','두 권','two volumes',2,'두 combines with 권 to count books.'],
  ['pt','pt-three','past tense','comprou','bought',1,'Comprou places the purchase in the past with ela as subject.'],
  ['ru','ru-tomorrow','future tense','вернёмся','will return',1,'The perfective verb gives a future reading with мы as subject.'],
  ['sw','sw-tea','comparison','kuliko','than',2,'Kuliko introduces the alternative in this preference statement.'],
  ['tr','tr-three','existence','var','there is or are',3,'Var expresses existence at the end of this sentence.'],
  ['zh','picture-water','existence','有','there is',1,'The place comes before 有 and the thing present follows it.'],
  ['zh','picture-book','ongoing action','在读','am reading',1,'在 before 读 presents the reading as ongoing.'],
  ['zh','picture-house','location','里','inside',4,'里 follows the house and helps locate the action inside it.'],
  ['zh','picture-sun','direction','从东边','from the east',1,'从 names the starting direction before the verb.'],
  ['zh','picture-bank','purpose','存钱','deposit money',3,'The second verb phrase tells why she goes to the bank.'],
  ['zh','zh-yesterday','time reference','昨天','yesterday',1,'昨天 comes before the verb here and sets the time.']
];
for (const [lang,passage,label,form,meaning,unit,note] of constructions) {
  const extra=linked(lang,passage,pattern('construction',label,note),passage,form,meaning,[unit],[label]);
  const src=extra.sources[0], part=src.parts[unit], suffix=part.slice(form.length);
  if (unit===src.parts.length-1 && part.startsWith(form) && /^[.。…]+$/u.test(suffix)) {
    src.parts=[...src.parts.slice(0,unit),form,suffix];
  }
  extra.id='nabu.reader.'+passage;
  bundledPacks.push(extra);
}
