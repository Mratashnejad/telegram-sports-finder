import {timingSafeEqual} from 'node:crypto';
import {mapCatalogItem,PAGE_SIZE,MAX_PAGE} from '../lib/catalog.js';
const cache=new Map(),TTL=5*60_000;
export function authorized(req){const key=process.env.APP_ACCESS_KEY;if(!key)return !process.env.VERCEL_ENV||process.env.VERCEL_ENV==='development';const supplied=Buffer.from(String(req.headers['x-access-key']??''));const expected=Buffer.from(key);return supplied.length===expected.length&&timingSafeEqual(supplied,expected);}
async function catalog(q,page){
 const url='https://tgden.com/api/catalog?'+new URLSearchParams({q,type:'channel',limit:String(PAGE_SIZE),offset:String((page-1)*PAGE_SIZE)});
 const hit=cache.get(url);if(hit&&Date.now()-hit.at<TTL)return hit.data;
 const response=await fetch(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(18000)});
 if(!response.ok)throw Object.assign(new Error('Catalog HTTP error'),{status:response.status,retry:response.headers.get('Retry-After')});
 const data=await response.json();
 if(!Array.isArray(data.items)||data.isDemo===true||typeof data.total!=='number'||!Number.isFinite(data.total)||data.total<0)throw new Error('Invalid catalog response');
 if(cache.size>=200)cache.delete(cache.keys().next().value);
 cache.set(url,{at:Date.now(),data});return data;
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'method'});}
 if(!authorized(req))return res.status(401).json({error:'unauthorized'});
 const q=typeof req.query.q==='string'?req.query.q.trim():'';
 const lang=typeof req.query.lang==='string'?req.query.lang:'';
 const page=Number(req.query.page??1);
 if(!q||q.length>100||!['','fa','en','ru','ar','tr','de','es','fr','hy'].includes(lang)||!Number.isInteger(page)||page<1||page>MAX_PAGE)return res.status(400).json({error:'invalid'});
 try{
  const data=await catalog(q,page);
  const excluded={members:0,language:0,invalid:0};
  const mapped=[];
  for(const item of data.items){
   const row=mapCatalogItem(item,'');
   if(!row){if(item?.entity_type==='channel'&&item?.is_private===false&&typeof item.subscribers_count==='number'&&item.subscribers_count<=15000)excluded.members++;else excluded.invalid++;continue;}
   if(lang&&!mapCatalogItem(item,lang)){excluded.language++;continue;}
   mapped.push(row);
  }
  const rows=[...new Map(mapped.map(x=>[x.username.toLowerCase(),x])).values()].sort((a,b)=>b.members-a.members);
  const hasMore=data.items.length>0&&page*PAGE_SIZE<data.total&&page<MAX_PAGE;
  console.info('catalog search',JSON.stringify({page,total:data.total,scanned:data.items.length,matched:rows.length}));
  return res.status(200).json({rows,hasMore,nextPage:hasMore?page+1:null,total:data.total,scanned:data.items.length,excluded,truncated:page===MAX_PAGE&&page*PAGE_SIZE<data.total,source:'tgden',incomplete:0});
 }catch(e){console.warn('catalog search failed',e.status??e.name);if(e.status===429){if(/^\d+$/.test(e.retry??''))res.setHeader('Retry-After',e.retry);return res.status(429).json({error:'rate'});}return res.status(502).json({error:'upstream'});}
}
