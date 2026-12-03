import {csv} from './model.js';
import {xlsx} from './excel.js';
import {buildSearchPlan,followingPage} from './search-plan.js';
const [t,keywords]=await Promise.all(['/i18n.json','/keywords.json'].map(async url=>{const r=await fetch(url);if(!r.ok)throw Error(url);return r.json();}));
const $=id=>document.getElementById(id),make=(tag,value)=>{const el=document.createElement(tag);if(value!==undefined)el.textContent=value;return el;};
for(const [id,key] of Object.entries({title:'title',subtitle:'subtitle',keywordLabel:'keyword',langLabel:'language',accessLabel:'access',search:'search',next:'next',likelyLabel:'likely',hideBetLabel:'hideBet',csv:'csv',json:'json',excel:'excel',note:'note',batchTitle:'batch',batchHint:'batchHint',batchLabel:'batchLabel',batchStart:'batch',stop:'stop',verifyVisible:'verifyVisible',verifiedFilter:'verifyOnly',sampleFilter:'sampleOnly',reset:'reset',totalLabel:'total',visibleLabel:'count',verifiedLabel:'audit'}))$(id).textContent=t[key];document.title=t.title;
for(const el of document.querySelectorAll('[data-i18n]')){const value=t[el.dataset.i18n];if(typeof value==='string')el.textContent=value;}
$('keywordCount').textContent=new Intl.NumberFormat('fa-IR').format(Object.values(keywords).flatMap(g=>Object.values(g)).flat().length)+' '+t.keywordUnit;
for(const [v,label] of Object.entries({'':t.all,...t.languages})){const opt=make('option',label);opt.value=v;$('lang').append(opt);}
$('lang').value='fa';$('q').value=keywords.fa['خبر و فوتبال'][0];
const getWords=()=>[...new Set($('batchWords').value.split(/\r?\n/).map(v=>v.trim()).filter(Boolean))].slice(0,10);
for(const [lang,groups] of Object.entries(keywords))for(const [name,words] of Object.entries(groups)){const d=make('details');d.append(make('summary',`${t.languages[lang]} · ${name}`));const chips=make('div');chips.className='chips';const group=make('button',t.addGroup);group.type='button';group.addEventListener('click',()=>{$('batchWords').value=[...new Set([...getWords(),...words])].slice(0,10).join('\n');$('lang').value=lang;document.querySelector('.batch').open=true;});chips.append(group);for(const word of words){const b=make('button',word);b.type='button';b.addEventListener('click',()=>{$('q').value=word;$('lang').value=lang;$('q').focus();});chips.append(b);}d.append(chips);$('keywords').append(d);}
for(const label of t.head)$('head').append(make('th',label));
let rows=new Map(),shown=[],current=null,page=1,more=false,busy=false,stop=false,message=t.statusReady;
const fmt=n=>n==null?t.unknown:new Intl.NumberFormat('fa-IR').format(n),date=s=>s?new Intl.DateTimeFormat('fa-IR',{dateStyle:'short',timeStyle:'short'}).format(new Date(s)):t.unknown;
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function link(url,label){const a=make('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function render(){shown=[...rows.values()].filter(r=>(!$('likely').checked||['likely','observed'].includes(r.activity))&&(!$('verified').checked||r.activity==='observed')&&(!$('hideBet').checked||r.betting!=='flagged')&&(!$('sampleOnly').checked||r.betting==='sample-clear')).sort((a,b)=>b.members-a.members);$('body').replaceChildren();for(const r of shown){const tr=make('tr'),first=make('td');first.append(link(r.telegramUrl,r.title),make('small','@'+r.username),link(r.sourceUrl,t.source));tr.append(first,make('td',fmt(r.members)),make('td',fmt(r.weekly)),make('td',date(r.lastPostAt)));const activity=make('td',t.activity[r.activity]);activity.className=r.activity;const bet=make('td',t.betting[r.betting]);bet.className=r.betting;const terms=make('td',(r.matchedKeywords??[]).join('، '));terms.className='terms';const audit=make('td');const b=make('button',t.verify);b.disabled=busy;b.onclick=()=>runAudit([r]);audit.append(b);if(r.checkedAt)audit.append(make('small',`${fmt(r.sampleSize)} ${t.sample} / ${fmt(r.observedDays)} ${t.days}`));tr.append(activity,bet,terms,audit);$('body').append(tr);} document.body.dataset.busy=String(busy);$('emptyState').hidden=shown.length>0;$('emptyTitle').textContent=busy?t.emptyBusy:t.empty;$('emptyHint').hidden=busy;$('totalCount').textContent=fmt(rows.size);$('visibleCount').textContent=fmt(shown.length);$('verifiedCount').textContent=fmt([...rows.values()].filter(r=>r.checkedAt).length);$('status').textContent=message||t.statusReady;$('searchStatus').textContent=message||t.statusReady;$('excel').disabled=$('csv').disabled=$('json').disabled=busy||!shown.length;$('next').disabled=busy||!more;$('search').disabled=$('batchStart').disabled=$('reset').disabled=busy;$('stop').disabled=!busy||stop;$('stopScan').disabled=!busy||stop;$('verifyVisible').disabled=busy||!shown.length;}
for(const id of ['likely','hideBet','verified','sampleOnly'])$(id).addEventListener('change',render);
async function request(path,params){
 let r;
 try{r=await fetch(path+'?'+new URLSearchParams(params),{headers:{'x-access-key':$('access').value},signal:AbortSignal.timeout(30000)});}
 catch(e){throw Object.assign(new Error('Request did not complete'),{code:e.name==='TimeoutError'?'timeout':'network',cause:e});}
 let data;
 try{data=await r.json();}catch{throw Object.assign(new Error('API returned a non-JSON response'),{code:'response',status:r.status});}
 if(!r.ok)throw Object.assign(new Error('API rejected request'),{code:data.error??'upstream',status:r.status});
 if(path==='/api/search'&&(!Array.isArray(data.rows)||!Number.isFinite(data.scanned)||!Number.isFinite(data.total)))throw Object.assign(new Error('Invalid search response'),{code:'response',status:r.status});
 return data;
}
function merge(row,q){const key=row.username.toLowerCase(),old=rows.get(key);const merged={...row,matchedKeywords:[...new Set([...(old?.matchedKeywords??[]),q])]};if(old?.checkedAt)Object.assign(merged,{sampleSize:old.sampleSize,observedDays:old.observedDays,flaggedPosts:old.flaggedPosts,checkedAt:old.checkedAt,activity:old.activity==='observed'?'observed':row.activity,betting:old.betting==='flagged'||row.betting==='flagged'?'flagged':old.betting});rows.set(key,merged);}
async function searchPage(q,lang,n){const data=await request('/api/search',{q,lang,page:String(n)});for(const row of data.rows)merge(row,q);return data;}
let queue=[],cursor=0,scanned=0,rawTotal=0,excluded={members:0,language:0,invalid:0},truncated=false;
const scanSummary=()=>t.catalogScanned+': '+fmt(scanned)+' · '+t.total+': '+fmt(rows.size)+' · '+t.excludedMembers+': '+fmt(excluded.members)+' · '+t.excludedLanguage+': '+fmt(excluded.language);
const sessionKey='telegram-finder-session-v1';
function saveSession(){
 try{sessionStorage.setItem(sessionKey,JSON.stringify({version:1,rows:[...rows.values()],queue,cursor,scanned,rawTotal,excluded,truncated,q:$('q').value,lang:$('lang').value}));}catch{ /* Search remains usable if browser storage is full or disabled. */ }
}
function restoreSession(){
 try{
  const state=JSON.parse(sessionStorage.getItem(sessionKey));
  if(!state||state.version!==1||!Array.isArray(state.rows)||state.rows.length>10000||!Array.isArray(state.queue)||state.queue.length>1000||!Number.isInteger(state.cursor)||state.cursor<0||state.cursor>state.queue.length)return;
  const validLanguages=['','fa','en','ru','ar','tr','de','es','fr','hy'];
  if(!state.queue.every(task=>typeof task.q==='string'&&task.q.trim()&&task.q.length<=100&&validLanguages.includes(task.lang)&&Number.isInteger(task.page)&&task.page>=1&&task.page<=34))return;
  if(![state.scanned,state.rawTotal,...Object.keys(excluded).map(key=>state.excluded?.[key])].every(value=>Number.isFinite(value)&&value>=0))return;
  if(!state.rows.every(row=>/^[A-Za-z0-9_]{4,32}$/.test(row.username)&&Number.isFinite(row.members)&&row.members>15000))return;
  rows=new Map(state.rows.map(row=>[row.username.toLowerCase(),row]));queue=state.queue;cursor=state.cursor;scanned=state.scanned;rawTotal=state.rawTotal;excluded=state.excluded;truncated=state.truncated===true;more=cursor<queue.length;
  if(typeof state.q==='string')$('q').value=state.q.slice(0,100);
  if(validLanguages.includes(state.lang))$('lang').value=state.lang;
  message=t.restored+' · '+scanSummary()+(more?' · '+t.scanPaused:'');
 }catch{ /* Ignore incomplete or obsolete session data. */ }
}
async function scanQueue(){
 if(busy||cursor>=queue.length)return;
 busy=true;stop=false;more=true;render();
 try{
  while(cursor<queue.length&&!stop){
   const task=queue[cursor];
   message=t.scanProgress+' '+fmt(cursor+1)+' / '+fmt(queue.length)+' · '+task.q+' · '+t.scanPage+' '+fmt(task.page)+' · '+t.catalogScanned+': '+fmt(scanned)+' · '+t.total+': '+fmt(rows.size);
   render();
   const data=await searchPage(task.q,task.lang,task.page);
   scanned+=data.scanned;if(task.page===1)rawTotal+=data.total;
   for(const key of Object.keys(excluded))excluded[key]+=data.excluded?.[key]??0;
   truncated||=data.truncated===true;
   const next=followingPage(data,task.page);
   if(next)task.page=next;else cursor++;
   saveSession();
   message=scanSummary()+' · '+t.scanProgress+' '+fmt(Math.min(cursor+1,queue.length))+' / '+fmt(queue.length);
   render();
   if(cursor<queue.length&&!stop)await delay(1200);
  }
  message=(stop?t.stopped:truncated?t.scanTruncated:t.scanComplete)+' · '+scanSummary();
 }catch(e){console.error('Search failed',{name:e.name,code:e.code,status:e.status,message:e.message});message=(t.errors[e.code]??t.errors.network)+(e.status?' (HTTP '+e.status+')':'')+' · '+t.scanPaused+' · '+scanSummary();}
 finally{busy=false;more=cursor<queue.length;render();}
}
function startPlan(words,lang,clear){
 if(busy||!words.length)return;
 if(clear)rows.clear();queue=words.map(q=>({q,lang,page:1}));cursor=0;scanned=0;rawTotal=0;excluded={members:0,language:0,invalid:0};truncated=false;more=true;saveSession();return scanQueue();
}
async function search(reset){
 if(busy)return;
 if(!reset)return scanQueue();
 const q=$('q').value.trim(),lang=$('lang').value;
 return startPlan(buildSearchPlan(q,lang,$('expandSearch').checked,keywords),lang,true);
}
async function batch(){return startPlan(getWords(),$('lang').value,false);}
async function runAudit(list){if(busy)return;if(!list.length){message=t.allAudited;render();return;}busy=true;stop=false;let errors=0;try{for(let i=0;i<list.length&&!stop;i++){const r=list[i];message=`${t.audit} ${fmt(i+1)} / ${fmt(list.length)} · @${r.username}`;render();try{const a=await request('/api/audit',{username:r.username});const current=rows.get(r.username.toLowerCase());if(current)rows.set(r.username.toLowerCase(),{...current,...a,activity:a.activity==='observed'?'observed':current.activity==='observed'?'unknown':current.activity,betting:current.betting==='flagged'||a.betting==='flagged'?'flagged':a.betting});}catch(e){errors++;if(e.code==='rate'||e.code==='unauthorized'){message=t.errors[e.code];return;}}if(i<list.length-1&&!stop)await delay(1500);}message=stop?t.stopped:errors?t.verifyPartial:t.count+': '+fmt(rows.size);}finally{saveSession();busy=false;render();}}
$('searchForm').addEventListener('submit',e=>{e.preventDefault();search(true);});$('next').addEventListener('click',()=>search(false));$('batchStart').onclick=batch;$('stop').onclick=$('stopScan').onclick=()=>{stop=true;render();};$('verifyVisible').onclick=()=>runAudit(shown.filter(row=>!row.checkedAt).slice(0,10));$('reset').onclick=()=>{rows.clear();more=false;current=null;queue=[];cursor=0;scanned=0;rawTotal=0;excluded={members:0,language:0,invalid:0};truncated=false;saveSession();message=t.statusReady;render();};
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=make('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('json').addEventListener('click',()=>download('channels.json',JSON.stringify(shown,null,2),'application/json'));$('csv').addEventListener('click',()=>download('channels.csv',csv(shown),'text/csv;charset=utf-8'));$('excel').addEventListener('click',()=>download('channels.xlsx',xlsx(shown.map(row=>({...row,activity:t.activity[row.activity]??row.activity,betting:t.betting[row.betting]??row.betting})),Object.entries(t.excelColumns).map(([key,label])=>({key,label})),t.excelSheet),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'));restoreSession();render();
