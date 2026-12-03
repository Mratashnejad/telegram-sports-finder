import {test} from 'node:test';
import assert from 'node:assert/strict';
import {xlsx} from '../public/excel.js';
function entries(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),files={};let offset=0;
 while(view.getUint32(offset,true)===0x04034B50){
  const size=view.getUint32(offset+18,true),length=view.getUint16(offset+26,true),extra=view.getUint16(offset+28,true);
  const name=new TextDecoder().decode(bytes.slice(offset+30,offset+30+length)),start=offset+30+length+extra;
  files[name]=new TextDecoder().decode(bytes.slice(start,start+size));offset=start+size;
 }
 return files;
}
test('XLSX preserves Persian, native numbers, empty values, and literal formula-like text',()=>{
 const columns=[{key:'title',label:'نام کانال'},{key:'members',label:'اعضا'},{key:'weekly',label:'پست‌ها'}];
 const files=entries(xlsx([{title:'ورزش & <خبر> \u0000😀',members:31900,weekly:7.5},{title:'=HYPERLINK("https://example.com")',members:null}],columns,'کانال‌ها'));
 const sheet=files['xl/worksheets/sheet1.xml'];
 assert.match(sheet,/ورزش &amp; &lt;خبر&gt; 😀/u);
 assert.match(sheet,/<c r="B2" s="0" t="n"><v>31900<\/v>/);
 assert.match(sheet,/<c r="C2" s="0" t="n"><v>7.5<\/v>/);
 assert.match(sheet,/=HYPERLINK\(&quot;https:\/\/example.com&quot;\)/);
 assert.doesNotMatch(sheet,/<f[ >]/);
 assert.doesNotMatch(sheet,/\u0000/);
 assert.match(sheet,/autoFilter ref="A1:C3"/);
 assert.match(sheet,/rightToLeft="1"/);
 assert.match(sheet,/state="frozen"/);
 assert.match(files['xl/workbook.xml'],/name="کانال‌ها"/u);
});
