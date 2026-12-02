import {channelRow} from '../public/model.js';
import {auditPreview} from '../public/audit.js';
// Publicly documented candidate handles. Counts are only accepted after a live Telegram check.
export const candidates = [
  {
    "username": "varzesh3",
    "title": "ورزش سه",
    "tags": "ورزش اخبار ورزشی ورزش ایران ورزش جهان فوتبال فوتبال ایران فوتبال جهان لیگ برتر لیگ قهرمانان جام جهانی نقل و انتقالات نتایج زنده خلاصه بازی تیم ملی والیبال کشتی",
    "sourceUrl": "https://chatcrawler.app/fa/c/t/sports"
  },
  {
    "username": "ft360_ir",
    "title": "فوتبال ۳۶۰",
    "tags": "ورزش اخبار ورزشی فوتبال فوتبال ایران فوتبال جهان لیگ برتر لیگ قهرمانان جام جهانی نقل و انتقالات نتایج زنده خلاصه بازی تیم ملی",
    "sourceUrl": "https://telegramchannels.io/channel/ft360ir"
  },
  {
    "username": "sportspersiana",
    "title": "پرشیانا اسپورت",
    "tags": "ورزش اخبار ورزشی ورزش ایران ورزش جهان فوتبال فوتبال ایران فوتبال جهان لیگ برتر لیگ قهرمانان تیم ملی",
    "sourceUrl": "https://telegramchannels.io/channel/sportspersiana"
  },
  {
    "username": "Persiana_Soccer",
    "title": "پرشیانا ساکر",
    "tags": "ورزش اخبار ورزشی فوتبال فوتبال ایران لیگ برتر نقل و انتقالات تیم ملی",
    "sourceUrl": "https://chatcrawler.app/fa/c/t/sports"
  },
  {
    "username": "SportBaadNews",
    "title": "Sport Bad News",
    "tags": "ورزش اخبار ورزشی فوتبال فوتبال جهان لیگ قهرمانان نقل و انتقالات خلاصه بازی",
    "sourceUrl": "https://chatcrawler.app/fa/c/t/sports"
  },
  {
    "username": "Perspolisirfans",
    "title": "کانال هواداران پرسپولیس",
    "tags": "ورزش اخبار ورزشی فوتبال فوتبال ایران پرسپولیس لیگ برتر نقل و انتقالات",
    "sourceUrl": "https://chatcrawler.app/fa/c/t/sports"
  },
  {
    "username": "es_qb",
    "title": "کانال هواداران استقلال",
    "tags": "ورزش اخبار ورزشی فوتبال فوتبال ایران استقلال لیگ برتر نقل و انتقالات",
    "sourceUrl": "https://chatcrawler.app/fa/c/t/sports"
  },
  {
    "username": "Sorkh1967",
    "title": "کانال هواداران پرسپولیس ایران",
    "tags": "ورزش اخبار ورزشی فوتبال فوتبال ایران پرسپولیس لیگ برتر نقل و انتقالات",
    "sourceUrl": "https://chatcrawler.app/fa/c/t/sports"
  },
  {
    "username": "bistodo",
    "title": "بیست و دو",
    "tags": "ورزش اخبار ورزشی فوتبال فوتبال ایران فوتبال جهان لیگ قهرمانان نقل و انتقالات",
    "sourceUrl": "https://chatcrawler.app/fa/c/t/sports"
  },
  {
    "username": "futballbadtv",
    "title": "Futball Bad Tv",
    "tags": "ورزش اخبار ورزشی فوتبال فوتبال جهان فوتبال ایران لیگ قهرمانان لیگ برتر",
    "sourceUrl": "https://chatcrawler.app/fa/c/t/sports"
  },
  {
    "username": "futball",
    "title": "FFN",
    "tags": "ورزش اخبار ورزشی فوتبال فوتبال جهان لیگ قهرمانان نتایج زنده",
    "sourceUrl": "https://chatcrawler.app/fa/c/t/sports"
  }
];
const norm=s=>String(s??'').normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\s]+/g,' ').trim().toLowerCase();
export function findPersian(q){const term=norm(q);return candidates.filter(c=>norm(c.title+' '+c.tags+' '+c.username).includes(term));}
export function parseMembers(html){
 const counter=html.match(/<div\b[^>]*class=["'][^"']*\btgme_header_counter\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1];
 const plain=counter?.replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;|&#8239;/gi,' ');
 const nested=plain?.match(/^\s*([\d,.\s\u00a0\u202f]+)\s*([KM])?\s*subscribers\b/i);
 const match=nested||html.match(/class=["'][^"']*\btgme_header_counter\b[^"']*["'][^>]*>\s*([\d,.\s\u00a0\u202f]+)\s*([KM])?\s*subscribers\b/i)||html.match(/class=["'][^"']*\btgme_page_extra\b[^"']*["'][^>]*>\s*([\d,.\s\u00a0\u202f]+)\s*([KM])?\s*subscribers\b/i);
 if(!match)return null;
 const n=Number(match[1].replace(/[,\s\u00a0\u202f]/g,''));return Number.isFinite(n)?Math.floor(n*(match[2]?.toUpperCase()==='M'?1e6:match[2]?.toUpperCase()==='K'?1e3:1)):null;
}
const cache=new Map();
async function check(c){
 const cached=cache.get(c.username);if(cached&&Date.now()-cached.at<600000)return cached.row;
 const r=await fetch('https://t.me/s/'+c.username,{headers:{Accept:'text/html','Accept-Language':'en'},redirect:'error',signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error('Telegram preview '+r.status);
 const html=await r.text(),members=parseMembers(html);if(members===null)throw Error('Subscriber count unavailable');
 const row=channelRow({...c,type:'channel',members,language:'fa'},null);
 if(!row)return null;
 const a=auditPreview(html,c.username);
 const last=[...html.matchAll(/<time\b[^>]*\bdatetime=["']([^"']+)["']/gi)].map(m=>Date.parse(m[1])).filter(n=>Number.isFinite(n)&&n<=Date.now()).sort((a,b)=>b-a)[0];
 const result={...row,sourceUrl:c.sourceUrl,lastPostAt:last?new Date(last).toISOString():null,...a,betting:row.betting==='flagged'||a.betting==='flagged'?'flagged':a.betting};
 if(!a.sampleSize){delete result.checkedAt;result.betting=row.betting;}
 cache.set(c.username,{at:Date.now(),row:result});return result;
}
export async function searchPersian(q,page){
 const all=findPersian(q),batch=all.slice((page-1)*10,page*10);
 const settled=await Promise.allSettled(batch.map(check));
 return {rows:settled.filter(x=>x.status==='fulfilled'&&x.value).map(x=>x.value),incomplete:settled.filter(x=>x.status==='rejected').length,hasMore:all.length>page*10,source:'persian-catalog',candidateCount:batch.length};
}
