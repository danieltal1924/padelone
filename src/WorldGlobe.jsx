import { useEffect, useRef } from "react";
import { ARENA_LL } from "./arena.js";
import { loadThree } from "./threeLoader.js";

// 3D globe for the World section: a marker per tournament; clicking a card (focus prop) flies the globe to it.
export default function WorldGlobe({ items, status, focus, height = 380 }) {
  const box = useRef(null), api = useRef(null);
  useEffect(() => {
    let dead = false, raf = 0, ro, io;
    loadThree().then((T) => {
      if (dead || !T || !box.current) return;
      const el = box.current, PI = Math.PI;
      const R = new T.WebGLRenderer({ antialias: true, alpha: true });
      R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); R.outputEncoding = T.sRGBEncoding; el.appendChild(R.domElement);
      R.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab";
      const S = new T.Scene(), C = new T.PerspectiveCamera(35, 1, .1, 100); C.position.set(0, 0, 4.2);
      const tex = new T.TextureLoader().load(import.meta.env.BASE_URL + "arena/globe.webp"); tex.encoding = T.sRGBEncoding; tex.anisotropy = 8;
      const pitch = new T.Group(), yawG = new T.Group(); pitch.add(yawG); S.add(pitch);
      yawG.add(new T.Mesh(new T.SphereGeometry(1, 96, 64), new T.MeshBasicMaterial({ map: tex })));
      S.add(new T.Mesh(new T.SphereGeometry(1.15, 64, 48), new T.ShaderMaterial({ side: T.BackSide, transparent: true, blending: T.AdditiveBlending, depthWrite: false,
        vertexShader: "varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: "varying vec3 vN;void main(){float i=pow(.72-dot(vN,vec3(0,0,1.)),3.);gl_FragColor=vec4(vec3(.21,.78,1.)*i*1.2,1.);}" })));
      const ring = new T.Mesh(new T.TorusGeometry(1.32, .005, 8, 160), new T.MeshBasicMaterial({ color: 0x36c8ff })); ring.rotation.x = PI / 2.25; S.add(ring);
      const LL = (la, lo, r) => { const ph = (90 - la) * PI / 180, th = (lo + 180) * PI / 180; return new T.Vector3(-r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)); };
      const marks = items.map((tr) => {
        const ll = tr.ll || ARENA_LL[tr.name]; if (!ll) return null; const st = status(tr);
        const c = st === "live" ? 0xff5c5c : (tr.prize === "Major" || tr.prize === "Finals") ? 0xe8b84a : 0x36c8ff;
        const g = new T.Group(); const b = LL(ll[0], ll[1], 1); g.position.copy(b); g.lookAt(b.clone().multiplyScalar(2));
        const h = tr.prize === "Finals" ? .2 : tr.prize === "Major" ? .15 : .09;
        const bm = new T.Mesh(new T.CylinderGeometry(.005, .005, h, 6), new T.MeshBasicMaterial({ color: c })); bm.rotation.x = PI / 2; bm.position.z = h / 2; g.add(bm);
        const hd = new T.Mesh(new T.SphereGeometry(.017, 12, 8), new T.MeshBasicMaterial({ color: c })); hd.position.z = h; g.add(hd); yawG.add(g); return { ll, hd };
      });
      let yaw = -.6, pit = .35, ty = null, tp = null, sel = -1, auto = true, d0 = null, vis = true;
      api.current = (i) => { const m = marks[i]; if (!m) return; sel = i; auto = false; const v = LL(m.ll[0], m.ll[1], 1); let a = -Math.atan2(v.x, v.z);
        while (a - yaw > PI) a -= PI * 2; while (a - yaw < -PI) a += PI * 2; ty = a; tp = m.ll[0] * PI / 180 * .85; };
      el.addEventListener("pointerdown", (e) => { d0 = [e.clientX, e.clientY, yaw, pit]; auto = false; });
      const mv = (e) => { if (!d0) return; yaw = d0[2] + (e.clientX - d0[0]) * .006; pit = Math.max(-.9, Math.min(.9, d0[3] + (e.clientY - d0[1]) * .004)); ty = tp = null; };
      const up = () => { d0 = null; }; addEventListener("pointermove", mv); addEventListener("pointerup", up);
      const size = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; R.setSize(w, h, false); C.aspect = w / h; C.position.z = w / h < .9 ? 4.2 / (w / h) * .8 : 4.2; C.updateProjectionMatrix(); };
      ro = new ResizeObserver(size); ro.observe(el); size();
      io = new IntersectionObserver((e) => { vis = e[0].isIntersecting; if (vis && !raf) raf = requestAnimationFrame(loop); }); io.observe(el);
      const t0 = performance.now();
      function loop() { raf = 0; if (dead || !vis) return; const t = (performance.now() - t0) / 1000;
        if (ty !== null) { yaw += (ty - yaw) * .07; pit += (tp - pit) * .07; if (Math.abs(ty - yaw) < .002) ty = null; } else if (auto) yaw += .0018;
        yawG.rotation.y = yaw; pitch.rotation.x = pit; marks.forEach((m, i) => m && m.hd.scale.setScalar(i === sel ? 2.2 + Math.sin(t * 5) * .5 : 1));
        R.render(S, C); raf = requestAnimationFrame(loop); }
      raf = requestAnimationFrame(loop);
      api.current.cleanup = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); R.dispose(); };
    });
    return () => { dead = true; cancelAnimationFrame(raf); ro && ro.disconnect(); io && io.disconnect(); api.current && api.current.cleanup && api.current.cleanup(); if (box.current) box.current.innerHTML = ""; };
  }, []);
  useEffect(() => { if (focus != null && api.current) api.current(focus); }, [focus]);
  const sel = focus != null ? items[focus] : null;
  return <div style={{ position: "relative", marginBottom: 20 }}>
    <div ref={box} style={{ width: "100%", height, borderRadius: 18, overflow: "hidden", border: "1px solid rgba(54,200,255,0.2)",
      background: "radial-gradient(60% 55% at 50% 50%,rgba(54,200,255,0.12),transparent 70%),#050b14", position: "relative" }} />
    <div style={{ position: "absolute", left: 12, right: 12, bottom: 12, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      {sel ? (
        <div style={{ pointerEvents: "auto", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", justifyContent: "center", background: "rgba(8,17,30,0.9)", border: "1px solid rgba(54,200,255,0.35)", borderRadius: 14, padding: "10px 16px", backdropFilter: "blur(8px)" }}>
          <div style={{ textAlign: "right" }}>
            <div style={{ color: "#e8eef6", fontWeight: 800, fontSize: 15 }}>📍 {sel.name}</div>
            <div style={{ color: "#8ea3ba", fontSize: 12 }}>{sel.location} · {sel.dates}</div>
          </div>
          {sel.fip && <a href={sel.fip} target="_blank" rel="noopener noreferrer" style={{ background: "#36c8ff", color: "#04202f", fontWeight: 800, fontSize: 12, padding: "8px 14px", borderRadius: 10, textDecoration: "none", whiteSpace: "nowrap" }}>באתר FIP ↗</a>}
        </div>
      ) : (
        <div style={{ color: "#8ea3ba", fontSize: 12, background: "rgba(8,17,30,0.75)", border: "1px solid rgba(54,200,255,0.2)", borderRadius: 999, padding: "6px 14px" }}>לחצו על תחרות ברשימה כדי לראות אותה על הגלובוס</div>
      )}
    </div>
  </div>;
}
