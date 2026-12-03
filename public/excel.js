// Minimal OOXML export. Text cells use inline strings, never formulas.
const encoder=new TextEncoder();
const xml=value=>String(value??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'').slice(0,32767).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n>>>0;});
function crc32(bytes){let crc=0xFFFFFFFF;for(const byte of bytes)crc=crcTable[(crc^byte)&255]^(crc>>>8);return (crc^0xFFFFFFFF)>>>0;}
function join(parts){const result=new Uint8Array(parts.reduce((size,p)=>size+p.length,0));let offset=0;for(const p of parts){result.set(p,offset);offset+=p.length;}return result;}
function header(size,fields){const bytes=new Uint8Array(size),view=new DataView(bytes.buffer);for(const [offset,value,width] of fields)width===2?view.setUint16(offset,value,true):view.setUint32(offset,value,true);return bytes;}
function zip(files){
 const locals=[],directory=[];let offset=0;
 for(const [path,text] of Object.entries(files)){
  const name=encoder.encode(path),data=encoder.encode(text),crc=crc32(data);
  const local=header(30,[[0,0x04034B50,4],[4,20,2],[6,0x800,2],[12,33,2],[14,crc,4],[18,data.length,4],[22,data.length,4],[26,name.length,2]]);
  const central=header(46,[[0,0x02014B50,4],[4,20,2],[6,20,2],[8,0x800,2],[14,33,2],[16,crc,4],[20,data.length,4],[24,data.length,4],[28,name.length,2],[42,offset,4]]);
  locals.push(local,name,data);directory.push(central,name);offset+=local.length+name.length+data.length;
 }
 const central=join(directory),count=Object.keys(files).length;
 return join([...locals,central,header(22,[[0,0x06054B50,4],[8,count,2],[10,count,2],[12,central.length,4],[16,offset,4]])]);
}
function columnName(index){let value='';for(index++;index;index=Math.floor((index-1)/26))value=String.fromCharCode(65+(index-1)%26)+value;return value;}
function cell(value,reference,style=0){
 if(typeof value==='number'&&Number.isFinite(value))return '<c r="'+reference+'" s="'+style+'" t="n"><v>'+value+'</v></c>';
 return '<c r="'+reference+'" s="'+style+'" t="inlineStr"><is><t xml:space="preserve">'+xml(Array.isArray(value)?value.join(', '):value)+'</t></is></c>';
}
export function xlsx(rows,columns,sheetName){
 if(!columns.length||columns.length>16384||rows.length>1048575)throw new RangeError('Excel worksheet dimensions exceeded');
 const name=String(sheetName||'Channels').replace(/[\\/?*[\]:]/g,' ').replace(/^'+|'+$/g,'').slice(0,31)||'Channels';
 const last=columnName(columns.length-1)+(rows.length+1);
 const data=['<row r="1">'+columns.map((c,i)=>cell(c.label,columnName(i)+'1',1)).join('')+'</row>',...rows.map((row,r)=>'<row r="'+(r+2)+'">'+columns.map((c,i)=>cell(row[c.key],columnName(i)+(r+2))).join('')+'</row>')].join('');
 const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
 return zip({
  '[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
  '_rels/.rels':'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
  'xl/workbook.xml':'<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="'+ns+'" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="'+xml(name)+'" sheetId="1" r:id="rId1"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels':'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
  'xl/styles.xml':'<?xml version="1.0"?><styleSheet xmlns="'+ns+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0066CC"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
  'xl/worksheets/sheet1.xml':'<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="'+ns+'"><dimension ref="A1:'+last+'"/><sheetViews><sheetView workbookViewId="0" rightToLeft="1"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+columns.map((c,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+(c.key==='title'?40:c.key.endsWith('Url')?48:24)+'" customWidth="1"/>').join('')+'</cols><sheetData>'+data+'</sheetData><autoFilter ref="A1:'+last+'"/></worksheet>'
 });
}
