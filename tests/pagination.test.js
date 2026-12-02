import {test} from 'node:test';
import assert from 'node:assert/strict';
import search from '../api/search.js';
import {followingPage} from '../public/search-plan.js';

test('search traverses an empty filtered middle page and reports exclusion counts',async()=>{
 const originalFetch=globalThis.fetch,oldKey=process.env.APP_ACCESS_KEY,oldEnv=process.env.VERCEL_ENV;
 process.env.APP_ACCESS_KEY='pagination-test';
 const offsets=[];
 globalThis.fetch=async url=>{
  const offset=Number(new URL(url).searchParams.get('offset'));offsets.push(offset);
  const item=(username,members,language=['fa'])=>({username,subscribers_count:members,entity_type:'channel',is_private:false,language,posts_per_day:2});
  const items=offset===0?[item('first_channel',20000),item('small_channel',15000),item('english_channel',30000,['en'])]:offset===30?[item('small_middle',7000)]:[item('last_channel',40000)];
  return Response.json({items,total:61,isDemo:false});
 };
 try{
  const found=[];let page=1;const excluded={members:0,language:0,invalid:0};
  while(page){
   const res={statusCode:0,setHeader(){},status(n){this.statusCode=n;return this;},json(body){this.body=body;return this;}};
   await search({method:'GET',query:{q:'pagination regression',lang:'fa',page:String(page)},headers:{'x-access-key':'pagination-test'}},res);
   assert.equal(res.statusCode,200);
   found.push(...res.body.rows);
   for(const key of Object.keys(excluded))excluded[key]+=res.body.excluded[key];
   page=followingPage(res.body,page);
  }
  assert.deepEqual(offsets,[0,30,60]);
  assert.deepEqual(found.map(x=>x.username),['first_channel','last_channel']);
  assert.deepEqual(excluded,{members:2,language:1,invalid:0});
 }finally{
  globalThis.fetch=originalFetch;
  if(oldKey===undefined)delete process.env.APP_ACCESS_KEY;else process.env.APP_ACCESS_KEY=oldKey;
  if(oldEnv===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=oldEnv;
 }
});
