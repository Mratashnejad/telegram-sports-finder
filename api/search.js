import { timingSafeEqual } from 'node:crypto';
import { channelRow } from '../public/model.js';
import {searchPersian} from '../lib/persian.js';
const base='https://telegramchannels.io/api/v1';
const cache=new Map();
const ttl=10*60_000;
class UpstreamError extends Error { constructor(status,retry){super('Directory request failed');this.status=status;this.retry=retry;} }
async function get(path){
 const hit=cache.get(path); if(hit && Date.now()-hit.at<ttl)return hit.data;
 const response=await fetch(base+path,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw new UpstreamError(response.status,response.headers.get('Retry-After'));
 const data=await response.json(); if(cache.size>=400)cache.delete(cache.keys().next().value);cache.set(path,{at:Date.now(),data});return data;
}
export function authorized(req){const key=process.env.APP_ACCESS_KEY;if(!key)return !process.env.VERCEL_ENV||process.env.VERCEL_ENV==='development';const supplied=Buffer.from(String(req.headers['x-access-key']??''));const expected=Buffer.from(key);return supplied.length===expected.length&&timingSafeEqual(supplied,expected);}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'method'});}
 if(!authorized(req))return res.status(401).json({error:'unauthorized'});
 const q=typeof req.query.q==='string'?req.query.q.trim():'';
 const lang=typeof req.query.lang==='string'?req.query.lang:'';
 const page=Number(req.query.page??1);
 if(!q||q.length>100||!['','fa','en','ru','ar','tr','de','es','fr','hy'].includes(lang)||!Number.isInteger(page)||page<1||page>10)return res.status(400).json({error:'invalid'});
 if(lang==='fa'||(!lang&&/[\u0600-\u06ff]/u.test(q))){try{const result=await searchPersian(q,page);console.info('search',JSON.stringify({source:result.source,candidates:result.candidateCount,rows:result.rows.length,incomplete:result.incomplete}));return res.status(200).json(result);}catch(e){console.warn('persian search failed',e.name);return res.status(502).json({error:'upstream'});}}
 const query=new URLSearchParams({q,type:'channel',min_members:'15001',sort:'members',perPage:'10',page:String(page)});if(lang)query.set('language',lang);
 try{
  const data=await get('/channels?'+query);if(!Array.isArray(data.channels))throw new Error('Unexpected directory schema');
  const candidates=[...new Map(data.channels.filter(c=>channelRow(c,null)).map(c=>[c.username.toLowerCase(),c])).values()].slice(0,10);
  const rows=[];let incomplete=0;
  for(let i=0;i<candidates.length;i+=3){
   const chunk=await Promise.allSettled(candidates.slice(i,i+3).map(async c=>{const detail=await get('/channels/'+encodeURIComponent('@'+c.username.replace(/^@/,'')));return channelRow(detail.channel??c,detail.stats);}));
   for(let j=0;j<chunk.length;j++){const result=chunk[j];if(result.status==='fulfilled'){if(result.value)rows.push(result.value);}else{incomplete++;const fallback=channelRow(candidates[i+j],null);if(fallback)rows.push(fallback);}}
   const limited=chunk.find(r=>r.status==='rejected'&&r.reason?.status===429);if(limited){for(const c of candidates.slice(i+3)){const row=channelRow(c,null);if(row)rows.push(row);incomplete++;}return res.status(200).json({rows,incomplete,limited:true,retryAfter:limited.reason.retry,hasMore:(data.hasMore??data.channels.length===10)&&page<10});}
  }
  return res.status(200).json({rows,incomplete,hasMore:(data.hasMore??data.channels.length===10)&&page<10});
 }catch(e){console.warn('directory search failed',e.status??e.name);if(e.status===429){if(/^\d+$/.test(e.retry??''))res.setHeader('Retry-After',e.retry);return res.status(429).json({error:'rate',retryAfter:e.retry});}return res.status(502).json({error:'upstream'});}
}
