const normalize=s=>String(s??'').normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\s]+/g,' ').trim().toLowerCase();
export function buildSearchPlan(q,lang,expand,keywords){
 const original=String(q??'').trim();if(!original)return [];
 const term=normalize(original),persian=lang==='fa'||(!lang&&/[\u0600-\u06ff]/u.test(original));
 let related=[];
 if(expand){
  if(['ورزش','ورزشی','اخبار ورزشی','sports','sport','sports news'].includes(term)){
   const fa=Object.entries(keywords.fa??{}).slice(0,4).flatMap(([,words])=>words);
   const en=Object.entries(keywords.en??{}).slice(0,4).flatMap(([,words])=>words);
   related=persian||!lang?['sports','ورزش',...fa.flatMap((word,index)=>[word,en[index]]),...en.slice(fa.length)]:['sports',...en];
  }
  else if(['فیلم','سینما','سریال','film','movie','movies','cinema','tv series'].includes(term))related=persian||!lang?['فیلم','movies','سینما','cinema','سریال','TV series','فیلم و سریال','film','نقد فیلم','film reviews','انیمیشن','animation']:['movies','cinema','TV series','film','film reviews','animation'];
 }
 const seen=new Set();return [original,...related].filter(word=>{const key=normalize(word);if(!key||seen.has(key))return false;seen.add(key);return true;});
}
export function followingPage(data,current){
 return data.hasMore&&Number.isInteger(data.nextPage)&&data.nextPage>current&&data.nextPage<=34?data.nextPage:null;
}
