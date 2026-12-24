// חדשות פאדל חיות: Google News (עברית לישראל / אנגלית לעולם) + פידים רשמיים.
// שימוש: /api/news?region=world  או  /api/news?region=il
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
  const region = (req.query && req.query.region) === 'il' ? 'il' : 'world';
  const feeds = region === 'il'
    ? ['https://news.google.com/rss/search?q=%D7%A4%D7%90%D7%93%D7%9C+when:30d&hl=he&gl=IL&ceid=IL:he']
    : ['https://news.google.com/rss/search?q=%22Premier+Padel%22+when:14d&hl=en-US&gl=US&ceid=US:en',
       'https://www.padelfip.com/feed/',
       'https://padel-magazine.co.uk/feed/'];
  const ent = (x) => (x || '')
    .replace(/<!\[CDATA\[/g, '').replace(/\]\]>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
  const junk = ['council','planning','car park','leisure centre','discount','promo code','% off','black friday','cyber monday',
    'review','best padel racket','fip bronze','fip silver','fip rise','p1000','p500','p2000','qualifying',
    'מבצע','קופון','הנחה','דרושים','למכירה','יד2','פאדל טניס עבודה'];
  const out = [];
  await Promise.all(feeds.map(async (u) => {
    try {
      const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PadelOneBot/1.0; +https://padelone.co.il)' } });
      if (!r.ok) return;
      const xml = await r.text();
      const items = xml.split(/<item[>\s]/).slice(1, 25);
      for (const it of items) {
        const g = (tag) => { const m = it.match(new RegExp('<' + tag + '[^>]*>([\\s\\S]*?)</' + tag + '>')); return ent(m ? m[1] : ''); };
        let title = g('title'); const link = g('link'); const src = g('source'); const pub = g('pubDate');
        if (!title || !link) continue;
        if (src && title.endsWith(' - ' + src)) title = title.slice(0, -(src.length + 3));
        const low = title.toLowerCase();
        if (junk.some((w) => low.includes(w))) continue;
        if (region === 'il' && !title.includes('פאדל')) continue;
        if (region === 'world' && !low.includes('padel')) continue;
        const h = Math.max(0, Math.floor((Date.now() - new Date(pub || Date.now()).getTime()) / 3600000));
        if (h > (region === 'il' ? 720 : 336)) continue;
        const time = h < 1 ? 'לפני זמן קצר' : h < 24 ? ('לפני ' + h + ' שעות') : h < 48 ? 'אתמול' : ('לפני ' + Math.floor(h / 24) + ' ימים');
        out.push({ title: src ? (src + ': ' + title) : title, time, category: region === 'il' ? 'ישראל' : 'עולם', hot: h < 48, url: link, h, live: true });
      }
    } catch (e) {}
  }));
  out.sort((a, b) => a.h - b.h);
  const seen = new Set();
  const articles = out.filter((a) => {
    const k = a.title.replace(/^[^:]+:\s*/, '').slice(0, 45).toLowerCase();
    if (seen.has(k)) return false; seen.add(k); return true;
  }).slice(0, 8);
  return res.status(200).json({ region, articles });
}
