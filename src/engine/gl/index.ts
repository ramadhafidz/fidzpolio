import { Renderer, Camera, Transform, Plane, Program, Mesh, Texture, Vec2, Triangle } from 'ogl';
import { gsap } from 'gsap';
import { vertex, imageFragment, proceduralFragment } from './shaders';
import { scrollState } from '../scroll';
import { prefersReducedMotion } from '../env';

type PlaneEntry = {
  el: HTMLElement;
  mesh: Mesh;
  program: Program;
  scrub: boolean;
  inView: boolean;
  visible: boolean;
  seed: number;
  tone: [number, number, number];
};

let renderer: Renderer | null = null;
let camera: Camera | null = null;
let scene: Transform | null = null;
let bgScene: Transform | null = null;
let bgMesh: Mesh | null = null;
let bgProgram: Program | null = null;
let bgExtra: Record<string, { value: unknown }> = {};
let entries: PlaneEntry[] = [];
let observer: IntersectionObserver | null = null;
let tickerBound = false;
const mouse = new Vec2(0.5, 0.5);
const targetMouse = new Vec2(0.5, 0.5);
let viewW = 1;
let viewH = 1;
let fovW = 1;
let fovH = 1;
let startTime = 0;
let lastReducedSig = '';

export function glSupported() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

function computeViewport() {
  if (!renderer || !camera) return;
  viewW = window.innerWidth || 1;
  viewH = window.innerHeight || 1;
  renderer.setSize(viewW, viewH);
  camera.perspective({ aspect: viewW / viewH, fov: 45 });
  const z = 5;
  fovH = 2 * Math.tan(((45 / 2) * Math.PI) / 180) * z;
  fovW = fovH * (viewW / viewH);
  if (bgProgram) {
    bgProgram.uniforms.uRes.value.set(viewW, viewH);
  }
}

function updatePlaneLayout(entry: PlaneEntry) {
  const rect = entry.el.getBoundingClientRect();
  const visible = rect.width > 0 && rect.height > 0 && entry.inView;
  entry.mesh.visible = visible;
  if (!visible) return;
  const sx = (rect.width / viewW) * fovW;
  const sy = (rect.height / viewH) * fovH;
  const px = ((rect.left + rect.width / 2 - viewW / 2) / viewW) * fovW;
  const py = (-(rect.top + rect.height / 2 - viewH / 2) / viewH) * fovH;
  entry.mesh.scale.set(sx, sy, 1);
  entry.mesh.position.set(px, py, 0);
  entry.program.uniforms.uRes.value.set(rect.width, rect.height);
}

function onPointerMove(e: PointerEvent) {
  targetMouse.set(e.clientX / (viewW || 1), 1 - e.clientY / (viewH || 1));
}

function renderTick() {
  if (!renderer || !camera || !scene) return;
  const reduced = prefersReducedMotion();
  const now = reduced ? 0 : (performance.now() - startTime) * 0.001;
  const s = scrollState();
  const isPaper = document.documentElement.dataset.surface === 'paper' ? 1 : 0;

  mouse.x += (targetMouse.x - mouse.x) * (reduced ? 1 : 0.08);
  mouse.y += (targetMouse.y - mouse.y) * (reduced ? 1 : 0.08);

  if (reduced) {
    const sig = `${Math.round(s.y)}|${isPaper}|${bgProgram?.uniforms.uSection?.value ?? 0}|${entries.length}|${viewW}x${viewH}`;
    if (sig === lastReducedSig) return;
    lastReducedSig = sig;
  }

  if (bgProgram) {
    bgProgram.uniforms.uTime.value = now;
    bgProgram.uniforms.uScroll.value = s.progress;
    bgProgram.uniforms.uVel.value = s.velocity;
    bgProgram.uniforms.uMouse.value.copy(mouse);
    bgProgram.uniforms.uPaper.value = isPaper;
  }

  for (const p of entries) {
    updatePlaneLayout(p);
    if (!p.mesh.visible) continue;
    const nextSeed = parseFloat(p.el.getAttribute('data-gl-seed') || '0.3');
    if (nextSeed !== p.seed) {
      p.seed = nextSeed;
      p.tone = parseTone(p.el);
      p.program.uniforms.uSeed.value = p.seed;
      p.program.uniforms.uTone.value = p.tone;
    }
    p.program.uniforms.uTime.value = now;
    p.program.uniforms.uScroll.value = s.progress;
    p.program.uniforms.uVel.value = s.velocity;
    p.program.uniforms.uMouse.value.copy(mouse);
    p.program.uniforms.uPaper.value = isPaper;
  }

  if (bgMesh && bgScene) {
    renderer.render({ scene: bgScene, camera });
  }
  if (entries.some((e) => e.mesh.visible)) {
    renderer.render({ scene, camera, clear: !bgMesh });
  }
}

export function initGL() {
  if (renderer) return;
  if (!glSupported()) return;
  const canvas = document.getElementById('gl') as HTMLCanvasElement | null;
  if (!canvas) return;

  try {
    renderer = new Renderer({
      canvas,
      alpha: true,
      antialias: false,
      dpr: 1,
      premultipliedAlpha: true,
    });
  } catch {
    renderer = null;
    return;
  }

  const gl = renderer.gl;
  gl.clearColor(0, 0, 0, 0);
  camera = new Camera(gl, { near: 0.1, far: 20 });
  camera.position.z = 5;
  scene = new Transform();
  bgScene = new Transform();
  startTime = performance.now();

  computeViewport();
  window.addEventListener('resize', computeViewport);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.documentElement.classList.add('gl-on');

  if (!tickerBound) {
    gsap.ticker.add(renderTick);
    tickerBound = true;
  }
}

export function setBackground(fragment: string, uniforms: Record<string, { value: unknown }> = {}) {
  if (!renderer || !bgScene) return;
  clearBackground();
  const gl = renderer.gl;
  bgExtra = uniforms;
  bgProgram = new Program(gl, {
    vertex: `
      attribute vec2 uv;
      attribute vec2 position;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position, 0.0, 1.0);
      }
    `,
    fragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uVel: { value: 0 },
      uMouse: { value: new Vec2(0.5, 0.5) },
      uRes: { value: new Vec2(viewW, viewH) },
      uPaper: { value: 0 },
      ...bgExtra,
    },
  });
  bgMesh = new Mesh(gl, { geometry: new Triangle(gl), program: bgProgram });
  bgMesh.setParent(bgScene);
}

export function clearBackground() {
  if (bgMesh && bgScene) {
    bgMesh.setParent(null);
    bgMesh = null;
  }
  bgProgram = null;
  bgExtra = {};
}

function parseTone(el: HTMLElement): [number, number, number] {
  const raw = el.getAttribute('data-gl-tone');
  if (!raw) return [1.0, 0.32, 0.15];
  const parts = raw.split(',').map((n) => parseFloat(n.trim()));
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    return [parts[0], parts[1], parts[2]];
  }
  return [1.0, 0.32, 0.15];
}

function addPlane(el: HTMLElement) {
  if (!renderer || !scene) return;
  if (entries.some((e) => e.el === el)) return;
  const gl = renderer.gl;
  const procedural = el.getAttribute('data-gl') === 'procedural';
  const tone = parseTone(el);
  const seed = parseFloat(el.getAttribute('data-gl-seed') || '0.3');

  const program = new Program(gl, {
    vertex,
    fragment: procedural ? proceduralFragment : imageFragment,
    transparent: true,
    depthTest: false,
    uniforms: {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uVel: { value: 0 },
      uBulge: { value: 1 },
      uMouse: { value: new Vec2(0.5, 0.5) },
      uRes: { value: new Vec2(el.clientWidth || 1, el.clientHeight || 1) },
      uReveal: { value: el.hasAttribute('data-gl-instant') ? 1 : 0 },
      uTone: { value: tone },
      uSeed: { value: seed },
      uPaper: { value: document.documentElement.dataset.surface === 'paper' ? 1 : 0 },
      tMap: { value: new Texture(gl) },
    },
  });

  if (!procedural) {
    const img = el.querySelector('img');
    if (img) {
      const tex = new Texture(gl);
      const load = () => {
        tex.image = img;
        program.uniforms.tMap.value = tex;
      };
      if (img.complete && img.naturalWidth) load();
      else img.addEventListener('load', load, { once: true });
    }
  }

  const mesh = new Mesh(gl, {
    geometry: new Plane(gl, { widthSegments: 16, heightSegments: 16 }),
    program,
  });
  mesh.setParent(scene);

  const entry: PlaneEntry = {
    el,
    mesh,
    program,
    scrub: el.hasAttribute('data-gl-scrub'),
    inView: true,
    visible: false,
    seed,
    tone,
  };
  entries.push(entry);

  if (!el.hasAttribute('data-gl-instant') && !entry.scrub) {
    if (prefersReducedMotion()) {
      program.uniforms.uReveal.value = 1;
    } else {
      gsap.to(program.uniforms.uReveal, {
        value: 1,
        duration: 0.7,
        ease: 'power2.out',
      });
    }
  }

  observer?.observe(el);
}

export function mountGL(root: ParentNode = document) {
  if (!renderer || !scene) return;
  if (!observer && typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(
      (list) => {
        for (const item of list) {
          const hit = entries.find((e) => e.el === item.target);
          if (hit) hit.inView = item.isIntersecting;
        }
      },
      { rootMargin: '140px 0px' },
    );
  }
  root.querySelectorAll<HTMLElement>('[data-gl]').forEach(addPlane);
  renderTick();
}

export function unmountGL() {
  observer?.disconnect();
  observer = null;
  for (const e of entries) {
    e.mesh.setParent(null);
  }
  entries = [];
}

export function hideGL(duration = 0.45) {
  for (const e of entries) {
    gsap.to(e.program.uniforms.uReveal, {
      value: 0,
      duration,
      ease: 'power2.in',
      overwrite: true,
    });
  }
}
