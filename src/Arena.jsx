import { useEffect, useRef } from "react";
import { initArena, ARENA_LL, ARENA_CITY } from "./arena.js";

import { loadThreeExtras } from "./threeLoader.js";

async function loadAll() {
  try { await Promise.all(["500","700","900"].map((w) => document.fonts.load(w + " 40px Heebo", "אב"))); } catch (e) {}
  return !!(await loadThreeExtras());
}

export default function Arena({ world, rankIL, clubs, months, finals, navItems, stats, onNav }) {
  const ref = useRef(null);
  useEffect(() => {
    let stop = () => {}, alive = true;
    loadAll().then((ok) => {
      if (!ok || !alive || !ref.current) return;
      stop = initArena(ref.current, {
        fontH: "Heebo", fontP: "Heebo",
        assets: import.meta.env.BASE_URL,
        globe: "arena/globe.webp", logo: "clubs-map/badge_s.webp",
        heightPng: "clubs-map/height.png", mapColor: "arena/map_tex.jpg",
        hofUrl: import.meta.env.BASE_URL + "hall-of-fame/", headerOffset: 64,
        world: world.map((t) => ({ ...t, ll: t.ll || ARENA_LL[t.name] })),
        rankIL, months, finals, navItems, stats, onNav,
        clubs: clubs.map((c) => ({ city: c.city, ll: ARENA_CITY[c.city] })),
      });
    });
    return () => { alive = false; stop(); };
  }, []);
  return <section id="home" ref={ref} />;
}
