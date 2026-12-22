// One shared loader so three.js and its helpers are added to the page exactly once.
const SRC = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
const CDN = "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/";
let core = null, extras = null;
function add(src) {
  return new Promise((res) => {
    const s = document.createElement("script"); s.src = src; s.async = false;
    s.onload = () => res(true); s.onerror = () => res(false); document.head.appendChild(s);
  });
}
export function loadThree() {
  if (window.THREE) return Promise.resolve(window.THREE);
  if (!core) core = (document.querySelector(`script[src="${SRC}"]`)
    ? new Promise((res) => { const t = setInterval(() => { if (window.THREE) { clearInterval(t); res(); } }, 50); setTimeout(() => { clearInterval(t); res(); }, 15000); })
    : add(SRC)).then(() => window.THREE || null);
  return core;
}
const EXTRA = [["postprocessing/EffectComposer.js", "EffectComposer"], ["postprocessing/RenderPass.js", "RenderPass"], ["shaders/CopyShader.js", "CopyShader"],
  ["postprocessing/ShaderPass.js", "ShaderPass"], ["shaders/LuminosityHighPassShader.js", "LuminosityHighPassShader"], ["postprocessing/UnrealBloomPass.js", "UnrealBloomPass"],
  ["geometries/RoundedBoxGeometry.js", "RoundedBoxGeometry"], ["objects/Reflector.js", "Reflector"], ["loaders/RGBELoader.js", "RGBELoader"], ["shaders/BokehShader.js", "BokehShader"], ["postprocessing/BokehPass.js", "BokehPass"]];
export function loadThreeExtras() {
  if (!extras) extras = loadThree().then(async (T) => { if (!T) return null; for (const [f, g] of EXTRA) { if (!window.THREE[g]) await add(CDN + f); } return window.THREE; });
  return extras;
}
