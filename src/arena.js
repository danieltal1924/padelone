// Padel·One — "Arena": a scroll-driven 3D journey for the homepage.
// initArena(root, opts) builds everything inside `root` and returns a cleanup function.
// Needs window.THREE (r128) and, optionally, EffectComposer/RenderPass/UnrealBloomPass/RoundedBoxGeometry.
export const ARENA_LL={'Riyadh Season P1':[24.71,46.68],'Gijón P2':[43.53,-5.66],'Cancún P2':[21.16,-86.85],'Miami P1':[25.76,-80.19],'NewGiza P2':[30.01,31.21],'Brussels P2':[50.85,4.35],'Asunción P2':[-25.26,-57.58],'Buenos Aires P1':[-34.6,-58.38],'Italy Major — Rome 🏆':[41.9,12.5],'Valencia P1':[39.47,-.38],'Valladolid P2':[41.65,-4.72],'Bordeaux P2':[44.84,-.58],'Málaga P1':[36.72,-4.42],'Pretoria P2':[-25.75,28.19],'London P1':[51.5,-.13],'Madrid P1':[40.42,-3.7],'Paris Major — Roland Garros':[48.86,2.35],'Rotterdam P2':[51.92,4.48],'Germany P2':[51.23,6.77],'Milano P1':[45.46,9.19],'Kuwait City Major':[29.38,47.99],'FIP World Cup 2026 🏆':[25.29,51.53],'Dubai P1':[25.2,55.27],'Mexico Major — Acapulco':[16.85,-99.82],'Barcelona Finals 🏆':[41.39,2.17]};

export const ARENA_CITY={"תל אביב":[32.083,34.781],"רמת גן":[32.07,34.824],"חולון":[32.015,34.773],"רמת השרון":[32.146,34.84],"בני ציון":[32.226,34.876],"אזור":[32.024,34.804],"מודיעין מכבים רעות":[31.898,35.01],"ירושלים":[31.768,35.214],"אשדוד":[31.792,34.641],"שדרות":[31.525,34.596],"הרצליה":[32.166,34.844],"נתניה":[32.328,34.858],"חדרה":[32.434,34.919],"קיסריה":[32.5,34.905],"קריית אתא":[32.806,35.106],"מודיעין":[31.898,35.01],"זכרון יעקב":[32.573,34.953],"חיפה":[32.794,34.99],"קריית ביאליק":[32.836,35.083],"עכו":[32.928,35.075],"נהריה":[33.006,35.094],"כרמיאל":[32.916,35.296],"עפולה":[32.61,35.289],"נצרת":[32.702,35.298],"טבריה":[32.792,35.345],"באר שבע":[31.252,34.791],"אשקלון":[31.669,34.574],"ראשון לציון":[31.964,34.805],"פתח תקווה":[32.084,34.887],"כפר סבא":[32.175,34.907],"רעננה":[32.184,34.871],"רחובות":[31.894,34.809],"נשר":[32.767,35.043],"נס ציונה":[31.93,34.799],"סביון":[32.048,34.882],"גינוסר":[32.844,35.522],"מגדל העמק":[32.67,35.24],"כוכב יאיר":[32.224,34.99],"צור משה":[32.31,34.928],"מעלה אדומים":[31.773,35.298],"להבים":[31.373,34.818],"קיבוץ סער":[33.024,35.103],"מבשרת ציון":[31.8,35.15],"רמת אפעל":[32.043,34.826],"בית ברל":[32.2,34.93],"גלילות":[32.146,34.8]};

export function initArena(root,o){
const T=window.THREE,PI=Math.PI;if(!T)return()=>{};
const FH=o.fontH||'H',FP=o.fontP||'P',A=o.assets||'';
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const stOf=(s,e)=>{if(!s||!e)return 'done';const n=new Date();n.setHours(0,0,0,0);return n>new Date(e+'T23:59:59')?'done':n<new Date(s+'T00:00:00')?'up':'live';};
const trSt=tr=>(!tr.start||!tr.end)?({upcoming:'up'}[tr.status]||tr.status||'done'):stOf(tr.start,tr.end);
const stTxt=s=>s==='live'?'<span class="ar-lv">LIVE</span>':s==='done'?'הסתיים':'בקרוב';

/* ---------- DOM ---------- */
const N=8;
root.classList.add('ar-root');root.style.height=(N*100)+'vh';
const st=document.createElement('style');st.textContent=`
.ar-root{position:relative;direction:rtl;font-family:${FH},Heebo,Arial,sans-serif;color:#f2f4f7}
.ar-stick{position:absolute;top:0;left:0;width:100%;height:100vh;overflow:hidden;z-index:1}
.ar-stick canvas{display:block;width:100%;height:100%}
.ar-secs{position:absolute;inset:0;z-index:2}
.ar-st{height:100vh;height:100svh;display:flex;align-items:flex-end;padding:0 18px 8vh;pointer-events:none}
.ar-st.c{align-items:flex-start;justify-content:center;text-align:center;padding-top:18vh}
.ar-card{pointer-events:auto;width:100%;max-width:430px;background:rgba(8,17,30,.9);border:1px solid rgba(54,200,255,.25);border-radius:20px;padding:20px 20px 18px;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 30px 60px rgba(0,0,0,.5);opacity:0;transform:translateY(30px);transition:opacity .6s,transform .6s;text-align:right}
.ar-st.in .ar-card,.ar-st.in .ar-hero{opacity:1;transform:none}
.ar-tag{font-family:${FP},${FH},sans-serif;font-weight:800;letter-spacing:5px;font-size:11px;color:#36c8ff}
.ar-card h2{margin:6px 0 4px;font-size:28px;font-weight:900;line-height:1.1;color:#fff}
.ar-sub{color:#9aa6b6;font-size:14px;margin:0 0 12px}
.ar-hero{opacity:0;transform:translateY(20px);transition:opacity 1s .2s,transform 1s .2s}
.ar-hero h1{margin:0;font-family:${FP},${FH},sans-serif;font-weight:800;letter-spacing:10px;font-size:clamp(34px,9vw,84px);background:linear-gradient(180deg,#ffffff,#e8eef6 45%,#36c8ff);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 4px 30px rgba(54,200,255,.45))}
.ar-h1s{display:block;font-family:${FH};font-size:clamp(15px,2.3vw,20px);font-weight:800;letter-spacing:0;color:#36c8ff;margin-top:10px;text-transform:none}.ar-hero p{color:#c8d0db;font-size:clamp(16px,2.4vw,21px);margin:10px 0 0}
.ar-scroll{margin-top:30px;color:#9aa6b6;font-size:13px;letter-spacing:2px}
.ar-scroll i{display:block;width:1px;height:40px;margin:10px auto 0;background:linear-gradient(#36c8ff,transparent);animation:arsc 1.8s infinite}
@keyframes arsc{0%{transform:scaleY(0);transform-origin:top}50%{transform:scaleY(1);transform-origin:top}51%{transform-origin:bottom}100%{transform:scaleY(0);transform-origin:bottom}}
.ar-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid rgba(54,200,255,.1);color:#e8eef6}
.ar-row:last-of-type{border:0}.ar-row b{font-weight:900}.ar-row span,.ar-row small{color:#9aa6b6;font-size:13px}
.ar-sets{display:flex;gap:6px;direction:ltr}.ar-sets i{font-style:normal;font-weight:800;font-size:14px;padding:3px 8px;border-radius:8px;background:#0f1d31;border:1px solid #2a3b55}
.ar-sets i.w{border-color:rgba(54,200,255,.8);color:#7fe0ff}
.ar-btn{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin-top:12px;border-radius:14px;font:900 15px ${FH},sans-serif;text-decoration:none;color:#04202f;background:#36c8ff;border:0;cursor:pointer;box-shadow:0 5px 0 #13607d,0 14px 26px rgba(0,0,0,.45)}
.ar-btn.g{background:#0f1d31;color:#e8eef6;box-shadow:0 5px 0 #050b14;border:1px solid rgba(54,200,255,.35)}
.ar-lv{display:inline-flex;align-items:center;gap:6px;color:#ff6b6b;font-weight:900;font-size:12px}.ar-lv::before{content:"";width:7px;height:7px;border-radius:50%;background:#ff4d4d;animation:arpl 1.2s infinite}
@keyframes arpl{50%{opacity:.25}}
.ar-tabs{display:inline-flex;gap:4px;background:#0f1d31;border:1px solid #2a3b55;border-radius:99px;padding:4px;margin-bottom:6px}
.ar-tabs button{border:0;background:none;border-radius:99px;padding:7px 14px;font:700 13px ${FH},sans-serif;color:#9aa6b6;cursor:pointer}
.ar-tabs button[aria-pressed=true]{background:#36c8ff;color:#04202f}
.ar-nav{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:6px}
.ar-nav button{min-height:52px;border-radius:12px;border:1px solid #2a3b55;background:#0f1d31;color:#e6ebf1;font:700 14px ${FH},sans-serif;cursor:pointer;padding:4px}
.ar-nav button.gd{border-color:rgba(54,200,255,.6);color:#7fe0ff;background:rgba(54,200,255,.08)}
.ar-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:14px;text-align:center}
.ar-stats b{display:block;font-family:${FP},${FH},sans-serif;font-weight:800;font-size:19px;color:#36c8ff;direction:ltr}.ar-stats span{font-size:10.5px;color:#9aa6b6;line-height:1.2;display:block}
.ar-dots{position:absolute;left:12px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:10px;z-index:3}
.ar-dots button{width:10px;height:10px;border-radius:50%;border:1px solid rgba(54,200,255,.7);background:transparent;padding:0;cursor:pointer}
.ar-dots button.on{background:#36c8ff;box-shadow:0 0 10px rgba(54,200,255,.8)}
.ar-skip{position:absolute;top:78px;left:14px;z-index:3;font:700 12px ${FH},sans-serif;color:#e8eef6;background:rgba(8,17,30,.85);border:1px solid rgba(54,200,255,.3);border-radius:99px;padding:6px 12px;cursor:pointer}
@media (min-width:900px){.ar-st{align-items:center;justify-content:flex-start;padding:0 7vw}.ar-st.c{justify-content:center}}
`;root.appendChild(st);
const stick=document.createElement('div');stick.className='ar-stick';const cvs=document.createElement('canvas');stick.appendChild(cvs);
const dots=document.createElement('nav');dots.className='ar-dots';dots.setAttribute('aria-label','תחנות');stick.appendChild(dots);
const skip=document.createElement('button');skip.className='ar-skip';skip.type='button';skip.textContent='דלגו לאתר ↓';stick.appendChild(skip);
root.appendChild(stick);
const secs=document.createElement('div');secs.className='ar-secs';root.appendChild(secs);
const F=o.finals,M4=o.months;
const nav=(o.navItems||[]).map(n=>`<button type="button" data-go="${n.id}" class="${n.gold?'gd':''}">${esc(n.label)}</button>`).join('');
const stats=(o.stats||[]).map(s=>`<div><b>${esc(s[0])}</b><span>${esc(s[1])}</span></div>`).join('');
secs.innerHTML=`
<section class="ar-st c"><div class="ar-hero"><h1>PADEL·ONE<span class="ar-h1s">פאדל בישראל · מועדונים, תחרויות ודירוגים</span></h1><p>${esc(o.tagline||'כל עולם הפאדל. מקום אחד.')}</p><div class="ar-scroll">גללו להיכנס<i></i></div></div></section>
<section class="ar-st"><div class="ar-card"><span class="ar-tag">QUICK ACCESS</span><h2>לאן הולכים?</h2><div class="ar-nav">${nav}</div>${stats?`<div class="ar-stats">${stats}</div>`:''}</div></section>
<section class="ar-st"><div class="ar-card"><span class="ar-tag">ILPA 2026</span><h2>סבב התחרויות הלאומי</h2><p class="ar-sub">ספטמבר–דצמבר · ניקוד לדירוג הלאומי</p>
 ${M4.map(m=>`<div class="ar-row"><b>${esc(m.m)}${m.c?' · אליפות ישראל':''}</b><small>${esc(m.p)} · ${esc(m.d)} · ${stTxt(stOf(m.s,m.e))}</small></div>`).join('')}
 <button class="ar-btn" type="button" data-go="tournaments">לכל התחרויות בארץ והרשמה</button></div></section>
<section class="ar-st"><div class="ar-card"><span class="ar-tag">PREMIER PADEL FINALS</span><h2>אלופי העונה</h2><p class="ar-sub">${esc(F.where)}</p>
 ${F.rows.map(r=>`<div class="ar-row"><div><b>${esc(r.w)}</b><br><span>גברו על ${esc(r.l)}</span></div><div class="ar-sets">${r.sets.map(s=>`<i class="${s[1]?'w':''}">${esc(s[0])}</i>`).join('')}</div></div>`).join('')}
 <button class="ar-btn g" type="button" data-go="tournaments">אליפות ישראל, מכביה ועוד</button></div></section>
<section class="ar-st"><div class="ar-card"><span class="ar-tag">CLUBS MAP</span><h2>מפת המועדונים</h2><p class="ar-sub">50+ מועדונים בכל הארץ · ניווט, טלפון ו"מועדונים לידי"</p>
 <button class="ar-btn" type="button" data-go="clubs">📍 פתחו את המפה</button></div></section>
<section class="ar-st"><div class="ar-card"><span class="ar-tag">WORLD TOUR</span><h2>תחרויות בעולם</h2><p class="ar-sub">לחצו על תחרות והגלובוס טס אליה</p><div class="ar-wl"></div>
 <button class="ar-btn g" type="button" data-go="world">כל הלוח, FIP ושידורים</button></div></section>
<section class="ar-st"><div class="ar-card"><span class="ar-tag">RANKINGS</span><h2>הדירוג</h2><div class="ar-tabs"><button type="button" aria-pressed="true" data-k="men">ישראל · גברים</button><button type="button" aria-pressed="false" data-k="women">נשים</button></div><div class="ar-rl"></div>
 <button class="ar-btn g" type="button" data-go="rankings-il">לדירוג המלא ולדירוג העולמי</button></div></section>
<section class="ar-st c" style="align-items:center;padding-top:0"><div class="ar-card" style="text-align:center"><span class="ar-tag">HALL OF FAME</span><h2>היכל התהילה</h2><p class="ar-sub">אלופי ישראל 2024–2026</p><a class="ar-btn" href="${o.hofUrl||'/hall-of-fame/'}">כניסה להיכל</a>
 <button class="ar-btn g" type="button" data-skip="1">המשיכו לאתר ↓</button></div></section>`;
const secEls=[...secs.children];
dots.innerHTML=secEls.map((s,i)=>`<button type="button" aria-label="תחנה ${i+1}" data-i="${i}"></button>`).join('');
const goTo=i=>{const top=root.getBoundingClientRect().top+scrollY+i*innerHeight;scrollTo({top,behavior:'smooth'});};
const afterArena=()=>scrollTo({top:root.getBoundingClientRect().top+scrollY+root.offsetHeight-(o.headerOffset||0),behavior:'smooth'});
dots.onclick=e=>{const b=e.target.closest('[data-i]');if(b)goTo(+b.dataset.i);};
skip.onclick=afterArena;
root.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){o.onNav&&o.onNav(g.dataset.go);return;}if(e.target.closest('[data-skip]'))afterArena();});
const sio=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('in',e.isIntersecting)),{threshold:.45});secEls.forEach(s=>sio.observe(s));

/* ---------- renderer ---------- */
const R=new T.WebGLRenderer({canvas:cvs,antialias:true,powerPreference:'high-performance'});
let DPR=Math.min(devicePixelRatio||1,innerWidth<700?1.35:1.5);R.setPixelRatio(DPR);R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;
const S=new T.Scene();S.background=new T.Color(0x050b14);S.fog=new T.FogExp2(0x050b14,.04);
const cam=new T.PerspectiveCamera(42,1,.3,160);
(function(){const s=new T.Scene();s.background=new T.Color(0x040507);const q=(w,h,x,y,z,ry,rx,c,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.set(rx,ry,0);s.add(m);};
 q(1.2,6,-3.5,1,0,PI/2,0,0xffe2b8,1.8);q(1.2,6,3.5,1,0,-PI/2,0,0xfff1de,1.2);q(5,1.1,0,4,-2.5,0,0,0xffffff,1.2);q(4,4,0,5,0,0,PI/2,0xffffff,.9);q(6,1.5,0,-1.2,3.5,PI,0,0x2a1d0c,.4);
 const pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(s,.04).texture;pm.dispose();
 if(T.RGBELoader)new T.RGBELoader().setDataType(T.UnsignedByteType).load(A+(o.hdr||'arena/hall.hdr'),tx=>{const g=new T.PMREMGenerator(R);const old=S.environment;S.environment=g.fromEquirectangular(tx).texture;tx.dispose();g.dispose();old&&old.dispose();},undefined,()=>{});})();
const HI=innerWidth>=900&&!/Mobi|Android/i.test(navigator.userAgent);
if(HI){R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;}
S.add(new T.HemisphereLight(0x8090a8,0x050505,.25));
const ctex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.direction='rtl';f(g,w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t;};
const M={gold:new T.MeshStandardMaterial({color:0xe6a43c,metalness:1,roughness:.24}),silver:new T.MeshStandardMaterial({color:0xd3d9e0,metalness:1,roughness:.22}),bronze:new T.MeshStandardMaterial({color:0xb86a3a,metalness:1,roughness:.3}),
 cy:new T.MeshStandardMaterial({color:0x36c8ff,metalness:.6,roughness:.3,emissive:0x0b5d7a,emissiveIntensity:.6}),
 obs:new T.MeshPhysicalMaterial({color:0x08090b,metalness:.1,roughness:.3,clearcoat:.6,clearcoatRoughness:.12,envMapIntensity:.45}),dark:new T.MeshStandardMaterial({color:0x0a0b0e,metalness:.3,roughness:.4,envMapIntensity:.35}),edge:new T.MeshStandardMaterial({color:0x15171c,metalness:.7,roughness:.35})};
{const BR=ctex(256,256,(q,w,h)=>{q.fillStyle='#d8d8d8';q.fillRect(0,0,w,h);for(let y=0;y<h;y++){const v=200+Math.random()*55;q.fillStyle=`rgb(${v},${v},${v})`;q.fillRect(0,y,w,1+Math.random()*1.5);}for(let i=0;i<500;i++){const v=150+Math.random()*100;q.fillStyle=`rgba(${v},${v},${v},.35)`;q.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*30,1);}});
 BR.encoding=T.LinearEncoding;BR.wrapS=BR.wrapT=T.RepeatWrapping;BR.repeat.set(2,4);[M.gold,M.silver,M.bronze].forEach(m=>{m.roughnessMap=BR;m.roughness=Math.min(.34,m.roughness*1.25);m.envMapIntensity=1.25;m.needsUpdate=true;});}
const RB=(w,h,d,m)=>new T.Mesh(T.RoundedBoxGeometry?new T.RoundedBoxGeometry(w,h,d,4,.03):new T.BoxGeometry(w,h,d),m);
const spot=(x,y,z,tx,ty,tz,i,a)=>{const L=new T.SpotLight(0xfff0da,i,40,a||.45,.6,1.5);L.position.set(x,y,z);L.target.position.set(tx,ty,tz);S.add(L,L.target);return L;};
function cone(x,z,h,r,a){const g=new T.CylinderGeometry(.05,r,h,40,1,true);g.translate(0,-h/2,0);const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{a:{value:a||.05}},
 vertexShader:'varying float vY;varying vec3 vN,vV;void main(){vY=uv.y;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
 fragmentShader:'uniform float a;varying float vY;varying vec3 vN,vV;void main(){float f=pow(abs(dot(vN,vV)),1.5);gl_FragColor=vec4(vec3(1.,.96,.88)*f*vY*vY*a*.55,1.);}'}));m.position.set(x,h,z);S.add(m);}
function glow(r,col,x,y,z){const t=ctex(128,128,g=>{const q=g.createRadialGradient(64,64,2,64,64,64);q.addColorStop(0,col);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,128,128);});
 const m=new T.Mesh(new T.PlaneGeometry(r,r),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));m.rotation.x=-PI/2;m.position.set(x,y,z);S.add(m);}
function goldT(g,s,x,y,px,f){g.font=f;const q=g.createLinearGradient(0,y-px,0,y+px*.15);q.addColorStop(0,'#fff3d0');q.addColorStop(.45,'#e2b456');q.addColorStop(.8,'#a8761f');q.addColorStop(1,'#d9a441');g.fillStyle='rgba(0,0,0,.8)';g.fillText(s,x+2,y+3);g.fillStyle=q;g.fillText(s,x,y);}

/* floor: dark polished concrete, lighting baked in Blender for the whole path */
const conc=ctex(1024,1024,(g,w,h)=>{g.fillStyle='#2b3038';g.fillRect(0,0,w,h);for(let i=0;i<70000;i++){const v=Math.random();g.fillStyle=v<.5?`rgba(0,0,0,${Math.random()*.14})`:`rgba(255,255,255,${Math.random()*.05})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2);}
 for(let i=0;i<40;i++){g.strokeStyle=`rgba(0,0,0,${.04+Math.random()*.05})`;g.lineWidth=1;g.beginPath();let x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);for(let k=0;k<8;k++){x+=(Math.random()-.5)*60;y+=(Math.random()-.5)*60;g.lineTo(x,y);}g.stroke();}
 g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=3;g.strokeRect(0,0,w,h);});
conc.wrapS=conc.wrapT=T.RepeatWrapping;conc.repeat.set(6,23);
const PLM=new T.TextureLoader().load(A+(o.pathLM||'arena/path_lm.jpg'));
const pg=new T.PlaneGeometry(36,139);pg.setAttribute('uv2',pg.attributes.uv.clone());
const fuv=pg.attributes.uv;const fl=new T.Mesh(pg,new T.MeshBasicMaterial({map:conc,lightMap:PLM,lightMapIntensity:1.6}));
// conc uses repeat on uv (fine); lightmap uses uv2 (0..1)
fl.rotation.x=-PI/2;fl.position.set(0,-.01,-42.5);S.add(fl);
let refl=null;const wantRefl=T.Reflector&&innerWidth>=900&&!/Mobi|Android/i.test(navigator.userAgent);
if(wantRefl){refl=new T.Reflector(new T.PlaneGeometry(36,139),{clipBias:.003,textureWidth:Math.round(innerWidth*.5),textureHeight:Math.round(innerHeight*.5),color:0x5f6977});
 refl.rotation.x=-PI/2;refl.position.set(0,-.03,-42.5);S.add(refl);fl.material.transparent=true;fl.material.opacity=.8;fl.material.depthWrite=false;fl.renderOrder=-1;}
const SHT=ctex(128,128,(q,w,h)=>{const g=q.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(.45,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=g;q.fillRect(0,0,w,h);});
const shadow=(x,z,sx,sz,op=1)=>{const m=new T.Mesh(new T.PlaneGeometry(sx,sz),new T.MeshBasicMaterial({map:SHT,transparent:true,depthWrite:false,opacity:op}));m.rotation.x=-PI/2;m.position.set(x,.006,z);m.renderOrder=2;S.add(m);return m;};
const far=new T.Mesh(new T.PlaneGeometry(400,400),new T.MeshBasicMaterial({color:0x07090d}));far.rotation.x=-PI/2;far.position.y=-.06;S.add(far);
const floor={material:{uniforms:{t:{value:0}}}};
/* 0-1 court: real padel dimensions, lighting baked in Blender (lightmaps) */
const turf=ctex(1024,2048,(g,w,h)=>{g.fillStyle='#1a4688';g.fillRect(0,0,w,h);
 for(let i=0;i<60000;i++){const l=Math.random();g.fillStyle=l<.5?`rgba(8,30,70,${.18+Math.random()*.2})`:`rgba(70,120,190,${.08+Math.random()*.12})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*3);}
 for(let i=0;i<5000;i++){g.fillStyle=`rgba(210,190,150,${.05+Math.random()*.08})`;g.fillRect(Math.random()*w,Math.random()*h,1.5,1.5);}
 const sy=h/20;g.strokeStyle='rgba(245,248,252,.95)';g.lineWidth=10;g.beginPath();g.moveTo(0,h/2-6.95*sy);g.lineTo(w,h/2-6.95*sy);g.moveTo(0,h/2+6.95*sy);g.lineTo(w,h/2+6.95*sy);g.moveTo(w/2,h/2-6.95*sy);g.lineTo(w/2,h/2+6.95*sy);g.stroke();
 const logo=(cy)=>{g.save();g.translate(w/2,cy);g.textAlign='center';g.textBaseline='middle';g.direction='ltr';g.font=`900 128px ${FH}`;if(g.letterSpacing!==undefined)g.letterSpacing='16px';
  g.fillStyle='rgba(240,244,250,.88)';g.fillText('PADEL·ONE',0,0);g.font=`700 34px ${FH}`;if(g.letterSpacing!==undefined)g.letterSpacing='10px';g.fillStyle='rgba(120,210,255,.9)';g.fillText('padelone.co.il',0,96);g.restore();};
 logo(h*.075);logo(h*.925);});
const LM=new T.TextureLoader().load(A+(o.courtLM||'arena/court_lm.jpg'));
const tg=new T.PlaneGeometry(10,20);tg.setAttribute('uv2',tg.attributes.uv);
const tm=new T.Mesh(tg,new T.MeshBasicMaterial({map:turf,lightMap:LM,lightMapIntensity:1.35}));tm.rotation.x=-PI/2;tm.position.y=.04;tm.renderOrder=2;S.add(tm);
const steel=new T.MeshStandardMaterial({color:0x111318,metalness:.75,roughness:.38});
const glassM=new T.MeshPhysicalMaterial({color:0xdfeeff,roughness:.04,metalness:0,transparent:true,opacity:.1,envMapIntensity:2.2,side:T.DoubleSide,depthWrite:false});
const wireT=ctex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=5;for(let i=-w;i<w*2;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.stroke();g.beginPath();g.moveTo(i,h);g.lineTo(i+h,0);g.stroke();}});wireT.wrapS=wireT.wrapT=T.RepeatWrapping;wireT.encoding=T.LinearEncoding;
const meshMat=(rx,ry)=>{const t=wireT.clone();t.needsUpdate=true;t.repeat.set(rx,ry);return new T.MeshStandardMaterial({color:0x1a1d22,metalness:.6,roughness:.45,alphaMap:t,transparent:true,alphaTest:.45,side:T.DoubleSide});};
const BX=(w,h,d,x,y,z,m)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);S.add(b);return b;};
const PN=(w,h,x,y,z,ry,m)=>{const p=new T.Mesh(new T.PlaneGeometry(w,h),m);p.position.set(x,y,z);p.rotation.y=ry;S.add(p);return p;};
[-10,10].forEach(z=>{PN(10,3,0,1.5,z,0,glassM);PN(10,1,0,3.5,z,0,meshMat(20,2));[-5,-3,-1,1,3,5].forEach(x=>BX(.08,4,.08,x,2,z,steel));BX(10,.06,.06,0,4,z,steel);BX(10,.05,.05,0,3,z,steel);});
[-5,5].forEach(x=>{[-1,1].forEach(s=>{PN(2,3,x,1.5,s*9,PI/2,glassM);PN(2,2,x,1,s*7,PI/2,glassM);PN(6,3,x,1.5,s*3,PI/2,meshMat(12,6));});
 for(let z=-10;z<=10;z+=2)BX(.08,Math.abs(z)===10?4:3,.08,x,Math.abs(z)===10?2:1.5,z,steel);BX(.06,.06,8,x,3,-6,steel);BX(.06,.06,8,x,3,6,steel);BX(.06,.06,4,x,3,0,steel);});
const netT=ctex(512,64,(g,w,h)=>{g.strokeStyle='rgba(230,235,240,.6)';for(let x=0;x<w;x+=7){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}for(let y=0;y<h;y+=7){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}g.fillStyle='#f4f6f8';g.fillRect(0,0,w,7);});
const net=new T.Mesh(new T.PlaneGeometry(10,.88),new T.MeshBasicMaterial({map:netT,transparent:true,side:T.DoubleSide,depthWrite:false}));net.position.y=.44;S.add(net);
[-5.05,5.05].forEach(x=>BX(.06,.95,.06,x,.475,0,steel));
const lampF=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});lampF.color.setScalar(3.2);
[-6.2,6.2].forEach(x=>[-9,-3,3,9].forEach(z=>{BX(.12,6,.12,x,3,z,steel);const hd=BX(.7,.15,.35,x*.97,6.15,z,steel);hd.rotation.z=x>0?.5:-.5;
 const f=new T.Mesh(new T.PlaneGeometry(.6,.28),lampF);f.position.set(x*.955,6.07,z);f.rotation.x=PI/2;f.rotation.y=x>0?-.5:.5;S.add(f);}));
const sun=new T.DirectionalLight(0xfff4e8,.9);sun.position.set(2,10,4);S.add(sun);
const ballT=ctex(256,128,(g,w,h)=>{g.fillStyle='#d8f23a';g.fillRect(0,0,w,h);g.strokeStyle='#f8fff0';g.lineWidth=6;g.beginPath();for(let x=0;x<=w;x+=4){const y=h/2+Math.sin(x/w*PI*4)*h*.28;x?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();});
const ball=new T.Mesh(new T.SphereGeometry(.11,32,20),new T.MeshStandardMaterial({map:ballT,roughness:.85}));S.add(ball);
const bsh=new T.Mesh(new T.PlaneGeometry(.5,.5),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:ctex(64,64,(g)=>{const q=g.createRadialGradient(32,32,2,32,32,32);q.addColorStop(0,'rgba(0,0,0,.55)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,64,64);})}));bsh.rotation.x=-PI/2;bsh.position.y=.05;bsh.renderOrder=3;S.add(bsh);
const trail=[];for(let i=0;i<10;i++){const m=new T.Mesh(new T.SphereGeometry(.08*(1-i/12),10,8),new T.MeshBasicMaterial({color:0xe9ff6a,transparent:true,opacity:.22*(1-i/10),depthWrite:false,blending:T.AdditiveBlending}));S.add(m);trail.push(m);}

/* 2 ILPA plaques */
const PL=M4.map((mo,i)=>{const s=stOf(mo.s,mo.e);const tx=ctex(512,680,(g,w,h)=>{const q=g.createLinearGradient(0,0,w*.3,h);q.addColorStop(0,'#12233b');q.addColorStop(.5,'#0b1626');q.addColorStop(1,'#060d18');g.fillStyle=q;g.fillRect(0,0,w,h);
  g.strokeStyle=mo.c?'rgba(232,184,74,.8)':'rgba(54,200,255,.6)';g.lineWidth=3;g.strokeRect(20,20,w-40,h-40);g.strokeStyle='rgba(54,200,255,.2)';g.lineWidth=1.5;g.strokeRect(32,32,w-64,h-64);g.textAlign='center';
  g.fillStyle='#8b96a6';g.font=`800 26px ${FP}`;g.direction='ltr';g.fillText('ILPA · 2026',w/2,96);g.direction='rtl';g.fillStyle='#f2f4f7';g.font=`900 86px ${FH}`;g.fillText(mo.m,w/2,200);
  g.fillStyle='#b8c3d1';g.font=`500 44px ${FH}`;g.direction='ltr';g.fillText(mo.d,w/2,262);goldT(g,mo.p,w/2,420,112,`800 112px ${FP}`);g.direction='rtl';
  if(mo.c){g.font=`900 30px ${FH}`;g.fillStyle='#e2b456';g.fillText('— אליפות ישראל —',w/2,500);}
  g.font=`700 32px ${FH}`;g.fillStyle=s==='live'?'#ff7a7a':s==='done'?'#9fb2a6':'#9fc7da';g.fillText(s==='live'?'● מתקיים עכשיו':s==='done'?'הסתיים':'בקרוב',w/2,600);});
 const g=new T.Group();const a=(i-1.5)*.32;g.position.set(Math.sin(a)*9,0,-24+(1-Math.cos(a))*9);g.rotation.y=-a;
 const b=RB(1.6,2.12,.14,M.obs);b.position.y=1.3;g.add(b);const fr=new T.Mesh(new T.BoxGeometry(1.66,2.18,.1),mo.c?M.gold:M.cy);fr.position.y=1.3;g.add(fr);
 const f=new T.Mesh(new T.PlaneGeometry(1.52,2.04),new T.MeshBasicMaterial({map:tx,color:0xe0e0e0,toneMapped:false}));f.position.set(0,1.3,.075);g.add(f);
 const base=new T.Mesh(new T.BoxGeometry(1.3,.12,.5),M.obs);base.position.y=.06;g.add(base);S.add(g);return {g,s};});
spot(0,10,-16,0,1,-24,1.3,.55);cone(0,-24.5,6,2.6,.035);

/* 3 trophy */
const LOGO=new T.TextureLoader().load(A+(o.logo||'badge_s.webp'));LOGO.encoding=T.sRGBEncoding;
const cup=new T.Group();{const prof=[[0,0],[.23,0],[.23,.03],[.205,.045],[.2,.062],[.15,.08],[.105,.1],[.07,.14],[.05,.18],[.047,.26],[.078,.29],[.08,.305],[.078,.32],[.047,.35],[.046,.42],[.07,.46],[.15,.52],[.245,.6],[.3,.7],[.322,.8],[.333,.9],[.342,.945],[.356,.958],[.352,.972],[.336,.975],[.326,.96],[.316,.85],[.29,.72],[.22,.62],[0,.585]].map(([r,y])=>new T.Vector2(r,y));
 cup.add(new T.Mesh(new T.LatheGeometry(prof,96),M.gold));[-1,1].forEach(s=>{const h=new T.Mesh(new T.TorusGeometry(.125,.019,14,40),M.gold);h.position.set(s*.335,.76,0);cup.add(h);});
 const lg=new T.Mesh(new T.CircleGeometry(.12,40),new T.MeshStandardMaterial({map:LOGO,transparent:true,roughness:.3,emissive:0xffffff,emissiveMap:LOGO,emissiveIntensity:.25}));lg.position.set(0,.8,.352);cup.add(lg);}
cup.scale.setScalar(2.4);cup.position.set(0,.85,-40);S.add(cup);
const ped=new T.Mesh(new T.CylinderGeometry(.85,.95,.85,64),M.obs);ped.position.set(0,.425,-40);S.add(ped);shadow(0,-40,3.4,3.4);
[.02,.84].forEach(y=>{const r=new T.Mesh(new T.TorusGeometry(y<.1?.95:.85,.014,8,96),M.gold);r.rotation.x=PI/2;r.position.set(0,y,-40);S.add(r);});
const spT=spot(2,8,-35,0,1.5,-40,1.1,.3);cone(0,-40,7,1.4,.05);
const dN=220,dG=new T.BufferGeometry(),dA=new Float32Array(dN*3);for(let i=0;i<dN;i++){const a=Math.random()*6.28,r=.6+Math.random()*2.4;dA[i*3]=Math.cos(a)*r;dA[i*3+1]=Math.random()*4;dA[i*3+2]=-40+Math.sin(a)*r;}
dG.setAttribute('position',new T.BufferAttribute(dA,3));S.add(new T.Points(dG,new T.PointsMaterial({color:0xffd58a,size:.035,transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false})));

/* 4 clubs relief table */
const MZ=-56,G=o.geo||{LON0:34.15,LON1:35.95,LAT0:29.45,LAT1:33.45,Wkm:170.85,Hkm:442.28};const MW=2.7,MH=MW*G.Hkm/G.Wkm;
const mapG=new T.Group();mapG.position.set(0,1.05,MZ);S.add(mapG);
const table=RB(MW+.3,.12,MH+.3,M.obs);table.position.y=-.08;mapG.add(table);
const leg=new T.Mesh(new T.CylinderGeometry(.35,.6,1.05,32),M.obs);leg.position.y=-.62;mapG.add(leg);
const wx=lon=>((lon-G.LON0)/(G.LON1-G.LON0)-.5)*MW,wz=lat=>((G.LAT1-lat)/(G.LAT1-G.LAT0)-.5)*MH;
let HF=null,HW=0,HHt=0;const hAt=(la,lo)=>{if(!HF)return 0;const u=Math.max(0,Math.min(HW-1,Math.round((lo-G.LON0)/(G.LON1-G.LON0)*(HW-1)))),v=Math.max(0,Math.min(HHt-1,Math.round((G.LAT1-la)/(G.LAT1-G.LAT0)*(HHt-1))));return HF[v*HW+u];};
const EX=.0002;const pins=[];
const cityMap={};o.clubs.forEach(c=>{if(!c.ll)return;const k=c.city;(cityMap[k]=cityMap[k]||{ll:c.ll,n:0}).n++;});
const loadImg=s=>new Promise((r,j)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>r(i);i.onerror=j;i.src=s;});
Promise.all([loadImg(A+(o.heightPng||'height.png')),new Promise((r,j)=>new T.TextureLoader().load(A+(o.mapColor||'map_color.webp'),r,undefined,j))]).then(([hi,tex])=>{
 const c=document.createElement('canvas');c.width=hi.width;c.height=hi.height;const g=c.getContext('2d');g.drawImage(hi,0,0);const d=g.getImageData(0,0,hi.width,hi.height).data;HW=hi.width;HHt=hi.height;HF=new Float32Array(HW*HHt);
 for(let i=0;i<HW*HHt;i++)HF[i]=Math.max(d[i*4]/255*3300-500,-60);
 tex.encoding=T.sRGBEncoding;const geo=new T.PlaneGeometry(MW,MH,Math.max(8,HW/3|0),Math.max(8,HHt/3|0));geo.rotateX(-PI/2);const p=geo.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);const lo=G.LON0+(x/MW+.5)*(G.LON1-G.LON0),la=G.LAT1-(z/MH+.5)*(G.LAT1-G.LAT0);p.setY(i,hAt(la,lo)*EX);}
 geo.computeVertexNormals();mapG.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,toneMapped:false})));
 Object.values(cityMap).forEach(ct=>{const [la,lo]=ct.ll;const y=hAt(la,lo)*EX;const h=.35+Math.min(ct.n,6)*.1;
  const b=new T.Mesh(new T.CylinderGeometry(.012,.012,h,6),new T.MeshBasicMaterial({color:0x36c8ff,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));b.position.set(wx(lo),y+h/2,wz(la));mapG.add(b);
  const hd=new T.Mesh(new T.SphereGeometry(.035,12,8),new T.MeshBasicMaterial({color:0x9fe8ff,toneMapped:false}));hd.position.set(wx(lo),y+h,wz(la));mapG.add(hd);pins.push(hd);});
}).catch(()=>{});
spot(1.5,9,MZ+5,0,1,MZ,.9,.42);cone(0,MZ,7,2.2,.035);

/* 5 globe */
const GT=new T.TextureLoader().load(A+(o.globe||'globe.webp'));GT.encoding=T.sRGBEncoding;GT.anisotropy=8;
const GY=6.5,GZ=-72,GR=3.2;const gP=new T.Group(),gY=new T.Group();gP.position.set(0,GY,GZ);gP.add(gY);S.add(gP);
gY.add(new T.Mesh(new T.SphereGeometry(GR,96,64),new T.MeshBasicMaterial({map:GT,fog:false})));
gP.add(new T.Mesh(new T.SphereGeometry(GR*1.14,64,48),new T.ShaderMaterial({side:T.BackSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,
 vertexShader:'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 vN;void main(){float i=pow(.72-dot(vN,vec3(0,0,1.)),3.);gl_FragColor=vec4(vec3(.21,.78,1.)*i*.6,1.);}'})));
{const pole=new T.Mesh(new T.CylinderGeometry(.12,.12,3.3,24),M.dark);pole.position.set(0,1.65,GZ);S.add(pole);const bs=new T.Mesh(new T.CylinderGeometry(1.2,1.3,.15,64),M.dark);bs.position.set(0,.075,GZ);S.add(bs);shadow(0,GZ,4,4);const cl=new T.Mesh(new T.TorusGeometry(.2,.04,12,32),M.silver);cl.rotation.x=PI/2;cl.position.set(0,3.28,GZ);S.add(cl);}
const rg=new T.Mesh(new T.TorusGeometry(GR*1.35,.016,8,160),new T.MeshBasicMaterial({color:0x36c8ff,fog:false}));rg.rotation.x=PI/2.25;gP.add(rg);
const LL=(la,lo,r)=>{const ph=(90-la)*PI/180,th=(lo+180)*PI/180;return new T.Vector3(-r*Math.sin(ph)*Math.cos(th),r*Math.cos(ph),r*Math.sin(ph)*Math.sin(th));};
const lvl=tr=>/Major|World Cup/.test(tr.prize)?'Major':tr.prize==='Finals'?'Finals':tr.prize;
const W=o.world.filter(t=>t.ll);
const marks=W.map(tr=>{const lv=lvl(tr),s=trSt(tr);const c=s==='live'?0xff5c5c:(lv==='Major'||lv==='Finals')?0xe8b84a:0x7fe3ff;const g=new T.Group();const b=LL(tr.ll[0],tr.ll[1],GR);g.position.copy(b);g.lookAt(b.clone().multiplyScalar(2));
 const h=lv==='Finals'?.75:lv==='Major'?.55:.32;const bm=new T.Mesh(new T.CylinderGeometry(.018,.018,h,8),new T.MeshBasicMaterial({color:c,fog:false}));bm.rotation.x=PI/2;bm.position.z=h/2;g.add(bm);
 const hd=new T.Mesh(new T.SphereGeometry(.06,16,12),new T.MeshBasicMaterial({color:c,fog:false}));hd.position.z=h;g.add(hd);gY.add(g);return {hd};});
let gyaw=-.6,gpit=.35,gty=null,gtp=null,gsel=-1;
const wl=secs.querySelector('.ar-wl');
function focus(i){gsel=i;const v=LL(W[i].ll[0],W[i].ll[1],1);let a=-Math.atan2(v.x,v.z);while(a-gyaw>PI)a-=PI*2;while(a-gyaw<-PI)a+=PI*2;gty=a;gtp=W[i].ll[0]*PI/180*.85;
 wl.querySelectorAll('.ar-row').forEach(r=>r.style.color=+r.dataset.i===i?'#7fe0ff':'');}
const pick=W.map((t,i)=>[t,i]);const live=pick.filter(([t])=>trSt(t)!=='done');const shown=(live.length?live.slice(0,innerWidth<700?3:5):[]).concat(pick.filter(([t])=>trSt(t)==='done').slice(-(innerWidth<700?3:5)).reverse()).slice(0,innerWidth<700?3:5);
wl.innerHTML=shown.map(([t,i])=>`<div class="ar-row" data-i="${i}" style="cursor:pointer"><div><b>${esc(t.name.replace(/ 🏆/,''))}</b><br><span>${esc(t.location)} · ${esc(t.dates)}</span></div><span>${stTxt(trSt(t))}</span></div>`).join('');
wl.querySelectorAll('.ar-row').forEach(r=>r.onclick=()=>focus(+r.dataset.i));if(shown.length)focus(shown[0][1]);

/* 6 podium */
const PZ=-88,H3=[2.2,1.6,1.15],X3=[0,1.75,-1.75],MM=[M.gold,M.silver,M.bronze];
const STONE=ctex(512,512,(q,w,h)=>{q.fillStyle='#0b0e13';q.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const v=Math.random();q.fillStyle=`rgba(${v>.5?120:30},${v>.5?135:40},${v>.5?150:55},${Math.random()*.08})`;q.fillRect(Math.random()*w,Math.random()*h,2,2);}
 q.lineCap='round';for(let k=0;k<9;k++){q.strokeStyle=`rgba(170,185,205,${.05+Math.random()*.12})`;q.lineWidth=.6+Math.random()*1.6;q.beginPath();let x=Math.random()*w,y=0;q.moveTo(x,y);while(y<h){x+=(Math.random()-.5)*40;y+=10+Math.random()*24;q.lineTo(x,y);}q.stroke();}});
const stoneM=new T.MeshPhysicalMaterial({map:STONE,color:0xffffff,roughness:.3,metalness:.05,clearcoat:.5,clearcoatRoughness:.12,envMapIntensity:.45});
const BL=[0,1,2].map(i=>{const g=new T.Group();shadow(X3[i],PZ,2.6,2.3,.9);const m=RB(1.6,1,1.4,stoneM);m.position.y=.5;g.add(m);const e=new T.Mesh(new T.BoxGeometry(1.62,.03,1.42),MM[i]);e.position.y=1;g.add(e);g.position.set(X3[i],0,PZ);S.add(g);
 const lab=new T.Mesh(new T.PlaneGeometry(1.9,.71),new T.MeshBasicMaterial({transparent:true,toneMapped:false,depthWrite:false}));lab.position.set(X3[i],H3[i]+.6,PZ+.2);S.add(lab);
 const num=new T.Mesh(new T.PlaneGeometry(.7,.7),new T.MeshBasicMaterial({transparent:true,toneMapped:false,map:ctex(128,128,(q,w)=>{q.textAlign='center';q.textBaseline='middle';q.direction='ltr';goldT(q,String(i+1),64,70,96,`800 96px ${FP}`);})}));num.position.set(X3[i],0,PZ+.71);S.add(num);
 return {g,lab,num,cur:.001};});
const spP=spot(0,10,PZ+6,0,1,PZ,2,.5);cone(0,PZ,8,2.8,.04);
const rl=secs.querySelector('.ar-rl');
function setRank(k){const L=o.rankIL[k];BL.forEach((b,i)=>{b.cur=.001;const p=L[i];if(!p)return;b.lab.material.map=ctex(512,192,(g,w)=>{g.textAlign='center';g.fillStyle='#f2f4f7';g.font=`900 46px ${FH}`;g.fillText(p.name,w/2,80);g.direction='ltr';goldT(g,String(p.points),w/2,150,40,`800 40px ${FP}`);});b.lab.material.needsUpdate=true;});
 rl.innerHTML=L.slice(0,5).map(p=>`<div class="ar-row"><b>${p.rank}. ${esc(p.name)}</b><span style="color:#36c8ff;font-weight:800">${esc(p.points)}</span></div>`).join('');}
setRank('men');secs.querySelector('.ar-tabs').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;[...b.parentNode.children].forEach(x=>x.setAttribute('aria-pressed',x===b));setRank(b.dataset.k);};

/* 7 hall gate */
const HZ=-104;[-2.2,2.2].forEach(x=>{const c=new T.Mesh(new T.CylinderGeometry(.28,.32,6,32),M.gold);c.position.set(x,3,HZ);S.add(c);shadow(x,HZ,1.6,1.6);});
{const l=new T.Mesh(new T.BoxGeometry(5.4,.5,.7),M.gold);l.position.set(0,6.2,HZ);S.add(l);
 const d=new T.Mesh(new T.PlaneGeometry(3.9,6),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 vU;void main(){float d=1.-abs(vU.x-.5)*2.;float v=pow(d,1.5)*(.4+vU.y*.6);gl_FragColor=vec4(vec3(1.,.82,.52)*v*.9,1.);}'}));d.position.set(0,3,HZ-.1);S.add(d);
 const sg=new T.Mesh(new T.PlaneGeometry(4.2,.5),new T.MeshBasicMaterial({transparent:true,toneMapped:false,map:ctex(840,100,(g,w)=>{g.textAlign='center';g.direction='ltr';goldT(g,'HALL OF FAME',w/2,72,60,`800 60px ${FP}`);})}));sg.position.set(0,6.2,HZ+.36);S.add(sg);
 }

/* camera */
const K=[{p:[0,13,19],l:[0,0,-1.5]},{p:[3.8,1.9,7.2],l:[-.5,1,-2]},{p:[0,2.7,-13.5],l:[0,1.5,-24]},{p:[2.4,2.9,-32],l:[0,2.3,-40]},
 {p:[.25,9.2,MZ+3.6],l:[0,1,MZ-.5],d:{p:[.2,11.6,MZ+3.2],l:[0,1,MZ-.25]}},{p:[0,8.2,-56],l:[0,7.2,-72]},{p:[3,4,PZ+10],l:[0,1.7,PZ]},{p:[0,2.8,HZ+10],l:[0,3,HZ]}];
const v1=new T.Vector3(),v2=new T.Vector3(),cp=new T.Vector3(),cl=new T.Vector3();const sm=k=>k*k*(3-2*k);
function camAt(p){const n=K.length-1;p=Math.max(0,Math.min(n,p));const i=Math.min(n-1,Math.floor(p));let f=p-i;f=sm(Math.max(0,Math.min(1,(f-.12)/.76)));
 const ka=(!isMob&&K[i].d)||K[i],kb=(!isMob&&K[i+1].d)||K[i+1];v1.fromArray(ka.p).lerp(v2.fromArray(kb.p),f);v1.y+=Math.sin(f*PI)*(i===5?7.5:1.6);cp.copy(v1);cl.fromArray(ka.l).lerp(v2.fromArray(kb.l),f);}
let catcher=null;if(HI){[spT,spP].forEach(L=>{L.castShadow=true;L.shadow.mapSize.set(1024,1024);L.shadow.bias=-.0006;L.shadow.radius=4;L.shadow.camera.near=2;L.shadow.camera.far=20;});
 const cast=o=>o&&(o.g||o).traverse&&(o.g||o).traverse(m=>{if(m.isMesh&&!m.material.transparent)m.castShadow=true;});cast(cup);cast(ped);BL.forEach(cast);
 catcher=new T.Mesh(new T.PlaneGeometry(36,139),new T.ShadowMaterial({opacity:.55}));catcher.rotation.x=-PI/2;catcher.position.set(0,.004,-42.5);catcher.receiveShadow=true;catcher.renderOrder=1;S.add(catcher);}
let comp=null,bok=null;if(T.EffectComposer&&T.UnrealBloomPass&&T.RenderPass){comp=new T.EffectComposer(R);comp.addPass(new T.RenderPass(S,cam));
 if(HI&&T.BokehPass){bok=new T.BokehPass(S,cam,{focus:8,aperture:0,maxblur:.0035,width:innerWidth,height:innerHeight});comp.addPass(bok);}comp.addPass(new T.UnrealBloomPass(new T.Vector2(512,512),.55,.5,.82));
 if(T.ShaderPass){const fin=new T.ShaderPass({uniforms:{tDiffuse:{value:null},uT:{value:0}},vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D tDiffuse;uniform float uT;varying vec2 vU;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+uT)*43758.5453);}void main(){vec2 d=vU-.5;float ca=dot(d,d)*.006;vec4 c=texture2D(tDiffuse,vU);c.r=texture2D(tDiffuse,vU+d*ca*1.6).r;c.b=texture2D(tDiffuse,vU-d*ca*1.6).b;float lu=dot(c.rgb,vec3(.2126,.7152,.0722));c.rgb*=mix(vec3(.96,1.,1.05),vec3(1.04,1.,.96),smoothstep(.15,.8,lu));float v=smoothstep(.95,.32,length(d*vec2(1.08,1.)));c.rgb*=mix(.7,1.,v);c.rgb+=(h(vU*1000.)-.5)*.022;gl_FragColor=c;}'});comp.addPass(fin);comp.__fin=fin;}}
let isMob=false,VW=0,VH=0;
function size(){VW=stick.clientWidth;VH=stick.clientHeight;if(!VW||!VH)return;R.setSize(VW,VH,false);comp&&comp.setSize(VW,VH);if(bok){bok.renderTargetDepth.setSize(VW*DPR,VH*DPR);bok.uniforms.aspect.value=VW/VH;}cam.aspect=VW/VH;isMob=VW/VH<1;cam.fov=isMob?58:42;cam.updateProjectionMatrix();}
const ro=new ResizeObserver(size);ro.observe(stick);size();
let mx=0,my=0;const pm=e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;};addEventListener('pointermove',pm,{passive:true});
let prog=0,vis=true,raf=0,dead=false;const vio=new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis&&!raf)raf=requestAnimationFrame(frame);},{threshold:0});vio.observe(root);
const clock=new T.Clock();
let mode='';function pin(){const rc=root.getBoundingClientRect(),h=innerHeight;const m=rc.top>0?'top':rc.bottom<h?'bot':'fix';if(m===mode)return rc;mode=m;const s2=stick.style;
 if(m==='fix'){s2.position='fixed';s2.top='0';s2.bottom='';}else if(m==='top'){s2.position='absolute';s2.top='0';s2.bottom='';}else{s2.position='absolute';s2.top='';s2.bottom='0';}return rc;}
let pf=0,pt=0,lastT=performance.now(),lowQ=0;
function perf(){const n=performance.now(),dt=n-lastT;lastT=n;if(dt>250||document.hidden)return;pf++;pt+=dt;if(pf>=90){const a=pt/pf;pf=0;pt=0;if(a>24&&lowQ<2){lowQ++;if(lowQ===1){comp=null;bok=null;R.shadowMap.enabled=false;if(catcher)catcher.visible=false;if(refl){S.remove(refl);refl=null;fl.material.opacity=1;fl.material.transparent=false;fl.material.depthWrite=true;}}else{DPR=1;R.setPixelRatio(1);size();}}}}
function frame(){raf=0;if(dead||!vis)return;perf();const t=clock.getElapsedTime();
 const rc=pin();const target=Math.max(0,Math.min(N-1,-rc.top/(VH||innerHeight)));prog+=(target-prog)*.08;
 camAt(prog);const k=Math.max(0,Math.min(1,Math.min(prog,N-1-prog)));if(isMob)cam.setViewOffset(VW,VH,0,VH*.16*k,VW,VH);else cam.setViewOffset(VW,VH,VW*.17*k,0,VW,VH);
 cam.position.copy(cp);cam.position.x+=mx*.6;cam.position.y-=my*.3;cam.lookAt(cl);floor.material.uniforms.t.value=t;
 const bt=(t*.55)%1,dir=Math.floor(t*.55)%2?1:-1;ball.position.set(Math.sin(t*.7)*2.2,.15+Math.sin(bt*PI)*2.2,dir*(-7+bt*14));ball.rotation.x=t*8;
 bsh.position.x=ball.position.x;bsh.position.z=ball.position.z;bsh.scale.setScalar(1-Math.min(.6,ball.position.y*.25));for(let i=trail.length-1;i>0;i--)trail[i].position.copy(trail[i-1].position);trail[0].position.copy(ball.position);
 PL.forEach(p=>{p.g.position.y=p.s==='live'?Math.sin(t*2)*.04+.06:0;});
 if(!reduce)cup.rotation.y=t*.3;const dp=dG.attributes.position;for(let i=0;i<dN;i++){let y=dp.getY(i)+.004;if(y>4)y=0;dp.setY(i,y);}dp.needsUpdate=true;
 mapG.rotation.y=Math.sin(t*.25)*.06;pins.forEach((p,i)=>p.scale.setScalar(1+Math.sin(t*3+i)*.25));
 if(gty!==null){gyaw+=(gty-gyaw)*.06;gpit+=(gtp-gpit)*.06;if(Math.abs(gty-gyaw)<.002)gty=null;}else gyaw+=.0015;gY.rotation.y=gyaw;gP.rotation.x=gpit;gP.visible=cam.position.distanceTo(gP.position)>GR*1.25;
 marks.forEach((m,i)=>m.hd.scale.setScalar(i===gsel?2.2+Math.sin(t*5)*.5:1));
 const near=Math.abs(prog-6)<.6;BL.forEach((b,i)=>{b.cur+=((near?H3[i]:.001)-b.cur)*.07;b.g.scale.y=Math.max(.001,b.cur);b.num.position.y=b.cur*.55;b.lab.position.y=b.cur+.55;b.lab.material.opacity=Math.min(1,b.cur/H3[i]);});
 const ki=Math.round(prog);dots.querySelectorAll('button').forEach((d,i)=>d.classList.toggle('on',i===ki));skip.style.opacity=prog>N-1.6?0:1;
 if(bok){bok.uniforms.focus.value=cam.position.distanceTo(cl);bok.uniforms.aperture.value=prog<1.6?0:Math.min(1,(prog-1.6)/.6)*.00022;}if(comp&&comp.__fin)comp.__fin.uniforms.uT.value=(performance.now()%10000)/1000;comp?comp.render():R.render(S,cam);raf=requestAnimationFrame(frame);}
raf=requestAnimationFrame(frame);
return ()=>{dead=true;cancelAnimationFrame(raf);vio.disconnect();sio.disconnect();ro.disconnect();removeEventListener('pointermove',pm);R.dispose();root.innerHTML='';root.style.height='';};
}
