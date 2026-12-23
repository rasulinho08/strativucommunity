import {
  AmbientLight,
  BufferAttribute,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
  type BufferGeometry,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import mark from './mark-geometry.json';

/**
 * The community mark as one solid 3D object that travels down the page with the reader.
 *
 * The page marks sections with data-scene="<name>" and, inside each, one element with
 * data-scene-anchor. The mark is drawn over that anchor, so layout stays in CSS. A section
 * holds the mark while it is centred (or, for tall sections with a sticky child, from top to
 * bottom); between two sections it leaves one anchor, makes a full turn and drops into the
 * next. It never comes apart: scroll moves and turns the whole mark only.
 *
 * World units are CSS pixels / 100, so an anchor's rectangle maps straight to a position.
 */

const UNIT = 100;
const FOV = 28;
const DEPTH = 0.13;
// Brand gradient of the logo, top to bottom (the material needs literal colours).
const TOP = new Color('#12d3ff');
const MID = new Color('#0592ff');
const LOW = new Color('#0a3cff');

/** none: the section shows no mark (it waits, shrunk away). */
type SceneName = 'hero' | 'path' | 'programs' | 'events' | 'mark' | 'none' | 'cta';

interface Stage {
  el: HTMLElement;
  anchor: HTMLElement;
  name: SceneName;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

function paint(geometry: BufferGeometry, offsetY: number) {
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  const c = new Color();
  for (let i = 0; i < position.count; i++) {
    const t = clamp((position.getY(i) + offsetY + 1.05) / 2.1);
    if (t > 0.5) c.lerpColors(MID, TOP, (t - 0.5) * 2);
    else c.lerpColors(LOW, MID, t * 2);
    c.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
}

function buildMark(material: MeshPhysicalMaterial): Group {
  const body = new Group();
  const add = (geometry: BufferGeometry, x: number, y: number) => {
    paint(geometry, y);
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, 0);
    body.add(mesh);
  };
  for (const plate of mark.plates) {
    const points: Vector2[] = [];
    for (let i = 0; i < plate.points.length; i += 2)
      points.push(new Vector2(plate.points[i], plate.points[i + 1]));
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    // Arcs turn around the centre of the mark; plates around their own middle.
    const arc = plate.name.startsWith('arc');
    const cx = arc ? 0 : (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = arc ? 0 : (Math.min(...ys) + Math.max(...ys)) / 2;
    const shape = new Shape(points.map((p) => new Vector2(p.x - cx, p.y - cy)));
    const raw = new ExtrudeGeometry(shape, {
      depth: DEPTH,
      bevelEnabled: true,
      // The arcs taper to points; a wide bevel would fold over itself there.
      bevelThickness: arc ? 0.02 : 0.03,
      bevelSize: arc ? 0.005 : 0.02,
      bevelOffset: arc ? -0.005 : -0.02,
      bevelSegments: 3,
      curveSegments: 1,
    });
    raw.translate(0, 0, -DEPTH / 2);
    const geometry = toCreasedNormals(raw, 0.7);
    if (geometry !== raw) raw.dispose();
    add(geometry, cx, cy);
  }
  for (const head of mark.heads) add(new SphereGeometry(head.r, 40, 28), head.x, head.y);
  return body;
}

/** Resting tilt per section, radians: [x, y, z]. */
const TILT: Record<SceneName, [number, number, number]> = {
  hero: [0, 0, 0],
  path: [0, 0, 0],
  programs: [0.05, -0.3, 0],
  events: [0.12, 0.45, -0.1],
  mark: [0, 0.25, 0.08],
  none: [0, 0, 0],
  cta: [0, 0, 0],
};

/** How large the mark is drawn relative to its anchor's shorter side. */
const FILL = 0.46;
const TURN = Math.PI * 2;

export interface MarkScene {
  dispose(): void;
}

/** `onReady` runs once the mark has actually been drawn, so the flat logo can step aside. */
export function createMarkScene(
  canvas: HTMLCanvasElement,
  root: HTMLElement,
  onReady: () => void,
): MarkScene {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.03);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.42;
  pmrem.dispose();

  const key = new DirectionalLight('#ffffff', 1.7);
  key.position.set(-3, 5, 6);
  const rim = new DirectionalLight('#38c8ff', 2.4);
  rim.position.set(5, 1, -3);
  scene.add(key, rim, new AmbientLight('#2f6bff', 0.7));

  const material = new MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.24,
    metalness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    emissive: new Color('#0a7bff'),
    emissiveIntensity: 0,
  });
  const body = buildMark(material);
  const group = new Group();
  group.add(body);
  scene.add(group);

  const camera = new PerspectiveCamera(FOV, 1, 1, 200);
  let width = 0;
  let height = 0;
  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    width = w;
    height = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 700 ? 1.5 : 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = h / UNIT / 2 / Math.tan((FOV * Math.PI) / 360);
    camera.updateProjectionMatrix();
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  const stages: Stage[] = [...root.querySelectorAll<HTMLElement>('[data-scene]')].map((el) => ({
    el,
    anchor: el.querySelector<HTMLElement>('[data-scene-anchor]') ?? el,
    name: el.dataset.scene as SceneName,
  }));

  const pointer = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  /** Which two stages we are between, how far, and the progress inside the first. */
  const locate = () => {
    const vh = window.innerHeight;
    // Sections hidden at this screen size have no height; skip them.
    const shown = stages.filter((stage) => stage.el.offsetHeight > 0);
    const spans = shown.map((stage) => {
      const r = stage.el.getBoundingClientRect();
      const tall = r.height > vh * 1.4;
      // Distances from the current scroll position: negative = already passed.
      const start = tall ? r.top : r.top + r.height / 2 - vh / 2;
      const end = tall ? r.bottom - vh : start;
      return { stage, start, end };
    });
    const last = spans.length - 1;
    for (let i = 0; i <= last; i++) {
      const s = spans[i]!;
      if (s.start > 0) {
        const prev = spans[i - 1];
        if (!prev) return { a: s, b: s, t: 0, p: 0, index: 0 };
        const t = clamp(-prev.end / Math.max(1, s.start - prev.end));
        return { a: prev, b: s, t: ease(clamp((t - 0.12) / 0.76)), p: 1, index: i - 1 };
      }
      if (s.end >= 0 || i === last) {
        const p = s.end === s.start ? 1 : clamp(-s.start / (s.end - s.start));
        return { a: s, b: s, t: 0, p, index: i };
      }
    }
    return null;
  };

  const place = (stage: Stage) => {
    const r = stage.anchor.getBoundingClientRect();
    return {
      x: (r.left + r.width / 2 - width / 2) / UNIT,
      y: -(r.top + r.height / 2 - height / 2) / UNIT,
      s: (Math.min(r.width, r.height, height) * FILL) / UNIT,
    };
  };

  let raf = 0;
  let last = performance.now();
  let time = 0;
  let drawnEmpty = false;
  let ready = false;
  // Smoothed turn, size and light, so quick scrolling still reads as one heavy object.
  const now = { x: 0, y: -1.6, z: 0, s: 0, glow: 0 };

  const tick = (stamp: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (stamp - last) / 1000);
    last = stamp;
    time += dt;
    const where = locate();
    if (!where) return;
    const { a, b, t, p, index } = where;
    const na = a.stage.name;
    const nb = b.stage.name;

    // Sections without the mark lend no position: it shrinks away where it is.
    const from = place(na === 'none' ? b.stage : a.stage);
    const to = place(nb === 'none' ? a.stage : b.stage);
    // It hops: up and out of one place, then down into the next.
    const hop = Math.sin(t * Math.PI) * 0.5;
    group.position.set(mix(from.x, to.x, t), mix(from.y, to.y, t) + hop, 0);
    const size = Math.max(0.001, mix(na === 'none' ? 0 : from.s, nb === 'none' ? 0 : to.s, t));

    look.x += (pointer.x - look.x) * Math.min(1, dt * 4);
    look.y += (pointer.y - look.y) * Math.min(1, dt * 4);

    // One full turn per move; inside "programs" one more per step, resting at each.
    let turn = (index + t) * TURN;
    const steps = stages.filter((s, i) => s.name === 'programs' && i < index).length * 2;
    const inside = na === 'programs' ? Math.min(2, p * 3) : 0;
    const step = Math.min(1, Math.floor(inside));
    turn += (steps + step + ease(clamp((inside - step - 0.72) / 0.28))) * TURN;

    const tilt = (k: 0 | 1 | 2) => mix(TILT[na][k], TILT[nb][k], t);
    const follow = 1 - Math.exp(-dt * 8);
    now.y += (turn + tilt(1) + look.x * 0.45 + Math.sin(time * 0.5) * 0.16 - now.y) * follow;
    now.x += (tilt(0) + look.y * 0.28 + Math.cos(time * 0.4) * 0.05 - now.x) * follow;
    now.z += (tilt(2) - now.z) * follow;
    now.s += (size - now.s) * (1 - Math.exp(-dt * (time < 1.2 ? 4 : 14)));

    // It lights up while the visitor reaches for a button that asks for it.
    const lit = root.querySelector('[data-scene-lit]:hover, [data-scene-lit]:focus-visible')
      ? 1
      : 0;
    now.glow += (lit - now.glow) * Math.min(1, dt * 7);
    material.emissiveIntensity = now.glow * 0.35;

    body.rotation.set(now.x, now.y, now.z);
    group.scale.setScalar(now.s * (1 + now.glow * 0.06));

    // Off screen (blog, footer): clear once, then stay idle.
    const reach = now.s * 1.3 * UNIT;
    const cy = height / 2 - group.position.y * UNIT;
    const onScreen = now.s > 0.01 && cy > -reach && cy < height + reach;
    if (onScreen || !drawnEmpty) renderer.render(scene, camera);
    drawnEmpty = !onScreen;
    if (!ready && (onScreen || na === 'none')) {
      ready = true;
      onReady();
    }
  };

  const start = () => {
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const onVisibility = () => (document.hidden ? cancelAnimationFrame(raf) : start());
  document.addEventListener('visibilitychange', onVisibility);
  start();

  return {
    dispose() {
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onPointer);
      body.children.forEach((child) => (child as Mesh).geometry.dispose());
      material.dispose();
      environment.dispose();
      room.dispose();
      renderer.dispose();
    },
  };
}
