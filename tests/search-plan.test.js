import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {buildSearchPlan,followingPage} from '../public/search-plan.js';const k=JSON.parse(readFileSync(new URL('../public/keywords.json',import.meta.url),'utf8'));
test('sports expansion is broad, unique and optional',()=>{const p=buildSearchPlan('ورزش','fa',true,k);assert.ok(p.length>50);assert.equal(p[0],'ورزش');assert.ok(p.includes('کشتی'));assert.ok(p.includes('فوتبال'));assert.ok(!p.includes('فیلم'));assert.equal(p.length,new Set(p).size);assert.deepEqual(buildSearchPlan('ورزش','fa',false,k),['ورزش']);assert.deepEqual(buildSearchPlan('موضوع دلخواه','fa',true,k),['موضوع دلخواه']);});
test('pagination continues past an empty filtered page, stops on end or bad cursor',()=>{assert.equal(followingPage({rows:[],hasMore:true,nextPage:2},1),2);assert.equal(followingPage({hasMore:false,nextPage:null},3),null);assert.equal(followingPage({hasMore:true,nextPage:2},2),null);assert.equal(followingPage({hasMore:true,nextPage:35},34),null);});
test('Persian discovery also searches English descriptions without changing the output language',()=>{
 const sports=buildSearchPlan('ورزش','fa',true,k);
 assert.equal(sports[0],'ورزش');assert.ok(sports.includes('football'));assert.ok(sports.includes('wrestling'));assert.ok(sports.includes('کشتی'));assert.equal(sports.filter(word=>word==='sports').length,1);
 const films=buildSearchPlan('فیلم','fa',true,k);
 assert.ok(films.includes('movies'));assert.ok(films.includes('cinema'));assert.ok(films.includes('سریال'));
 assert.deepEqual(buildSearchPlan('فیلم','fa',false,k),['فیلم']);
 assert.ok(!buildSearchPlan('sports','en',true,k).includes('کشتی'));
});
