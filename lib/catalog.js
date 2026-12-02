import {channelRow} from '../public/model.js';
export const PAGE_SIZE=30,MAX_PAGE=34;
export function mapCatalogItem(item,lang=''){
 if(!item||item.entity_type!=='channel'||item.is_private!==false)return null;
 const languages=Array.isArray(item.language)?item.language.filter(x=>typeof x==='string').map(x=>x.toLowerCase()):[];
 if(lang&&!languages.includes(lang))return null;
 const row=channelRow({username:item.username,type:'channel',members:item.subscribers_count,title:item.title,description:item.description_ai_summary,language:languages.join(', ')||null},null);
 if(!row)return null;
 const average=item.posts_per_day;
 const hasAverage=typeof average==='number'&&Number.isFinite(average)&&average>=0;
 return {...row,weekly:hasAverage?Math.round(average*70)/10:null,activity:hasAverage?(average>=1?'likely':'low'):'unknown',sourceUrl:'https://t.me/s/'+row.username,source:'tgden',activityEstimated:true};
}
