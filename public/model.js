const normalize = (value) => String(value ?? '').normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/\u200c/g,' ').toLowerCase();
const signals = /شرط\s*بندی|سایت\s*بت|بونوس\s*ثبت\s*نام|ضریب\s*شرط|پیش\s*بینی\s*پولی|کازینو|کد\s*(?:بونوس|معرف)\s*بت|\b(?:sportsbook|casino|betting|bet365|1xbet|betwinner|bwin|22bet|1win|betsson|bc\.game|mostbet|melbet|parimatch|stake\.com|free\s*bet|bet\s*bonus)\b/iu;
export function bettingSignal(channel) { return signals.test(normalize(`${channel.title ?? ''} ${channel.description ?? ''}`)); }
const number = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;
export function channelRow(channel, stats, now = Date.now()) {
  const username = String(channel.username ?? '').replace(/^@/, '');
  if (!/^[A-Za-z0-9_]{4,32}$/.test(username) || channel.type !== 'channel' || !(number(channel.members) > 15000)) return null;
  const last = typeof stats?.lastPostAt === 'string' && Number.isFinite(Date.parse(stats.lastPostAt)) ? stats.lastPostAt : null;
  const lastAge = last ? now - Date.parse(last) : null;
  const weekly = number(stats?.postsPerWeek);
  const updated = typeof stats?.statsUpdatedAt === 'string' && Number.isFinite(Date.parse(stats.statsUpdatedAt)) ? stats.statsUpdatedAt : null;
  const fresh = updated && now - Date.parse(updated) >= 0 && now - Date.parse(updated) <= 48 * 3600_000;
  const active = weekly === null || lastAge === null || lastAge < 0 || !fresh ? 'unknown' : weekly >= 7 && lastAge <= 24 * 3600_000 ? 'likely' : 'low';
  return {username,title:String(channel.title ?? username),members:channel.members,language:channel.language ?? null,weekly,lastPostAt:last,statsUpdatedAt:updated,activity:active,betting:bettingSignal(channel)?'flagged':'unverified',telegramUrl:`https://t.me/${username}`,sourceUrl:`https://telegramchannels.io/channel/${encodeURIComponent(String(channel.slug ?? username))}`};
}
export function csv(rows) {
  const keys=['title','username','members','language','weekly','lastPostAt','statsUpdatedAt','activity','betting','telegramUrl','sourceUrl','matchedKeywords','sampleSize','observedDays','flaggedPosts','checkedAt'];
  const safe = v => { let s=String(v??''); if (/^[\s\uFEFF]*[=+@\-]/u.test(s) || /^[\t\r\n]/.test(s)) s="'"+s; return '"'+s.replaceAll('"','""')+'"'; };
  return '\uFEFF'+[keys.join(','),...rows.map(r=>keys.map(k=>safe(r[k])).join(','))].join('\r\n');
}
