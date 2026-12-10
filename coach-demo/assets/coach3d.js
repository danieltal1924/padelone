/* ============================================================
   אורי לביא · אימון פאדל — סצנת התלת־ממד
   ------------------------------------------------------------
   כל התנועה נגזרת מ‑p (התקדמות הגלילה) בלבד.
   אין Date.now(), אין clock.getElapsedTime() בשום דבר ויזואלי.
   ============================================================ */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/* ---- החלפת המודל = שינוי השורה הזאת בלבד ---- */
const MODEL_URL = 'assets/model.glb';

/* כוונון המודל (יעודכן כשמחליפים לסריקה האמיתית) */
const MODEL = {
  fillRatio: 0.60,   // כמה מגובה הקנבס הדמות ממלאת (הגובה הכי גדול לאורך סיבוב מלא)
  fillRatioX: 0.92,  // כמה מרוחב הקנבס מותר לדמות למלא (מגביל בפרופיל / מובייל)
  marginMin: 0.08,   // מרווח מינימלי מעל הראש ומתחת לכף הרגל
  sweepSamples: 24,  // כמה זוויות דוגמים כדי למצוא את הבאונדינג בוקס לאורך 360°
  poseTime: 0.0,     // שנייה בתוך קליפ העמידה שעליה מקפיאים
  poseClip: /idle|stand|tpose/i,
  yawOffset: Math.PI, // סיבוב התחלתי כך שהדמות פונה אל הצופה
  /* הסיבוב מכוריאוגרף לתוכן: לכל שלב הזווית שבה האיבר שלו נראה הכי טוב.
     עדיין סיבוב שלם לאורך הגלילה, אבל ברגע שמדברים על איבר — הוא מול המצלמה. */
  stageAnglesDeg: [0, 55, 100, 215, 340],
  yawDir: 1          // כיוון הסיבוב (1 או -1) — הופכים אם צד הגוף הלא־נכון פונה למצלמה
};

/* עצם + אופסט אל פני הגוף.
   name  — שם העצם (Soldier.glb משתמש בתחילית mixamorig; לבדוק ב‑window.__coach.boneNames).
   front — הזזה במטרים לאורך "קדימה" של הדמות (חיובי = בטן, שלילי = גב). מוציא נקודה
           שיושבת על ציר הסיבוב (אגן) אל פני הגוף, כדי שבדיקת ההסתרה תהיה יציבה.
   up    — הזזה אנכית קטנה. */
const BONES = {
  head:     { name: 'mixamorigHead',      front: 0.06,  up: 0.05 },
  shoulder: { name: 'mixamorigRightArm',  front: 0.02,  up: 0.02 },
  racket:   { name: 'mixamorigRightHand', front: 0.00,  up: 0.00 }, // אין מחבט — זו נקודת העיגון
  hips:     { name: 'mixamorigHips',      front: -0.14, up: 0.00 }, // אל הגב — שלב 04 ב‑215°
  feet:     { name: 'mixamorigLeftFoot',  front: 0.03,  up: -0.03 }
};

/* ---- התוכן: חמישה עקרונות לאורך הגלילה ---- */
const CONTENT = [
  {
    key: 'head',
    title: 'תסתכל על המחבט שלו, לא על הכדור',
    body: 'הכדור מספר לך איפה הוא היה. המחבט של היריב מספר לך לאן הוא הולך.',
    fix: 'להרים את המבט רגע לפני שהוא חובט'
  },
  {
    key: 'shoulder',
    title: 'הסיבוב מתחיל בכתף, לא ביד',
    body: 'היד היא הסוף של התנועה ולא ההתחלה שלה. כשהכתף מסתובבת ראשונה, המחבט מגיע לכדור עם כל הגוף מאחוריו.',
    fix: 'להוביל את הכתף האחורית קדימה'
  },
  {
    key: 'racket',
    title: 'מלפנים ובגובה החזה. תמיד',
    body: 'ברגע שהמחבט יורד לצד הגוף, איבדת את הכדור המהיר. עמדת מוכנות היא לא לעמוד — היא להחזיק את המחבט במקום שממנו אפשר לצאת לשני הכיוונים.',
    fix: 'שתי ידיים על המחבט בין נקודות'
  },
  {
    key: 'hips',
    title: 'מרכז כובד נמוך, וקצת קדימה',
    body: 'ברכיים כפופות והמשקל על כריות כפות הרגליים. מהעמידה הזאת יוצאים לכל כיוון בצעד אחד.',
    fix: 'לשבת קצת. כאילו אתה עומד לקפוץ'
  },
  {
    key: 'feet',
    title: 'רוחב כתפיים, ואף פעם לא נעולות',
    body: 'עמידה צרה מדי לא תגיע לכדור הקצר, ורחבה מדי לא תספיק להסתובב לקיר. בין נקודה לנקודה הרגליים ממשיכות לזוז.',
    fix: 'צעדים קטנים כל הזמן, גם כשאין כדור'
  }
];

/* חלוקת הגלילה: כניסה, חמישה חלונות של 0.17, יציאה */
const ENTER_END = 0.08;
const WINDOW = 0.17;

/* ============================================================
   Reduced motion / fallback
   ============================================================ */
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* חשוף מוקדם — נגיש לכל הפונקציות שרצות בהמשך */
const __coach = { ready: false };
window.__coach = __coach;

function buildFallback() {
  const host = document.getElementById('fallback-list');
  if (!host) return;
  CONTENT.forEach((c, i) => {
    const li = document.createElement('li');
    li.innerHTML =
      `<span class="pf-num">0${i + 1}</span>` +
      `<h3>${c.title}</h3>` +
      `<p>${c.body}</p>` +
      `<p class="pf-fix">התיקון · ${c.fix}</p>`;
    host.appendChild(li);
  });
}

/* debug readout על המסך: ?debug=1 */
const DEBUG = new URLSearchParams(location.search).get('debug') === '1';
let dbgEl = null;
function dbg(msg) {
  if (!DEBUG) return;
  if (!dbgEl) {
    dbgEl = document.createElement('pre');
    dbgEl.style.cssText =
      'position:fixed;inset-inline-start:8px;bottom:8px;z-index:9999;margin:0;' +
      'max-width:46ch;max-height:40vh;overflow:auto;padding:8px 10px;' +
      'background:rgba(0,0,0,.8);color:#E4EC61;font:11px/1.5 monospace;' +
      'border:1px solid #22322A;border-radius:8px;white-space:pre-wrap;direction:ltr;text-align:left';
    document.body.appendChild(dbgEl);
  }
  dbgEl.textContent += msg + '\n';
}

if (reduceMotion) {
  document.getElementById('principles-fallback')?.removeAttribute('hidden');
  buildFallback();
} else {
  buildFallback(); // גם כגיבוי אם ה‑JS של הסצנה ייכשל בהמשך
  initScene();
}

/* ============================================================
   הסצנה
   ============================================================ */
function initScene() {
  const canvas = document.getElementById('coach-canvas');
  const stage = document.getElementById('stage');
  const viewport = document.getElementById('viewport') || stage;
  const showcase = document.getElementById('showcase');
  if (!canvas || !stage || !showcase) return;

  const dotsHost = document.getElementById('dots');
  const cardEl = document.getElementById('card');
  const guideEl = document.getElementById('guide');
  const guideLine = guideEl ? guideEl.querySelector('line') : null;
  const tickEls = [...document.querySelectorAll('#ticks li')];
  const cardNum = document.getElementById('card-num');
  const cardTitle = document.getElementById('card-title');
  const cardBody = document.getElementById('card-body');
  const cardFix = document.getElementById('card-fix');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

  /* ---- תאורה: בלי אף לבן טהור ---- */
  scene.add(new THREE.AmbientLight(0x4a5250, 1.9));

  const key = new THREE.DirectionalLight(0xfff6e6, 3.2);
  key.position.set(-2.4, 3.2, 3.0);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xE4EC61, 2.4);
  rim.position.set(1.5, 2.0, -3.2);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(0x9aa89c, 1.4);
  fill.position.set(3.0, 0.6, 1.2);
  scene.add(fill);

  /* ---- צל מגע: עיגול כהה מטושטש מתחת לדמות ---- */
  const shadowTex = makeRadialShadowTexture();
  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(0.78, 48),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.85 })
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.002;
  contact.scale.set(1, 0.62, 1); // אליפסה — צל מגע, לא עיגול מושלם
  scene.add(contact);

  /* ---- המודל ---- */
  const root = new THREE.Group();
  scene.add(root);

  let model = null;
  let modelCenterY = 1;
  let camDist = 5;
  let aimBiasY = 0;   // הטיית מסגור אנכית — במובייל מקרקעים את הדמות קצת נמוך יותר
  const sweptSize = new THREE.Vector3(1, 1.8, 1); // הבאונדינג בוקס לאורך סיבוב מלא
  const bones = {};

  /* נקודה אחת לכל שלב, צמודה לעצם */
  const dotEls = CONTENT.map((c) => {
    const d = document.createElement('div');
    d.className = 'dot';
    d.dataset.key = c.key;
    dotsHost.appendChild(d);
    return d;
  });
  let activeIdx = -1;

  const loader = new GLTFLoader();
  loader.load(MODEL_URL, (gltf) => {
    model = gltf.scene;

    /* הקפאת האנימציה על פוז עמידה אחד — היא לא מתנגנת */
    if (gltf.animations && gltf.animations.length) {
      const clip = gltf.animations.find(a => MODEL.poseClip.test(a.name)) || gltf.animations[0];
      const mixer = new THREE.AnimationMixer(model);
      mixer.clipAction(clip).play();
      mixer.setTime(MODEL.poseTime);
      mixer.update(0);
      console.log('[coach3d] pose clip:', clip.name, '| clips:', gltf.animations.map(a => a.name).join(', '));
      dbg('clips: ' + gltf.animations.map(a => a.name).join(', '));
      dbg('pose clip: ' + clip.name);
    }

    /* ---- באונדינג בוקס לאורך סיבוב מלא ----
       הדמות רחבה יותר מהצד מאשר מלפנים, אז מסגור שנכון בחזית נשבר בפרופיל.
       דוגמים sweepSamples זוויות ומאחדים את תיבות הגאומטריה (מרחב bind — קצת
       שמרני, וזה בדיוק מה שרוצים כדי לא לחתוך). Y‑extent לא משתנה עם הסיבוב,
       אבל ה‑X‑extent גדל ומגיע לרוחב הפרופיל. */
    model.traverse(o => {
      if (o.isMesh && o.geometry && !o.geometry.boundingBox) o.geometry.computeBoundingBox();
    });

    const box = new THREE.Box3();
    const _b = new THREE.Box3();
    const N = MODEL.sweepSamples;
    for (let i = 0; i < N; i++) {
      model.rotation.y = (i / N) * Math.PI * 2;
      model.updateMatrixWorld(true);
      model.traverse(o => {
        if (o.isMesh && o.geometry && o.geometry.boundingBox) {
          _b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
          box.union(_b);
        }
      });
    }
    model.rotation.y = 0;
    model.updateMatrixWorld(true);
    if (box.isEmpty()) box.setFromObject(model);

    box.getSize(sweptSize);
    const center = box.getCenter(new THREE.Vector3());
    /* מרכוז: ציר הסיבוב האנכי במרכז, כף הרגל ב‑y=0 */
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= box.min.y;
    modelCenterY = sweptSize.y / 2;

    camera.position.set(0, modelCenterY, camDist); // camDist האמיתי נקבע ב‑resize()
    camera.lookAt(0, modelCenterY, 0);

    /* מיפוי עצמות + הדפסת כל השמות להתאמה */
    const boneNames = [];
    model.traverse(o => {
      if (o.isBone) boneNames.push(o.name);
    });
    console.log('[coach3d] bones:', boneNames.join(', '));
    dbg('swept size: ' + sweptSize.x.toFixed(2) + ' x ' + sweptSize.y.toFixed(2) + ' x ' + sweptSize.z.toFixed(2));
    dbg('bones (' + boneNames.length + '): ' + boneNames.join(', '));
    for (const [k, def] of Object.entries(BONES)) {
      bones[k] = model.getObjectByName(def.name) || null;
      if (!bones[k]) console.warn('[coach3d] bone not found:', k, '→', def.name);
      dbg('  ' + k + ' → ' + def.name + (bones[k] ? ' ✓' : ' ✗ MISSING'));
    }

    root.add(model);
    resize();
    render();
    dbg('model ready.');

    __coach.ready = true;
    __coach.size = { x: sweptSize.x, y: sweptSize.y, z: sweptSize.z };
    __coach.boneNames = boneNames;
    __coach.boneMap = Object.fromEntries(Object.entries(bones).map(([k, v]) => [k, v ? v.name : null]));
    __coach.camDist = camDist;
    __coach.modelCenterY = modelCenterY;
  }, undefined, (err) => {
    console.error('[coach3d] model failed to load', err);
    dbg('MODEL LOAD ERROR: ' + err);
    /* אם המודל נכשל — מציגים את רשימת הגיבוי */
    document.getElementById('showcase')?.style.setProperty('display', 'none');
    document.getElementById('principles-fallback')?.removeAttribute('hidden');
  });

  /* ============================================================
     גלילה → סיבוב (עם לרפ)
     ============================================================ */
  let targetYaw = 0;
  let currentYaw = 0;
  let dragOffset = 0;      // אופסט ידני מגרירה
  let dragStartX = 0;
  let dragging = false;
  let running = false;

  /* debug: ?p=0.5 מקבע את התקדמות הגלילה (לצילומי בדיקה) */
  const FORCED_P = (() => {
    const v = new URLSearchParams(location.search).get('p');
    return v === null ? null : THREE.MathUtils.clamp(parseFloat(v), 0, 1);
  })();

  function scrollProgress() {
    if (FORCED_P !== null) return FORCED_P;
    const rect = showcase.getBoundingClientRect();
    const denom = rect.height - window.innerHeight;
    if (denom <= 0) return 0;
    return THREE.MathUtils.clamp(-rect.top / denom, 0, 1);
  }

  /* ---- גרירה ידנית על הקנבס ---- */
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    dragStartX = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartX;
    dragStartX = e.clientX;
    dragOffset += dx * 0.006;
  });
  const endDrag = () => { dragging = false; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  /* ============================================================
     נקודות, אוקלוזיה, תוכן וקו מנחה
     ============================================================ */
  const _v = new THREE.Vector3();
  const _bpos = new THREE.Vector3();
  const _center = new THREE.Vector3();
  const _toBone = new THREE.Vector3();
  const _toCam = new THREE.Vector3();
  const _fwd = new THREE.Vector3();

  function stageIndex(p) {
    return THREE.MathUtils.clamp(Math.floor((p - ENTER_END) / WINDOW), 0, CONTENT.length - 1);
  }

  /* הזווית ברגע שבו כל שלב "נקרא" — מרכז חלון הגלילה שלו */
  const STAGE_ANGLES = MODEL.stageAnglesDeg.map(d => THREE.MathUtils.degToRad(d) * MODEL.yawDir);
  const STAGE_CENTERS = CONTENT.map((_, i) => ENTER_END + WINDOW * (i + 0.5));

  /* סיבוב מכוריאוגרף: אינטרפולציה חלקה בין זוויות השלבים.
     עדיין סיבוב שלם לאורך הגלילה — אבל האיבר שמדובר עליו תמיד מול המצלמה. */
  function choreographedYaw(p) {
    if (p <= STAGE_CENTERS[0]) return STAGE_ANGLES[0];
    for (let i = 0; i < STAGE_CENTERS.length - 1; i++) {
      if (p <= STAGE_CENTERS[i + 1]) {
        const t = (p - STAGE_CENTERS[i]) / (STAGE_CENTERS[i + 1] - STAGE_CENTERS[i]);
        return THREE.MathUtils.lerp(STAGE_ANGLES[i], STAGE_ANGLES[i + 1], THREE.MathUtils.smoothstep(t, 0, 1));
      }
    }
    /* אחרי השלב האחרון — משלימים לסיבוב מלא (2π) עד סוף הגלילה */
    const last = STAGE_CENTERS[STAGE_CENTERS.length - 1];
    const t = THREE.MathUtils.clamp((p - last) / (1 - last), 0, 1);
    return THREE.MathUtils.lerp(STAGE_ANGLES[STAGE_ANGLES.length - 1], Math.PI * 2 * MODEL.yawDir, THREE.MathUtils.smoothstep(t, 0, 1));
  }

  function overlayAlpha(p) {
    if (p < 0.04) return 0;
    if (p < ENTER_END) return (p - 0.04) / (ENTER_END - 0.04);
    if (p <= 0.93) return 1;
    if (p < 0.98) return 1 - (p - 0.93) / 0.05;
    return 0;
  }

  function setCard(i) {
    if (i === activeIdx) return;
    activeIdx = i;
    const c = CONTENT[i];
    if (cardNum) cardNum.textContent = '0' + (i + 1);
    if (cardTitle) cardTitle.textContent = c.title;
    if (cardBody) cardBody.textContent = c.body;
    if (cardFix) cardFix.textContent = c.fix;
    dotEls.forEach((d, j) => d.classList.toggle('is-active', j === i));
    tickEls.forEach((t, j) => t.classList.toggle('is-active', j === i));
  }

  function updateOverlay(p, idx) {
    setCard(idx);
    const alpha = overlayAlpha(p);
    if (cardEl) cardEl.style.opacity = alpha;

    _center.set(0, modelCenterY, 0);
    /* כיוון המצלמה במישור האופקי (XZ) — המצלמה על ציר +Z */
    _toCam.set(camera.position.x, 0, camera.position.z).normalize();
    /* "קדימה" של הדמות (כיוון החזה) בעולם, לפי הסיבוב הנוכחי.
       ב‑yawOffset=π הדמות פונה למצלמה, ולכן F(π) = +Z. */
    const yr = root.rotation.y;
    _fwd.set(-Math.sin(yr), 0, -Math.cos(yr));

    const w = viewport.clientWidth;
    const h = viewport.clientHeight;
    let activeScreen = null;
    let activeVisible = false;

    CONTENT.forEach((c, i) => {
      const bone = bones[c.key];
      const el = dotEls[i];
      if (!bone) { el.style.opacity = 0; return; }

      /* נקודת סימון על פני הגוף, לא במרכז העצם */
      bone.getWorldPosition(_bpos);
      const def = BONES[c.key];
      _bpos.addScaledVector(_fwd, def.front);
      _bpos.y += def.up;

      /* אוקלוזיה: באיזה צד של ציר הגוף (במישור XZ) הנקודה נמצאת.
         גובה לא רלוונטי — כך ראש וכף רגל נדלקים במלואם כשהם מול המצלמה. */
      _toBone.set(_bpos.x, 0, _bpos.z);
      if (_toBone.lengthSq() < 1e-6) _toBone.copy(_toCam);
      _toBone.normalize();
      const facing = _toBone.dot(_toCam);
      const faceOp = THREE.MathUtils.smoothstep(facing, -0.15, 0.35);

      /* הטלה לאחוזים על הקנבס */
      _v.copy(_bpos).project(camera);
      const x = (_v.x * 0.5 + 0.5) * w;
      const y = (-_v.y * 0.5 + 0.5) * h;
      el.style.left = x + 'px';
      el.style.top = y + 'px';

      const isActive = i === idx;
      el.style.opacity = (isActive ? 1 : 0.35) * faceOp * alpha;

      if (isActive) {
        activeScreen = { x, y };
        activeVisible = faceOp > 0.5 && alpha > 0.5;
      }
    });

    /* קו מנחה מהנקודה הפעילה אל הכרטיס */
    if (guideLine && guideEl) {
      if (activeScreen && activeVisible && cardEl) {
        const sRect = viewport.getBoundingClientRect();
        const cRect = cardEl.getBoundingClientRect();
        const edgeX = cRect.right - sRect.left;               // הקצה הקרוב של הכרטיס (הכרטיס משמאל)
        const edgeY = (cRect.top + cRect.height / 2) - sRect.top;
        guideLine.setAttribute('x1', activeScreen.x);
        guideLine.setAttribute('y1', activeScreen.y);
        guideLine.setAttribute('x2', edgeX);
        guideLine.setAttribute('y2', edgeY);
        guideEl.style.opacity = alpha;
      } else {
        guideEl.style.opacity = 0;
      }
    }
  }

  /* ============================================================
     לולאת הרנדר — נעצרת כשהסקשן מחוץ למסך
     ============================================================ */
  function render() {
    const p = scrollProgress();
    const idx = stageIndex(p);

    /* סיבוב מכוריאוגרף לתוכן; ההחלקה נשארת בלרפ */
    targetYaw = choreographedYaw(p);
    if (FORCED_P !== null) currentYaw = targetYaw;            // מצב בדיקה: בלי לרפ
    else currentYaw += (targetYaw - currentYaw) * 0.12;
    if (!dragging) dragOffset += (0 - dragOffset) * 0.06; // חזרה הדרגתית לזווית הגלילה

    root.rotation.y = MODEL.yawOffset + currentYaw + dragOffset;

    /* מצלמה קבועה על הציר — המסגור נקבע ב‑resize(), הסיבוב מביא את האיבר לחזית */
    camera.position.set(0, modelCenterY + aimBiasY, camDist);
    camera.lookAt(0, modelCenterY + aimBiasY, 0);

    __coach.p = p;
    __coach.yaw = root.rotation.y;
    __coach.activeKey = CONTENT[idx].key;

    renderer.render(scene, camera);
    updateOverlay(p, idx);

    if (running) requestAnimationFrame(render);
  }

  function start() {
    if (running) return;
    running = true;
    requestAnimationFrame(render);
  }
  function stop() { running = false; }

  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) start();
      else stop();
    }
  }, { threshold: 0 });
  io.observe(showcase);

  /* ============================================================
     Resize
     ============================================================ */
  function resize() {
    const w = viewport.clientWidth;
    const h = viewport.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    /* מרחק המצלמה — מתאים גם לגובה וגם לרוחב של הבאונדינג בוקס לאורך 360°,
       עם מרווח של לפחות marginMin מעל ומתחת. לוקחים את המרחק הגדול מבין השניים. */
    const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const fillY = Math.min(MODEL.fillRatio, 1 - 2 * MODEL.marginMin);
    const distV = sweptSize.y / (2 * fillY * tanY);
    const distH = sweptSize.x / (2 * MODEL.fillRatioX * tanY * camera.aspect);
    camDist = Math.max(distV, distH);

    /* במובייל (פורטרייט) מקרקעים את הדמות קצת נמוך יותר, קרוב לכרטיס */
    const portrait = h > w * 1.1;
    aimBiasY = portrait ? sweptSize.y * 0.06 : 0;

    if (!running) render();
  }
  window.addEventListener('resize', resize);

  resize();
  render(); // פריים ראשון עוד לפני גלילה
}

/* ============================================================
   טקסטורת צל רדיאלית (canvas)
   ============================================================ */
function makeRadialShadowTexture() {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(0,0,0,0.85)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.35)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
