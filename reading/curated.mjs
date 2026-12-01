// Contextual overrides replace draft phrase glosses where grammar changes
// alignment. Indices are occurrence-piece IDs, never lookup strings.
const he={
 en:['I','prefer','coffee','over','tea.'],ar:['أنا','أفضّل','القهوة','على','الشاي.'],
 he:['אני','מעדיף','קפה','על פני','תה.'],es:['Yo','prefiero','el café','al','té.'],
 fr:['Je','préfère','le café','au','thé.'],de:['Ich','ziehe','Kaffee','dem Tee','vor.'],
 ru:['Я','предпочитаю','кофе','чаю.'],zh:['比起','茶，','我','更喜欢','咖啡。'],
 pt:['Eu','prefiro','café','a','chá.'],it:['Io','preferisco','il caffè','al','tè.'],
 tr:['Ben','kahveyi','çaya','tercih ederim.'],sw:['Ninapendelea','kahawa','kuliko','chai.'],
 ko:['나는','차보다','커피를','더 좋아한다.'],ja:['私は','お茶より','コーヒーの方が','好きです。']
};
const order={de:[[0],[1],[2],[3,4],[1]],ru:[[0],[1],[2],[3,4]],zh:[[3],[4],[0],[1],[2]],tr:[[0],[2],[3,4],[1]],sw:[[0,1],[2],[3],[4]],ko:[[0],[3,4],[2],[1]],ja:[[0],[3,4],[2],[1]]};
export const hebrewTea=Object.fromEntries(Object.entries(he).map(([l,words])=>[l,words.map((text,i)=>({text,ids:order[l]?.[i]||[i]}))]));
export const arabicReadings={
 ar:[{text:'فـ',ids:[0]},{text:'أنا كلّمت',ids:[1,2]},{text:'هُم',ids:[1,4]},{text:'من أجلك.',ids:[3]}],
 fr:[{text:'Alors',ids:[0]},{text:'je leur ai parlé',ids:[1,2,4]},{text:'pour toi.',ids:[3]}],
 es:[{text:'Así que',ids:[0]},{text:'les hablé',ids:[1,2,4]},{text:'por ti.',ids:[3]}],
 he:[{text:'אז',ids:[0]},{text:'דיברתי',ids:[1,2]},{text:'איתם',ids:[1,4]},{text:'בשבילך.',ids:[3]}]
};
