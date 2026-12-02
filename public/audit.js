import {bettingSignal} from './model.js';
// Conservative parser for Telegram's public web preview. No post bodies are returned.
function decode(s){return s.replace(/&(?:amp|quot|apos|lt|gt|#\d+|#x[0-9a-f]+);/gi,m=>{const v=m.slice(1,-1).toLowerCase();if(v[0]==='#'){const n=v[1]==='x'?parseInt(v.slice(2),16):Number(v.slice(1));return Number.isInteger(n)&&n>0&&n<=0x10ffff?String.fromCodePoint(n):m;}return ({amp:'&',quot:'"',apos:"'",lt:'<',gt:'>'})[v]??m;});}
export function auditPreview(html,username,now=Date.now()){
 const expected=username.toLowerCase();const chunks=html.split(/<div\b[^>]*class=["'][^"']*\btgme_widget_message_wrap\b[^"']*["'][^>]*>/i).slice(1);
 const posts=new Map();
 for(const chunk of chunks){const id=chunk.match(/\bdata-post=["']([A-Za-z0-9_]+)\/(\d+)["']/i);const time=chunk.match(/<time\b[^>]*\bdatetime=["']([^"']+)["']/i);if(!id||id[1].toLowerCase()!==expected||!time)continue;const ms=Date.parse(time[1]);if(!Number.isFinite(ms)||ms>now)continue;const text=decode(chunk.replace(/<[^>]*>/g,' '));const links=[...chunk.matchAll(/\bhref=["']([^"']+)["']/gi)].map(x=>decode(x[1])).join(' ');posts.set(id[2],{ms,flag:bettingSignal({description:text+' '+links})});}
 const day=86400000,today=Math.floor(now/day)*day,start=today-7*day;const recent=[...posts.values()].filter(x=>x.ms>=start);const days=new Set(recent.filter(x=>x.ms<today).map(x=>Math.floor(x.ms/day)));const flagged=recent.filter(x=>x.flag).length;
 return {sampleSize:recent.length,observedDays:days.size,activity:days.size===7?'observed':'unknown',betting:flagged?'flagged':recent.length?'sample-clear':'unverified',flaggedPosts:flagged,checkedAt:new Date(now).toISOString(),windowStart:new Date(start).toISOString()};
}
