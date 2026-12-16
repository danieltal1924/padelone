import { useEffect, useRef, useState } from "react";

// 3D padel court hero for the homepage.
// Pins jump to page sections, the LED strip shows real headlines, the board shows the Israeli top 3.

function loadThree() {
  if (window.THREE) return Promise.resolve(window.THREE);
  return new Promise((resolve) => {
    const src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
    let s = document.querySelector(`script[src="${src}"]`);
    if (!s) { s = document.createElement("script"); s.src = src; s.async = true; document.head.appendChild(s); }
    const done = () => resolve(window.THREE || null);
    s.addEventListener("load", done, { once: true });
    s.addEventListener("error", () => resolve(null), { once: true });
    const t = setInterval(() => { if (window.THREE) { clearInterval(t); done(); } }, 200);
    setTimeout(() => clearInterval(t), 15000);
  });
}

const PINS = [
  { id: "news",        p: [0, 1.25, 0],     cam: [7, 3.2, 5.5] },
  { id: "clubs",       p: [-2.5, 0.4, -7],  cam: [-6, 4, -1] },
  { id: "tournaments", p: [0, 3.5, -10],    cam: [0, 3.4, -2] },
  { id: "rankings",    p: [7.3, 3.95, -2],  cam: [12.5, 3.2, 1.2] },
  { id: "marketplace", p: [-7, 1.3, 4],     cam: [-1.5, 2.4, 8.5] },
  { id: "world",       p: [4, 1.6, 8],      cam: [8, 4, 14] },
];

const DESC = {
  he: {
    news: "מה שקורה בפאדל בישראל ובעולם.",
    clubs: "מדריך המועדונים בארץ, לפי אזור.",
    tournaments: "תחרויות בארץ, הרשמה ותוצאות.",
    rankings: "הדירוג הישראלי והדירוג העולמי.",
    marketplace: "מחבטים, נעליים וציוד יד 2.",
    world: "תחרויות ופאדל מסביב לעולם.",
    go: "למדור", back: "חזרה למגרש", hint: "גררו לסובב · לחצו על מדור",
  },
  en: {
    news: "What's happening in padel, in Israel and worldwide.",
    clubs: "Israel's club guide, by region.",
    tournaments: "Tournaments, registration and results.",
    rankings: "Israeli and world rankings.",
    marketplace: "Second-hand rackets, shoes and gear.",
    world: "Padel tournaments around the world.",
    go: "Open section", back: "Back to court", hint: "Drag to rotate · tap a section",
  },
};

export default function CourtHero({ onNav, labels, lang = "he", headlines = [], top3 = [], children }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const pinsRef = useRef([]);
  const apiRef = useRef({});
  const [sel, setSel] = useState(null);
  const d = DESC[lang] || DESC.he;

  useEffect(() => {
    let disposed = false, raf = 0, cleanup = () => {};
    loadThree().then((T) => {
      if (!T || disposed || !canvasRef.current) return;
      const wrap = wrapRef.current, cv = canvasRef.current;
      const HW = () => wrap.clientWidth, HH = () => wrap.clientHeight;
      let R;
      try { R = new T.WebGLRenderer({ canvas: cv, antialias: true }); } catch { return; }
      R.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping;
      R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
      const S = new T.Scene(); S.background = new T.Color(0x04080f); S.fog = new T.Fog(0x04080f, 30, 60);
      const cam = new T.PerspectiveCamera(45, 1, 0.1, 120);
      const ctex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
      const post = new T.MeshStandardMaterial({ color: 0x0b0f16, roughness: 0.5, metalness: 0.6 });

      // ground + turf
      const ground = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshStandardMaterial({ color: 0x070d18, roughness: 0.9 }));
      ground.rotation.x = -Math.PI / 2; ground.position.y = -0.01; ground.receiveShadow = true; S.add(ground);
      const turf = new T.Mesh(new T.PlaneGeometry(10, 20), new T.MeshStandardMaterial({ roughness: 0.95, map: ctex(512, 1024, (g) => {
        g.fillStyle = "#0f4c8a"; g.fillRect(0, 0, 512, 1024);
        for (let i = 0; i < 9000; i++) { g.fillStyle = Math.random() < 0.5 ? "rgba(255,255,255,.035)" : "rgba(0,0,0,.05)"; g.fillRect(Math.random() * 512, Math.random() * 1024, 2, 5); }
        g.strokeStyle = "#fff"; g.lineWidth = 5; const y = (z) => 512 + z * 51.2;
        g.strokeRect(3, 3, 506, 1018);
        [-6.95, 6.95].forEach((z) => { g.beginPath(); g.moveTo(0, y(z)); g.lineTo(512, y(z)); g.stroke(); });
        g.beginPath(); g.moveTo(256, y(-6.95)); g.lineTo(256, y(6.95)); g.stroke();
      }) }));
      turf.rotation.x = -Math.PI / 2; turf.receiveShadow = true; S.add(turf);
      const apron = new T.Mesh(new T.PlaneGeometry(12, 22), new T.MeshStandardMaterial({ color: 0x0b2f57, roughness: 0.95 }));
      apron.rotation.x = -Math.PI / 2; apron.position.y = -0.005; S.add(apron);

      // glass, mesh, posts, net
      const glass = new T.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.1, side: T.DoubleSide, depthWrite: false });
      const mtex = ctex(128, 128, (g) => { g.strokeStyle = "rgba(40,52,70,.95)"; g.lineWidth = 3; for (let i = 0; i <= 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); } });
      mtex.wrapS = mtex.wrapT = T.RepeatWrapping;
      const fence = (w, h) => { const t = mtex.clone(); t.needsUpdate = true; t.repeat.set(w * 4, h * 4); return new T.MeshBasicMaterial({ map: t, transparent: true, side: T.DoubleSide, depthWrite: false }); };
      const panel = (w, h, x, y, z, ry, m) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry; S.add(p); };
      const postAt = (x, z, h) => { const p = new T.Mesh(new T.BoxGeometry(0.08, h, 0.08), post); p.position.set(x, h / 2, z); S.add(p); };
      [-10, 10].forEach((z) => { for (let i = 0; i < 5; i++) panel(2, 3, -4 + i * 2, 1.5, z, 0, glass); panel(10, 1, 0, 3.5, z, 0, fence(10, 1)); for (let x = -5; x <= 5; x += 2) postAt(x, z, 4); });
      [-5, 5].forEach((x) => {
        [-1, 1].forEach((s) => { panel(2, 3, x, 1.5, s * 9, Math.PI / 2, glass); panel(2, 2, x, 1, s * 7, Math.PI / 2, glass); panel(2, 1, x, 3.5, s * 9, Math.PI / 2, fence(2, 1)); panel(2, 1, x, 2.5, s * 7, Math.PI / 2, fence(2, 1)); panel(4, 3, x, 1.5, s * 4, Math.PI / 2, fence(4, 3)); postAt(x, s * 8, 4); postAt(x, s * 6, 3); postAt(x, s * 2, 3); });
        panel(4, 3, x, 1.5, 0, Math.PI / 2, fence(4, 3));
      });
      const net = new T.Mesh(new T.PlaneGeometry(10, 0.9), new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, map: ctex(512, 64, (g) => {
        g.strokeStyle = "rgba(230,240,250,.55)"; for (let i = 0; i <= 512; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.stroke(); } for (let j = 0; j <= 64; j += 6) { g.beginPath(); g.moveTo(0, j); g.lineTo(512, j); g.stroke(); } g.fillStyle = "#f2f6fb"; g.fillRect(0, 0, 512, 6);
      }) }));
      net.position.set(0, 0.45, 0); S.add(net);

      // lights
      S.add(new T.HemisphereLight(0x8fb6ff, 0x050a12, 0.45));
      [[-6.5, -11], [6.5, -11], [-6.5, 11], [6.5, 11]].forEach(([x, z], i) => {
        const pole = new T.Mesh(new T.CylinderGeometry(0.07, 0.09, 7, 10), post); pole.position.set(x, 3.5, z); S.add(pole);
        const head = new T.Mesh(new T.BoxGeometry(0.9, 0.35, 0.18), new T.MeshBasicMaterial({ color: 0xf4fbff })); head.position.set(x * 0.92, 7, z * 0.94); head.lookAt(0, 0, 0); S.add(head);
        const sp = new T.SpotLight(0xeaf4ff, i < 2 ? 1.6 : 1.3, 40, 0.75, 0.6, 1); sp.position.set(x * 0.92, 7, z * 0.94); sp.target.position.set(x * 0.15, 0, z * 0.2);
        if (i === 0) { sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); }
        S.add(sp, sp.target);
      });
      const rim = new T.PointLight(0x22e1f2, 1.2, 26, 2); rim.position.set(0, 6, 0); S.add(rim);

      // LED strip with real headlines
      const heads = (headlines.length ? headlines : ["PADEL·ONE"]).slice(0, 6);
      const ledC = document.createElement("canvas"); ledC.width = 4096; ledC.height = 96; const lg = ledC.getContext("2d");
      lg.fillStyle = "#02060c"; lg.fillRect(0, 0, 4096, 96); lg.font = "800 50px Heebo, Arial"; lg.fillStyle = "#7fe9f0"; lg.textBaseline = "middle"; lg.direction = "rtl"; lg.textAlign = "right";
      let x = 4090; for (let k = 0; k < 30 && x > 0; k++) { const txt = heads[k % heads.length] + "   ●   "; lg.fillText(txt, x, 50); x -= lg.measureText(txt).width; }
      const ledT = new T.CanvasTexture(ledC); ledT.wrapS = T.RepeatWrapping; ledT.encoding = T.sRGBEncoding;
      const led = new T.Mesh(new T.PlaneGeometry(10, 0.42), new T.MeshBasicMaterial({ map: ledT, toneMapped: false })); led.position.set(0, 3.25, -9.97); S.add(led);
      const ledF = new T.Mesh(new T.BoxGeometry(10.1, 0.5, 0.06), post); ledF.position.set(0, 3.25, -10.02); S.add(ledF);

      // logo on the back glass + faint logo on the turf
      new T.TextureLoader().load("/logo.png", (lt) => {
        lt.encoding = T.sRGBEncoding;
        const bg = new T.Mesh(new T.CircleGeometry(0.85, 48), new T.MeshBasicMaterial({ map: lt, transparent: true, opacity: 0.92, depthWrite: false })); bg.position.set(0, 1.55, -9.95); S.add(bg);
        const fl = new T.Mesh(new T.CircleGeometry(1.1, 48), new T.MeshBasicMaterial({ map: lt, transparent: true, opacity: 0.3, depthWrite: false })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.01, -5); S.add(fl);
      });

      // rankings board with the Israeli top 3
      const board = new T.Mesh(new T.PlaneGeometry(3.2, 2), new T.MeshBasicMaterial({ map: ctex(512, 320, (g) => {
        g.fillStyle = "#071222"; g.fillRect(0, 0, 512, 320); g.strokeStyle = "#e8b84a"; g.lineWidth = 8; g.strokeRect(4, 4, 504, 312);
        g.textAlign = "center"; g.direction = "rtl"; g.fillStyle = "#e8b84a"; g.font = "800 40px Heebo, Arial"; g.fillText(lang === "he" ? "דירוג ישראל" : "Israel ranking", 256, 58);
        [[156, 1, "#c7d3e0"], [256, 0, "#e8b84a"], [356, 2, "#c98a4a"]].forEach(([bx, r, col]) => {
          const h = [130, 95, 70][r]; g.fillStyle = col; g.fillRect(bx - 46, 300 - h, 92, h);
          g.fillStyle = "#071222"; g.font = "800 34px Arial"; g.fillText(String(r + 1), bx, 300 - h + 40);
          const n = top3[r]; if (n) { g.fillStyle = "#eef4fb"; g.font = "700 19px Heebo, Arial"; g.fillText(n.length > 12 ? n.slice(0, 12) + "…" : n, bx, 300 - h - 12); }
        });
      }) }));
      board.position.set(7.2, 2.6, -2); board.rotation.y = Math.PI / 2; S.add(board);
      [-1, 1].forEach((s) => { const l = new T.Mesh(new T.BoxGeometry(0.08, 2.6, 0.08), post); l.position.set(7.25, 1.3, -2 + s * 1.4); S.add(l); });

      // bench + rackets (2nd hand)
      const bench = new T.Mesh(new T.BoxGeometry(0.5, 0.45, 2.4), new T.MeshStandardMaterial({ color: 0x1b2b44, roughness: 0.6 })); bench.position.set(-7, 0.225, 4); S.add(bench);
      const racket = (col) => { const sh = new T.Shape(); sh.absellipse(0, 0.33, 0.13, 0.15, 0, Math.PI * 2, false, 0); const g = new T.Group();
        g.add(new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2 }), new T.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.2 })));
        const h = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.22, 12), new T.MeshStandardMaterial({ color: 0x111111 })); h.position.y = 0.08; g.add(h); g.scale.setScalar(2.2); return g; };
      const r1 = racket(0x22e1f2); r1.position.set(-6.85, 0.45, 3.5); r1.rotation.set(0, Math.PI / 2, -0.35); S.add(r1);
      const r2 = racket(0xe8b84a); r2.position.set(-6.9, 0.45, 4.4); r2.rotation.set(0, Math.PI / 2, -0.2); S.add(r2);

      // rally ball
      const ball = new T.Mesh(new T.SphereGeometry(0.09, 20, 14), new T.MeshStandardMaterial({ color: 0xe4f53a, emissive: 0x3a4a00, roughness: 0.6 })); ball.castShadow = true; S.add(ball);
      const ballAt = (t) => { const k = (t / 2.4) % 2, dir = k < 1 ? 1 : -1, u = k % 1, z = -8 * dir + 16 * dir * u, bx = Math.sin(t * 0.7) * 2.5; let y;
        if (u < 0.62) { const v = u / 0.62; y = 1.1 + v * (1 - v) * 4.2 - v * 1.1; } else { const v = (u - 0.62) / 0.38; y = v * (1 - v) * 4.2 + v; } return [bx, Math.max(0.09, y), z]; };

      // pin rings
      const glow = PINS.map((p) => { const ring = new T.Mesh(new T.RingGeometry(0.22, 0.3, 32), new T.MeshBasicMaterial({ color: 0x22e1f2, transparent: true, opacity: 0.9, side: T.DoubleSide, depthWrite: false })); ring.position.set(...p.p); S.add(ring);
        const dot = new T.Mesh(new T.SphereGeometry(0.1, 16, 12), new T.MeshBasicMaterial({ color: 0x22e1f2 })); dot.position.set(...p.p); S.add(dot); return ring; });

      // orbit camera
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const home = new T.Vector3(0, 3.2, 0);
      const tgt = home.clone(); let th = 0.75, ph = 1.02, rad = 27, auto = true, fly = null, down = null;
      const baseRad = () => (cam.aspect < 0.9 ? 36 : 27);
      const sph = (p, t) => { const v = new T.Vector3(...p).sub(t); return [Math.atan2(v.x, v.z), Math.acos(v.y / v.length()), v.length()]; };
      const flyTo = (t, a, b, r) => { if (reduce) { tgt.copy(t); th = a; ph = b; rad = r; fly = null; return; } fly = { t0: performance.now(), from: [tgt.clone(), th, ph, rad], to: [t, a, b, r] }; };
      apiRef.current.open = (i) => { auto = false; const p = PINS[i]; const t = new T.Vector3(...p.p); const [a, b, r] = sph(p.cam, t); flyTo(t, a, b, r); };
      apiRef.current.back = () => { auto = true; flyTo(home.clone(), th, 1.02, baseRad()); };

      const onDown = (e) => { down = [e.clientX, e.clientY, th, ph]; auto = false; };
      const onMove = (e) => { if (!down || fly) return; th = down[2] - (e.clientX - down[0]) * 0.006; ph = Math.max(0.45, Math.min(1.35, down[3] - (e.clientY - down[1]) * 0.004)); };
      const onUp = () => { down = null; };
      cv.addEventListener("pointerdown", onDown); window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp);

      const size = () => { R.setSize(HW(), HH(), false); cam.aspect = HW() / HH(); cam.fov = cam.aspect < 0.9 ? 60 : 45; cam.updateProjectionMatrix(); if (!fly && apiRef.current.idle !== false) rad = baseRad(); };
      const ro = new ResizeObserver(size); ro.observe(wrap); size();
      let visible = true; const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; }); io.observe(wrap);

      const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
      const v = new T.Vector3(); let last = performance.now();
      const frame = (now) => {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (!visible) return;
        if (fly) { const k = Math.min(1, (now - fly.t0) / 1400), e = ease(k); tgt.lerpVectors(fly.from[0], fly.to[0], e);
          let dth = fly.to[1] - fly.from[1]; dth = Math.atan2(Math.sin(dth), Math.cos(dth)); th = fly.from[1] + dth * e; ph = fly.from[2] + (fly.to[2] - fly.from[2]) * e; rad = fly.from[3] + (fly.to[3] - fly.from[3]) * e; if (k >= 1) fly = null; }
        else if (auto && !reduce) th += dt * 0.08;
        cam.position.set(tgt.x + rad * Math.sin(ph) * Math.sin(th), tgt.y + rad * Math.cos(ph), tgt.z + rad * Math.sin(ph) * Math.cos(th)); cam.lookAt(tgt);
        if (!reduce) { const [bx, by, bz] = ballAt(now / 1000); ball.position.set(bx, by, bz); ledT.offset.x = -(now / 30000) % 1; } else ball.position.set(1, 0.09, 3);
        glow.forEach((g, i) => { g.lookAt(cam.position); g.scale.setScalar(1 + (reduce ? 0 : (Math.sin(now / 400 + i) + 1) * 0.25)); });
        PINS.forEach((p, i) => { const el = pinsRef.current[i]; if (!el) return; v.set(p.p[0], p.p[1] + 0.35, p.p[2]).project(cam); const vis = v.z < 1;
          el.style.transform = `translate(${((v.x + 1) / 2) * HW()}px,${((1 - v.y) / 2) * HH()}px) translate(-50%,-100%)`; el.style.opacity = vis ? 1 : 0; el.style.pointerEvents = vis ? "auto" : "none"; });
        R.render(S, cam);
      };
      raf = requestAnimationFrame(frame);
      cleanup = () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); cv.removeEventListener("pointerdown", onDown); window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); R.dispose(); };
    });
    return () => { disposed = true; cleanup(); };
    // the scene is built once; labels and data are read on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const open = (i) => { setSel(i); apiRef.current.open?.(i); };
  const back = () => { setSel(null); apiRef.current.back?.(); };

  return (
    <div ref={wrapRef} style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      <canvas ref={canvasRef} aria-label={lang === "he" ? "מגרש פאדל בתלת־ממד עם מדורי האתר" : "3D padel court with the site's sections"} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", touchAction: "pan-y" }} />
      {children}
      {PINS.map((p, i) => (
        <button key={p.id} ref={(el) => (pinsRef.current[i] = el)} type="button" onClick={() => open(i)}
          style={{ position: "absolute", left: 0, top: 0, opacity: 0, background: "rgba(4,8,15,.8)", border: "1px solid #22e1f2", color: "#eef4fb", borderRadius: 99, padding: "6px 14px", fontWeight: 700, fontSize: 14, whiteSpace: "nowrap", cursor: "pointer", fontFamily: "Heebo,sans-serif", zIndex: 3 }}>
          {(labels && labels[p.id]) || p.id}
        </button>
      ))}
      {sel !== null && (
        <div role="dialog" style={{ position: "absolute", zIndex: 4, left: "50%", bottom: 18, transform: "translateX(-50%)", width: "min(380px, calc(100% - 28px))", background: "#0a1322", border: "1px solid #1c2c44", borderRadius: 14, padding: 18, textAlign: "right", direction: lang === "he" ? "rtl" : "ltr" }}>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#fff", marginBottom: 6 }}>{(labels && labels[PINS[sel].id]) || PINS[sel].id}</div>
          <p style={{ color: "#b6c4d6", margin: "0 0 14px", fontSize: 15 }}>{d[PINS[sel].id]}</p>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" onClick={() => { const id = PINS[sel].id; back(); onNav?.(id); }} style={{ flex: 1, minHeight: 44, border: "none", borderRadius: 99, background: "#22e1f2", color: "#04080f", fontWeight: 700, cursor: "pointer", fontFamily: "Heebo,sans-serif" }}>{d.go}</button>
            <button type="button" onClick={back} style={{ minHeight: 44, padding: "0 16px", borderRadius: 99, background: "none", border: "1px solid #2a3c58", color: "#eef4fb", cursor: "pointer", fontFamily: "Heebo,sans-serif" }}>{d.back}</button>
          </div>
        </div>
      )}
      <div style={{ position: "absolute", bottom: 10, left: "50%", transform: "translateX(-50%)", color: "#6f84a0", fontSize: 13, whiteSpace: "nowrap", pointerEvents: "none", zIndex: 2, opacity: sel === null ? 1 : 0 }}>{d.hint}</div>
    </div>
  );
}
