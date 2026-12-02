// Each bar is an editorial boundary in this occurrence. Indices in a translation
// refer to source pieces, so translation order and overlapping links are explicit.
function line(source, sound, meanings, note = '') {
  const parts = source.split('|');
  const pronunciation = sound ? sound.split('|') : null;
  const translation = meanings.split('|').map((part, index) => {
    const [prefix, phrase] = part.includes(':') ? part.split(/:(.*)/s, 2) : [String(index), part];
    return { ids: prefix.split('+').map(Number), text: phrase };
  });
  if (pronunciation && pronunciation.length !== parts.length ||
      translation.some(t => !t.text || t.ids.some(i => !Number.isInteger(i) || i < 0 || i >= parts.length))) {
    throw Error('Invalid reading alignment for ' + source);
  }
  return {parts, pronunciation, translation, note};
}
export const lines = {
  'he-tea': line('אני |מעדיף |קפה |על פני |תה.', 'ani|ma’adif|kafé|al p’nei|teh', 'I|prefer|coffee|over|tea.'),
  'picture-water': line('桌上|有|一杯|水。','zhuō shang|yǒu|yì bēi|shuǐ','1:There is|2:a glass of|3:water|0:on the table.'),
  'picture-book': line('我|在读|这本|书。','wǒ|zài dú|zhè běn|shū','I|am reading|this|book.'),
  'picture-house': line('他们|住在|那座|房子|里。','tāmen|zhù zài|nà zuò|fángzi|lǐ','0:They|1:live|1+4:in|2:that|3:house.'),
  'picture-sun': line('太阳|从东边|升起。','tàiyáng|cóng dōngbian|shēngqǐ','0:The sun|2:rises|1:in the east.'),
  'picture-bank': line('她|去|银行|存钱。','tā|qù|yínháng|cún qián','She|goes to|the bank|to deposit money.'),
  'zh-two-volumes': line('我|买了|两本|书。','wǒ|mǎi le|liǎng běn|shū','I|bought|two|books.'),
  'zh-yesterday': line('我|昨天|去了|图书馆。','wǒ|zuótiān|qù le|túshūguǎn','0:I|2:went to|3:the library|1:yesterday.'),
  'ar-she-pronoun': line('ليلى |طبيبة. |هي |تعمل |هنا.','Laylā|ṭabība|hiya|taʿmal|hunā','Layla|is a doctor.|She|works|here.'),
  'ar-books-number': line('على الطاولة |ثلاثة |كتب.','ʿalā ṭ-ṭāwila|thalāthat|kutub','0:On the table are|1:three|2:books.'),
  'ru-poor-folk-books': line('…ничего |не читала, |ни одной |книги…','nichevó|ne chitála|ni odnóy|knígi','1:…had read|0:nothing,|2:not a single|3:book…'),
  'ru-tomorrow': line('Мы |вернёмся |завтра.','my|vernyómsya|závtra','We|will return|tomorrow.'),
  'ko-two-books': line('가방에 |책이 |두 권 |있어요.','gabange|chaegi|du gwon|isseoyo','3:There are|2:two|1:books|0:in the bag.'),
  'ko-yesterday': line('어제 |친구를 |만났어요.','eoje|chingureul|mannasseoyo','2:I met|1:a friend|0:yesterday.'),
  'ja-yesterday': line('昨日、|図書館に|行きました。','kinō|toshokan ni|ikimashita','0:Yesterday,|2:I went|1:to the library.'),
  'ja-three-books': line('机の上に|本が|三冊|あります。','tsukue no ue ni|hon ga|san-satsu|arimasu','3:There are|2:three|1:books|0:on the desk.'),
  'sw-tea': line('Ninapendelea |kahawa |kuliko |chai.',null,'I prefer|coffee|over|tea.'),
  'en-river-bank': line('We sat |on the bank |beside the river.',null,'We sat|on the riverbank|next to the river.'),
  'en-left-direction': line('At the next street, |turn |left.',null,'At the next street,|turn|left.'),
  'fr-tomorrow': line('Nous |allons |au marché |demain.',null,'We|are going|to the market|tomorrow.'),
  'fr-negation': line('Paul |ne |boit |pas |de café.',null,'0:Paul|1+3:does not|2:drink|4:coffee.'),
  'es-letter': line('Marta |recibió |una carta |de su hermana.',null,'Marta|received|a letter|from her sister.'),
  'es-no-hay': line('No hay |pan |en la cocina.',null,'There is no|bread|in the kitchen.'),
  'tr-yesterday': line('Dün |parka |gittim.',null,'0:Yesterday|2:I went|1:to the park.'),
  'tr-three': line('Masada |üç |kitap |var.',null,'3:There are|1:three|2:books|0:on the table.'),
  'de-without': line('Ich |trinke |Tee |ohne |Zucker.',null,'I|drink|tea|without|sugar.'),
  'de-tomorrow': line('Morgen |besuchen |wir |das Museum.',null,'0:Tomorrow|2:we|1:will visit|3:the museum.'),
  'it-negation': line('Non |bevo |caffè.',null,'1:I|0:do not|1:drink|2:coffee.'),
  'it-tomorrow': line('Partiamo |domani.',null,'We are leaving|tomorrow.'),
  'pt-three': line('Ela |comprou |três |livros.',null,'She|bought|three|books.'),
  'pt-negation': line('Eu |não |bebo |café.',null,'I|do not|drink|coffee.')
};
export const arabicExample = line('ف|كلم|ت|لك|ياهم','fa|kallam|t|lak|yāhon',
  '0:So|1+2:I spoke|1+4:to them|3:for you.',
  'One possible Levantine reading. The unvowelled ت could indicate “I” or “you”. The vowels, addressee and final pronoun depend on the speaker and context.');

export const bridgeLines = {
  'zh-CN':line('谢谢|老师。','xièxie|lǎoshī','Thank you,|teacher.'),
  he:lines['he-tea'],sw:lines['sw-tea'],
  ar:line('أفضّل |القهوة |على |الشاي.','ufaḍḍil|al-qahwa|ʿalā|ash-shāy','I prefer|coffee|over|tea.'),
  en:line('I |prefer |coffee |to |tea.',null,'I|prefer|coffee|over|tea.'),
  es:line('Prefiero |el café |al |té.',null,'I prefer|coffee|over|tea.'),
  fr:line('Je |préfère |le café |au |thé.',null,'I|prefer|coffee|over|tea.'),
  ru:line('Я |предпочитаю |кофе |чаю.','ya|predpochitáyu|kófe|cháyu','I|prefer|coffee|to tea.'),
  tr:line('Kahveyi |çaya |tercih ederim.',null,'2:I prefer|0:coffee|1:to tea.'),
  de:line('Ich |mag |Kaffee |lieber als |Tee.',null,'0:I|1+3:prefer|2:coffee|3:over|4:tea.'),
  ko:line('나는 |차보다 |커피를 |더 좋아해요.','naneun|chaboda|keopireul|deo joahaeyo','0:I|3:prefer|2:coffee|1:to tea.'),
  ja:line('私は|紅茶より|コーヒーが|好きです。','watashi wa|kōcha yori|kōhī ga|suki desu','0:I|3:prefer|2:coffee|1:to black tea.'),
  it:line('Preferisco |il caffè |al |tè.',null,'I prefer|coffee|over|tea.'),
  pt:line('Prefiro |café |a |chá.',null,'I prefer|coffee|over|tea.')
};
