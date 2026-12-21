// Builds static SEO pages after `vite build` (club pages only for premium clubs, i.e. without `basic`):
//   /padel/                 all cities by region
//   /padel/<city>/          clubs in a city
//   /club/<club>/           one club
// Data comes from CLUBS in src/App.jsx (same list the site uses), so a new club gets its pages on the next deploy.
// Never fails the build: on any error it logs and exits 0, and the site deploys as usual without these pages.
import fs from "node:fs";
import path from "node:path";

const SITE = "https://www.padelone.co.il";
const ROOT = process.cwd();
const DIST = path.join(ROOT, "dist");

const CITY_SLUG = {
  "תל אביב": "tel-aviv", "ירושלים": "jerusalem", "ראשון לציון": "rishon-lezion", "קיסריה": "caesarea",
  "באר שבע": "beer-sheva", "רמת גן": "ramat-gan", "אשדוד": "ashdod", "נתניה": "netanya", "פתח תקווה": "petah-tikva",
  "כפר סבא": "kfar-saba", "נס ציונה": "ness-ziona", "בני ציון": "bnei-zion", "מודיעין מכבים רעות": "modiin-maccabim-reut",
  "מודיעין": "modiin", "רמת השרון": "ramat-hasharon", "שדרות": "sderot", "אזור": "azor", "הרצליה": "herzliya",
  "רחובות": "rehovot", "נשר": "nesher", "סביון": "savyon", "גינוסר": "ginosar", "קיבוץ סער": "kibbutz-saar",
  "נהריה": "nahariya", "רעננה": "raanana", "קריית אתא": "kiryat-ata", "מבשרת ציון": "mevaseret-zion",
  "רמת אפעל": "ramat-efal", "בית ברל": "beit-berl", "גלילות": "glilot", "חולון": "holon", "חדרה": "hadera",
  "חיפה": "haifa", "מגדל העמק": "migdal-haemek", "כוכב יאיר": "kochav-yair", "צור משה": "tzur-moshe",
  "מעלה אדומים": "maale-adumim", "להבים": "lehavim", "גבעתיים": "givatayim", "בני ברק": "bnei-brak",
  "אשקלון": "ashkelon", "עכו": "akko", "כרמיאל": "karmiel", "עפולה": "afula", "נצרת": "nazareth", "טבריה": "tiberias",
  "הוד השרון": "hod-hasharon", "בת ים": "bat-yam", "יבנה": "yavne", "אילת": "eilat", "זכרון יעקב": "zichron-yaakov",
};
const REGIONS = ["מרכז", "שרון", "ירושלים", "צפון", "דרום"];

// Hebrew → Latin, only for URL slugs
const HE = { "א": "a", "ב": "b", "ג": "g", "ד": "d", "ה": "h", "ו": "v", "ז": "z", "ח": "ch", "ט": "t", "י": "y", "כ": "k", "ך": "k",
  "ל": "l", "מ": "m", "ם": "m", "נ": "n", "ן": "n", "ס": "s", "ע": "a", "פ": "p", "ף": "f", "צ": "tz", "ץ": "tz", "ק": "k", "ר": "r", "ש": "sh", "ת": "t" };
const WORDS = { "פאדל": "padel", "אינדור": "indoor", "ישראל": "israel", "פארק": "park", "לאומי": "leumi", "מרכז": "center", "הטניס": "tennis",
  "טניס": "tennis", "והחינוך": "education", "סנטר": "center", "טופ": "top", "עיר": "ir", "ימים": "yamim", "פולג": "poleg", "המשפחות": "families",
  "מכבי": "maccabi", "יצחק": "yitzhak", "ולד": "vald", "קאנטרי": "country", "העסקים": "business", "בישוב": "village", "אוניברסיטת": "university",
  "פאדלנט": "padelnet", "פאדליר": "padelir", "פאדלס": "padels", "האוס": "house", "ביג": "big", "גרין": "green", "קלאב": "club", "לב": "lev",
  "השרון": "hasharon", "רחל": "rachel", "טרו": "tero", "וילסון": "wilson", "כפר": "kfar", "המכביה": "hamaccabiah", "נס": "nes", "רמת": "ramat" };
const slugName = (name) => {
  let s = String(name);
  s = s.replace(/מרכז ה?טניס/g, " tennis center ").replace(/פארק המשפחות/g, " family park ");
  for (const [he, en] of Object.entries(CITY_SLUG).sort((a, b) => b[0].length - a[0].length)) s = s.split(he).join(" " + en + " ");
  s = s.split(/([\s\-–—|·.,/()]+)/).map((w) => WORDS[w] ?? w).join(" ");
  return slugify(s);
};
const slugify = (s) => String(s).toLowerCase().replace(/[\u0590-\u05ff]/g, (ch) => HE[ch] ?? "")
  .normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").replace(/-{2,}/g, "-") || "club";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

function readClubs() {
  const src = fs.readFileSync(path.join(ROOT, "src/App.jsx"), "utf8");
  const i = src.indexOf("const CLUBS = [");
  if (i < 0) throw new Error("CLUBS not found in App.jsx");
  const j = src.indexOf("\n];", i);
  const body = src.slice(i + "const CLUBS = ".length, j + 2);
  return new Function(`return ${body};`)();
}
function readCoords() {
  try {
    const html = fs.readFileSync(path.join(ROOT, "public/clubs-map/index.html"), "utf8");
    const m = html.match(/const COORD=(\{[^;]*?\});/);
    return m ? JSON.parse(m[1]) : {};
  } catch { return {}; }
}
const km = (a, b) => { const R = 6371, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r;
  const h = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };

function norm(c) {
  const phone = c.phoneDirect || c.phone || "";
  const waOnly = /וו?אטסאפ|whatsapp/i.test(c.phoneDirectLabel || "");
  const tel = phone.replace(/[^+\d]/g, "");
  const intl = tel.startsWith("+") ? tel.slice(1) : tel.startsWith("0") ? "972" + tel.slice(1) : tel;
  return { n: c.name, c: c.city, r: c.region || "", ct: c.courts || null, in: !!c.indoor, loc: c.location || "", ph: phone, tel, intl, waOnly,
    em: c.email || "", ig: c.instagram || "", h: c.hours || "", d: c.description || "", f: c.features || [], v: !!c.verified,
    prem: !c.basic, bk: !c.basic && c.bookingUrl ? c.bookingUrl : "" };
}

const CSS = `@font-face{font-family:H;src:url(/clubs-map/fonts/heebo-hebrew-500-normal.woff2);font-weight:500;font-display:swap}
@font-face{font-family:H;src:url(/clubs-map/fonts/heebo-latin-500-normal.woff2);font-weight:500;font-display:swap}
@font-face{font-family:H;src:url(/clubs-map/fonts/heebo-hebrew-700-normal.woff2);font-weight:700;font-display:swap}
@font-face{font-family:H;src:url(/clubs-map/fonts/heebo-latin-700-normal.woff2);font-weight:700;font-display:swap}
@font-face{font-family:H;src:url(/clubs-map/fonts/heebo-hebrew-900-normal.woff2);font-weight:900;font-display:swap}
@font-face{font-family:H;src:url(/clubs-map/fonts/heebo-latin-900-normal.woff2);font-weight:900;font-display:swap}
:root{--bg:#050b14;--panel:rgba(8,17,30,.9);--line:rgba(54,200,255,.22);--cy:#36c8ff;--gd:#e8b84a;--tx:#e8eef6;--mu:#8ea3ba}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--tx);font-family:H,Heebo,Arial,sans-serif}
body{background:radial-gradient(900px 500px at 80% -10%,rgba(54,200,255,.12),transparent 70%),var(--bg);min-height:100vh}
a{color:inherit}
.top{position:sticky;top:0;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 20px;background:rgba(5,11,20,.85);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.logo{display:flex;align-items:center;gap:10px;text-decoration:none}.logo img{width:34px;height:34px;border-radius:50%}
.logo b{font-weight:900;letter-spacing:3px;font-size:16px}.logo small{display:block;font-size:9px;letter-spacing:3px;color:var(--mu)}
.top nav{display:flex;gap:6px;flex-wrap:wrap}.top nav a{font-size:13px;font-weight:700;text-decoration:none;color:var(--mu);padding:7px 12px;border-radius:999px;border:1px solid transparent}
.top nav a:hover{color:var(--tx);border-color:var(--line)}
main{max-width:980px;margin:0 auto;padding:22px 18px 60px}
.bc{font-size:12px;color:var(--mu);margin-bottom:14px}.bc a{color:var(--mu);text-decoration:none}.bc a:hover{color:var(--cy)}
.tag{display:inline-block;font-size:11px;font-weight:800;letter-spacing:3px;color:var(--cy);margin-bottom:6px}
h1{font-size:clamp(28px,5vw,44px);font-weight:900;margin:0 0 10px;line-height:1.1}
.lead{color:#c3cfdc;font-size:16px;line-height:1.7;margin:0 0 22px;max-width:760px}
.stats{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 26px}.stats div{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:10px 16px}
.stats b{display:block;font-size:22px;font-weight:900;color:var(--cy)}.stats span{font-size:12px;color:var(--mu)}
.card{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:18px 20px;margin-bottom:14px}
.card h2,.card h3{margin:0 0 4px;font-size:20px;font-weight:900}.card h2 a,.card h3 a{text-decoration:none}.card h2 a:hover,.card h3 a:hover{color:var(--cy)}
.meta{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 10px}.meta span{font-size:12px;color:#c3cfdc;background:rgba(54,200,255,.07);border:1px solid var(--line);border-radius:999px;padding:4px 10px}
.meta .ok{color:var(--cy)}
.desc{color:#c3cfdc;font-size:14px;line-height:1.7;margin:6px 0 10px}
.acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.acts a{font-size:13px;font-weight:800;text-decoration:none;padding:9px 14px;border-radius:12px;border:1px solid var(--line);color:var(--tx);background:rgba(255,255,255,.03)}
.acts a.pri{background:var(--cy);border-color:var(--cy);color:#04202f}.acts a:hover{border-color:var(--cy)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
.info p{margin:0 0 10px;font-size:14px;line-height:1.6}.lbl{display:block;font-size:11px;letter-spacing:2px;color:var(--mu);margin-bottom:2px}
.feat{display:flex;gap:6px;flex-wrap:wrap}.feat span{font-size:12px;border:1px solid var(--line);border-radius:999px;padding:4px 10px;color:#c3cfdc}
.sec{font-size:18px;font-weight:900;margin:30px 0 12px}
.chips{display:flex;gap:8px;flex-wrap:wrap}.chips a{text-decoration:none;font-size:14px;font-weight:700;padding:8px 14px;border-radius:999px;border:1px solid var(--line);background:var(--panel)}
.chips a:hover{border-color:var(--cy);color:var(--cy)}.chips small{color:var(--mu);font-weight:500;margin-right:4px}
.own{display:block;margin-top:12px;font-size:12px;color:var(--mu);text-decoration:none}.own b{color:var(--gd)}
.reg{margin-bottom:22px}.reg h2{font-size:16px;color:var(--mu);font-weight:800;margin:0 0 10px;letter-spacing:1px}
footer{border-top:1px solid var(--line);padding:22px 18px;text-align:center;font-size:12px;color:var(--mu)}footer a{color:var(--mu)}
@media(max-width:600px){.top{padding:10px 14px}.top nav a{padding:6px 9px;font-size:12px}.logo small{display:none}main{padding:16px 14px 50px}}`;

function page({ title, desc, canon, body, ld }) {
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${canon}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${canon}">
<meta property="og:type" content="website"><meta property="og:locale" content="he_IL"><meta property="og:image" content="${SITE}/og-image.jpg">
<meta name="theme-color" content="#050b14"><link rel="icon" type="image/png" href="/logo.png">
<link rel="preload" href="/clubs-map/fonts/heebo-hebrew-900-normal.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS}</style>
${ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, "\\u003c")}</script>`).join("\n")}
<script async src="https://www.googletagmanager.com/gtag/js?id=G-N2FDFHPD4S"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','G-N2FDFHPD4S');</script>
</head><body>
<header class="top"><a class="logo" href="/"><img src="/clubs-map/badge_s.webp" alt=""><span><b>PADEL·ONE</b><small>padelone.co.il</small></span></a>
<nav><a href="/">ראשי</a><a href="/clubs-map/">מפת המועדונים</a><a href="/padel/">לפי עיר</a></nav></header>
<main>${body}</main>
<footer>© Padel·One · כל עולם הפאדל בישראל · <a href="/">padelone.co.il</a> · <a href="/padel/">מועדוני פאדל לפי עיר</a></footer>
</body></html>`;
}

const crumbs = (items) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: items.map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, item: url })) });
const bcHTML = (items) => `<nav class="bc">${items.map(([n, u], i) => i < items.length - 1 ? `<a href="${u.replace(SITE, "")}">${esc(n)}</a>` : esc(n)).join(" ‹ ")}</nav>`;

function actions(c, { mapLink = true, pageLink = "" } = {}) {
  const q = encodeURIComponent(c.loc && c.loc.length > 3 ? c.loc : `${c.n} ${c.c}`);
  let a = `<a class="pri" target="_blank" rel="noopener" href="https://waze.com/ul?q=${q}&navigate=yes">🧭 ניווט</a>`;
  if (c.ph) a += c.waOnly ? `<a target="_blank" rel="noopener" href="https://wa.me/${c.intl}">💬 וואטסאפ</a>` : `<a href="tel:${esc(c.tel)}">📞 <bdi dir="ltr">${esc(c.ph)}</bdi></a>`;
  if (c.bk) a += `<a target="_blank" rel="noopener" href="${esc(c.bk)}">📅 הזמנת מגרש</a>`;
  if (c.ig) a += `<a target="_blank" rel="noopener" href="${esc(c.ig.startsWith("http") ? c.ig : "https://instagram.com/" + c.ig.replace(/^@/, ""))}">📸 אינסטגרם</a>`;
  if (pageLink) a += `<a href="${pageLink}">לעמוד המועדון ←</a>`;
  if (mapLink) a += `<a href="/clubs-map/?club=${encodeURIComponent(c.n)}">📍 במפה</a>`;
  return `<div class="acts">${a}</div>`;
}
const metaChips = (c) => {
  const m = [];
  if (c.ct) m.push(`${c.ct} מגרשים`);
  m.push(c.in ? "מקורה" : "פתוח");
  if (c.loc && c.loc !== c.c) m.push(c.loc);
  return `<div class="meta">${m.map((t) => `<span>${esc(t)}</span>`).join("")}${c.v ? '<span class="ok">✓ מאומת</span>' : ""}</div>`;
};
const ownLink = (c) => c.prem ? "" : `<a class="own" target="_blank" rel="noopener" href="https://wa.me/972545157773?text=${encodeURIComponent("היי, אני מהמועדון " + c.n + " ואשמח לשדרג לפרופיל פרמיום ב־Padel·One (כפתור הזמנת מגרש ופרטים מלאים)")}">בעלי המועדון? <b>הוסיפו כפתור הזמנת מגרש ופרופיל מלא ←</b></a>`;
const plural = (n, one, many) => (n === 1 ? one : `${n} ${many}`);

function clubLD(c, url, coords) {
  const o = { "@context": "https://schema.org", "@type": "SportsActivityLocation", name: c.n, url, sport: "Padel",
    address: { "@type": "PostalAddress", streetAddress: c.loc || undefined, addressLocality: c.c, addressCountry: "IL" } };
  if (c.ph && !c.waOnly) o.telephone = c.ph;
  if (c.em) o.email = c.em;
  if (c.d) o.description = c.d;
  if (coords) o.geo = { "@type": "GeoCoordinates", latitude: coords[0], longitude: coords[1] };
  if (c.f.length) o.amenityFeature = c.f.map((x) => ({ "@type": "LocationFeatureSpecification", name: x.replace(/^[^\p{L}\p{N}]+/u, "").trim(), value: true }));
  return o;
}

function build() {
  if (!fs.existsSync(DIST)) throw new Error("dist/ missing — run vite build first");
  const raw = readClubs();
  const COORD = readCoords();
  const clubs = raw.map(norm);

  // unique slugs
  const used = new Set();
  clubs.forEach((c) => {
    c.cs = CITY_SLUG[c.c] || slugify(c.c);
    let s = slugName(c.n); if (!s.includes(c.cs)) s = `${s}-${c.cs}`;
    let k = s, i = 2; while (used.has(k)) k = `${s}-${i++}`; used.add(k); c.slug = k;
    c.url = c.prem ? `${SITE}/club/${k}/` : `${SITE}/padel/${c.cs}/#${k}`;
    c.page = c.prem ? `/club/${k}/` : "";
  });
  const cities = {};
  clubs.forEach((c) => { (cities[c.c] = cities[c.c] || { name: c.c, slug: c.cs, region: c.r, clubs: [], ll: COORD[c.c] || null }).clubs.push(c); });
  Object.values(cities).forEach((ct) => { ct.url = `${SITE}/padel/${ct.slug}/`; ct.courts = ct.clubs.reduce((s, c) => s + (c.ct || 0), 0);
    ct.indoor = ct.clubs.filter((c) => c.in).length; });
  const near = (ct, n = 6) => ct.ll ? Object.values(cities).filter((o) => o !== ct && o.ll).sort((a, b) => km(ct.ll, a.ll) - km(ct.ll, b.ll)).slice(0, n)
    : Object.values(cities).filter((o) => o !== ct && o.region === ct.region).slice(0, n);
  const write = (rel, html) => { const f = path.join(DIST, rel, "index.html"); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
  const home = ["Padel·One", SITE + "/"], idx = ["מועדוני פאדל לפי עיר", SITE + "/padel/"];

  // city pages
  for (const ct of Object.values(cities)) {
    const n = ct.clubs.length;
    const title = `פאדל ב${ct.name} — ${n === 1 ? "מועדון פאדל" : n + " מועדוני פאדל"} | Padel·One`;
    const desc = `${n === 1 ? "מועדון הפאדל" : "כל " + n + " מועדוני הפאדל"} ב${ct.name}: ${ct.clubs.map((c) => c.n).join(", ")}. כתובות, טלפונים, מספר מגרשים, ניווט והזמנת מגרש.`.slice(0, 300);
    const lead = `${n === 1 ? `ב${ct.name} יש מועדון פאדל אחד` : `ב${ct.name} יש ${n} מועדוני פאדל`}${ct.courts ? ` עם ${ct.courts} מגרשים בסך הכול` : ""}${ct.indoor ? `, ${plural(ct.indoor, "אחד מהם מקורה", "מהם מקורים")}` : ""}. כאן תמצאו לכל מועדון את הכתובת, הטלפון, שעות הפתיחה וכפתור ניווט, ואפשר גם לראות את כולם על מפת המועדונים.`;
    const cards = ct.clubs.map((c) => `<article class="card" id="${c.slug}"><h2>${c.page ? `<a href="${c.page}">${esc(c.n)}</a>` : esc(c.n)}</h2>${metaChips(c)}${c.d ? `<p class="desc">${esc(c.d)}</p>` : ""}${c.h ? `<p class="desc"><span class="lbl">שעות פתיחה</span>${esc(c.h)}</p>` : ""}${actions(c, { pageLink: c.page })}${ownLink(c)}</article>`).join("");
    const nb = near(ct);
    const body = `${bcHTML([home, idx, [ct.name, ct.url]])}<span class="tag">PADEL · ${esc(ct.slug.toUpperCase().replace(/-/g, " "))}</span>
<h1>מועדוני פאדל ב${esc(ct.name)}</h1><p class="lead">${esc(lead)}</p>
<div class="stats"><div><b>${n}</b><span>${n === 1 ? "מועדון" : "מועדונים"}</span></div>${ct.courts ? `<div><b>${ct.courts}</b><span>מגרשים</span></div>` : ""}${ct.indoor ? `<div><b>${ct.indoor}</b><span>מקורים</span></div>` : ""}</div>
${cards}
${nb.length ? `<h2 class="sec">פאדל בערים קרובות</h2><div class="chips">${nb.map((o) => `<a href="/padel/${o.slug}/">${esc(o.name)}<small>${o.clubs.length}</small></a>`).join("")}</div>` : ""}
<h2 class="sec">כל המועדונים על המפה</h2><div class="acts"><a class="pri" href="/clubs-map/">📍 למפת המועדונים</a><a href="/padel/">כל הערים</a></div>`;
    const ld = [crumbs([home, idx, [ct.name, ct.url]]), { "@context": "https://schema.org", "@type": "ItemList", name: `מועדוני פאדל ב${ct.name}`,
      itemListElement: ct.clubs.map((c, i) => ({ "@type": "ListItem", position: i + 1, url: c.url, name: c.n })) }];
    write(`padel/${ct.slug}`, page({ title, desc, canon: ct.url, body, ld }));
  }

  // club pages
  for (const c of clubs.filter((x) => x.prem)) {
    const ct = cities[c.c];
    const title = `${c.n} — מועדון פאדל ב${c.c} | Padel·One`;
    const desc = (c.d ? `${c.d} ` : "") + `${c.n}, מועדון פאדל ב${c.c}${c.ct ? ` עם ${c.ct} מגרשים` : ""}${c.in ? " מקורים" : ""}. כתובת, טלפון, שעות פתיחה וניווט.`;
    const info = [c.loc && `<p><span class="lbl">כתובת</span>${esc(c.loc)}</p>`, `<p><span class="lbl">עיר</span><a href="/padel/${ct.slug}/" style="color:var(--cy)">${esc(c.c)}</a>${c.r ? ` · ${esc(c.r)}` : ""}</p>`,
      c.ct && `<p><span class="lbl">מגרשים</span>${c.ct} · ${c.in ? "מקורה" : "פתוח"}</p>`, c.h && `<p><span class="lbl">שעות פתיחה</span>${esc(c.h)}</p>`,
      c.ph && `<p><span class="lbl">טלפון</span><bdi dir="ltr">${esc(c.ph)}</bdi>${c.waOnly ? " (וואטסאפ בלבד)" : ""}</p>`,
      c.em && `<p><span class="lbl">אימייל</span><a style="color:var(--cy)" href="mailto:${esc(c.em)}">${esc(c.em)}</a></p>`].filter(Boolean).join("");
    const others = ct.clubs.filter((o) => o !== c);
    const nb = near(ct, 5);
    const body = `${bcHTML([home, idx, [c.c, ct.url], [c.n, c.url]])}<span class="tag">PADEL CLUB · ${esc(c.c)}</span>
<h1>${esc(c.n)}</h1><p class="lead">מועדון פאדל ב${esc(c.c)}${c.ct ? ` עם ${c.ct} מגרשים` : ""}${c.in ? " מקורים" : ""}.</p>
<div class="card">${metaChips(c)}${c.d ? `<p class="desc">${esc(c.d)}</p>` : ""}${actions(c)}${ownLink(c)}</div>
<div class="card info"><div class="grid">${info}</div>${c.f.length ? `<span class="lbl" style="margin-top:6px">מתקנים</span><div class="feat">${c.f.map((x) => `<span>${esc(x)}</span>`).join("")}</div>` : ""}</div>
${others.length ? `<h2 class="sec">מועדונים נוספים ב${esc(c.c)}</h2>${others.map((o) => `<div class="card"><h3><a href="${o.page || `/padel/${ct.slug}/#${o.slug}`}">${esc(o.n)}</a></h3>${metaChips(o)}</div>`).join("")}` : ""}
${nb.length ? `<h2 class="sec">פאדל בערים קרובות</h2><div class="chips">${nb.map((o) => `<a href="/padel/${o.slug}/">${esc(o.name)}<small>${o.clubs.length}</small></a>`).join("")}</div>` : ""}`;
    const ld = [crumbs([home, idx, [c.c, ct.url], [c.n, c.url]]), clubLD(c, c.url, ct.ll)];
    write(`club/${c.slug}`, page({ title, desc, canon: c.url, body, ld }));
  }

  // index
  const byReg = {};
  Object.values(cities).forEach((ct) => (byReg[ct.region || "אחר"] = byReg[ct.region || "אחר"] || []).push(ct));
  const regs = [...REGIONS.filter((r) => byReg[r]), ...Object.keys(byReg).filter((r) => !REGIONS.includes(r))];
  const total = clubs.length, nc = Object.keys(cities).length;
  const ibody = `${bcHTML([home, idx])}<span class="tag">PADEL · ISRAEL</span><h1>מועדוני פאדל בישראל לפי עיר</h1>
<p class="lead">${total} מועדוני פאדל ב־${nc} ערים ויישובים בכל הארץ. בחרו עיר כדי לראות את המועדונים בה, עם כתובות, טלפונים, מספר מגרשים וניווט.</p>
<div class="stats"><div><b>${total}</b><span>מועדונים</span></div><div><b>${nc}</b><span>ערים ויישובים</span></div><div><b>${clubs.reduce((s, c) => s + (c.ct || 0), 0)}</b><span>מגרשים</span></div></div>
${regs.map((r) => `<section class="reg"><h2>${esc(r)}</h2><div class="chips">${byReg[r].sort((a, b) => b.clubs.length - a.clubs.length || a.name.localeCompare(b.name, "he")).map((ct) => `<a href="/padel/${ct.slug}/">${esc(ct.name)}<small>${ct.clubs.length}</small></a>`).join("")}</div></section>`).join("")}
<div class="acts"><a class="pri" href="/clubs-map/">📍 לכל המועדונים על המפה</a></div>`;
  write("padel", page({ title: `מועדוני פאדל בישראל לפי עיר — ${total} מועדונים | Padel·One`,
    desc: `מועדוני פאדל בכל הארץ לפי עיר: תל אביב, ירושלים, ראשון לציון, באר שבע, חיפה ועוד. ${total} מועדונים עם כתובות, טלפונים ומגרשים.`,
    canon: `${SITE}/padel/`, body: ibody, ld: [crumbs([home, idx])] }));

  // sitemap
  const today = new Date().toISOString().slice(0, 10);
  const urls = [[SITE + "/", "daily", "1.0"], [SITE + "/clubs-map/", "weekly", "0.9"], [SITE + "/padel/", "weekly", "0.9"], [SITE + "/hall-of-fame/", "monthly", "0.7"],
    ...Object.values(cities).map((ct) => [ct.url, "weekly", "0.8"]), ...clubs.filter((c) => c.prem).map((c) => [c.url, "monthly", "0.7"])];
  fs.writeFileSync(path.join(DIST, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, f, p]) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod><changefreq>${f}</changefreq><priority>${p}</priority></url>`).join("\n")}\n</urlset>\n`);

  // give the clubs map each club's page link
  const mapFile = path.join(DIST, "clubs-map/index.html");
  if (fs.existsSync(mapFile)) {
    const pages = Object.fromEntries(clubs.filter((c) => c.prem).map((c) => [c.n, c.page]));
    const h = fs.readFileSync(mapFile, "utf8");
    if (h.includes("const PAGES={};")) fs.writeFileSync(mapFile, h.replace("const PAGES={};", `const PAGES=${JSON.stringify(pages).replace(/</g, "\\u003c")};`));
  }
  console.log(`[seo-pages] ${Object.keys(cities).length} city pages, ${clubs.filter((c) => c.prem).length} club pages, sitemap ${urls.length} urls`);
}

try { build(); } catch (e) { console.warn("[seo-pages] skipped:", e && e.message); }
process.exit(0);
