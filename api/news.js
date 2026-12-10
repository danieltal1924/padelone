export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
  const feeds = ['https://www.padelfip.com/feed/', 'https://padel-magazine.co.uk/feed/'];
  const strip = (x) => (x || '')
    .replace(/<!\[CDATA\[/g, '').replace(/\]\]>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&#8217;/g, "'").replace(/&#8211;/g, '-').replace(/&#8230;/g, '...')
    .replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim();
  const out = [];
  await Promise.all(feeds.map(async (u) => {
    try {
      const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const xml = await r.text();
      const items = xml.split(/<item[>\s]/).slice(1, 8);
      for (const it of items) {
        const tm = it.match(/<title>([\s\S]*?)<\/title>/);
        const lm = it.match(/<link>([\s\S]*?)<\/link>/);
        const pm = it.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
        const title = strip(tm ? tm[1] : '');
        const link = strip(lm ? lm[1] : '');
        if (!title || !link) continue;
        const h = Math.floor((Date.now() - new Date(pm ? pm[1] : Date.now()).getTime()) / 3600000);
        if (h > 720) continue;
        const time = h < 24 ? ('לפני ' + h + ' שעות') : ('לפני ' + Math.floor(h / 24) + ' ימים');
        out.push({ title: title, time: time, category: 'עולם', hot: h < 48, url: link, _h: h });
      }
    } catch (e) {}
  }));
  out.sort((a, b) => a._h - b._h);
  const seen = new Set();
  const articles = out.filter((a) => {
    const k = a.title.slice(0, 50);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 8).map((a) => ({ title: a.title, time: a.time, category: a.category, hot: a.hot, url: a.url }));
  if (articles.length > 0) return res.status(200).json({ articles: articles });
  return res.status(200).json({ articles: [
    { title: 'Premier Padel Finals 2026 — הגמר העונתי בברצלונה (Palau Sant Jordi, 10-13.12)', time: 'עכשיו', category: 'עולם', hot: true, url: 'https://premierpadel.com' },
    { title: 'דירוג FIP: קואלו/טאפיה וגלאן/צ׳ינגוטו מובילים לקראת הפיינלס', time: 'היום', category: 'עולם', hot: true, url: 'https://www.padelfip.com/ranking-male/' },
    { title: 'דירוג נשים: בריאה/טריאי וגונסאלס/חוסמריה בצמרת 2026', time: 'היום', category: 'עולם', hot: false, url: 'https://www.padelfip.com/ranking-female/' }
  ] });
}
