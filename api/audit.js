import {authorized} from './search.js';
import {auditPreview} from '../public/audit.js';
const cache=new Map();
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET')return res.status(405).json({error:'method'});
 if(!authorized(req))return res.status(401).json({error:'unauthorized'});
 const username=typeof req.query.username==='string'?req.query.username:'';
 if(!/^[A-Za-z0-9_]{4,32}$/.test(username))return res.status(400).json({error:'invalid'});
 const key=username.toLowerCase();const hit=cache.get(key);if(hit&&Date.now()-hit.at<600000)return res.status(200).json(hit.value);
 try{const r=await fetch('https://t.me/s/'+username,{redirect:'error',signal:AbortSignal.timeout(10000),headers:{Accept:'text/html'}});if(r.status===429)return res.status(429).json({error:'rate'});if(!r.ok)return res.status(502).json({error:'upstream'});const value=auditPreview(await r.text(),username);if(!value.sampleSize)return res.status(502).json({error:'unavailable'});if(cache.size>=200)cache.delete(cache.keys().next().value);cache.set(key,{at:Date.now(),value});return res.status(200).json(value);}catch{return res.status(502).json({error:'upstream'});}
}
