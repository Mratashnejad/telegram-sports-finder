const normalize=s=>String(s??'').normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\s]+/g,' ').trim().toLowerCase();
export function buildSearchPlan(q,lang,expand,keywords){
 const original=String(q??'').trim();if(!original)return [];
 const term=normalize(original),groups=lang==='fa'||(!lang&&/[\u0600-\u06ff]/u.test(original))?keywords.fa:keywords.en;
 let related=[];
 if(expand){
  if(['ورزش','ورزشی','اخبار ورزشی'].includes(term))related=Object.entries(groups??{}).slice(0,4).flatMap(([,words])=>words);
  else if(['sports','sport','sports news'].includes(term))related=Object.entries(groups??{}).slice(0,4).flatMap(([,words])=>words);
  else if(['فیلم','سینما','سریال'].includes(term))related=['فیلم و سریال','سینما','سریال','نقد فیلم','انیمیشن'];
  else if(['film','movies','cinema','tv series'].includes(term))related=['movies','cinema','TV series','film reviews','animation'];
 }
 const seen=new Set();return [original,...related].filter(word=>{const key=normalize(word);if(!key||seen.has(key))return false;seen.add(key);return true;});
}
export function followingPage(data,current){
 return data.hasMore&&Number.isInteger(data.nextPage)&&data.nextPage>current&&data.nextPage<=34?data.nextPage:null;
}
