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
 * The community mark as thirteen solid 3D pieces (traced from the logo), posed by scroll.
 *
 * The page marks sections with data-scene="<name>" and, inside each, one element with
 * data-scene-anchor. The mark is drawn over that anchor, so layout stays in CSS. A section
 * holds its pose while it is centred (or, for tall sections with a sticky child, from top to
 * bottom); between two sections the pieces move from one arrangement to the next.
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

type SceneName = 'hero' | 'path' | 'mentor' | 'events' | 'none' | 'cta';

interface Pose {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  s: number;
}

interface Piece {
  name: string;
  mesh: Mesh;
  home: { x: number; y: number };
  now: Pose;
}

interface Stage {
  el: HTMLElement;
  anchor: HTMLElement;
  name: SceneName;
}

interface Frame {
  time: number;
  /** Half the viewport in group units, for arrangements that fill the screen. */
  halfW: number;
  halfH: number;
  joined: number;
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

function buildPieces(material: MeshPhysicalMaterial): Piece[] {
  const pieces: Piece[] = [];
  const add = (name: string, geometry: BufferGeometry, x: number, y: number) => {
    paint(geometry, y);
    pieces.push({
      name,
      mesh: new Mesh(geometry, material),
      home: { x, y },
      // They arrive from a loose ring around their place.
      now: { x: x * 2.6, y: y * 2.6, z: 1.5, rx: 1.4, ry: -1.8, rz: 0.8, s: 0.05 },
    });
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
    add(plate.name, geometry, cx, cy);
  }
  for (const head of mark.heads) add(head.name, new SphereGeometry(head.r, 40, 28), head.x, head.y);
  return pieces;
}

const HIDDEN: Pose = { x: 0, y: 0, z: -2, rx: 0, ry: 1.2, rz: 0, s: 0.001 };

function pose(name: SceneName, piece: Piece, i: number, n: number, p: number, f: Frame): Pose {
  const { x, y } = piece.home;
  const at = (over: Partial<Pose>): Pose => ({ x, y, z: 0, rx: 0, ry: 0, rz: 0, s: 1, ...over });
  switch (name) {
    case 'hero':
      return at({});

    // Everyone on their own: the pieces drift in a wide ring around the sentence.
    case 'path': {
      const a = (i / n) * Math.PI * 2 + 0.35 + p * 0.55;
      const near = (i % 3) - 1;
      return at({
        x: Math.cos(a) * f.halfW * 0.92,
        y: Math.sin(a) * f.halfH * 0.86,
        z: near * 0.9 + Math.sin(p * 3 + i) * 0.35,
        rx: Math.sin(i * 1.7) * 0.9 + p * 1.6,
        ry: Math.cos(i * 2.3) * 0.9 + p * 2.2 + Math.sin(f.time * 0.3 + i) * 0.15,
        rz: (i % 4) * 0.5 - p,
        s: piece.name.startsWith('arc') ? 0.42 : 0.74 + near * 0.16,
      });
    }

    // Mentor and participant: two spheres circle each other and meet as the steps advance.
    case 'mentor': {
      const gap = mix(1.12, 0.372, ease(p));
      const a = 0.5 + p * Math.PI * 1.25 + Math.sin(f.time * 0.4) * 0.08;
      if (piece.name === 'headC')
        return at({ x: Math.cos(a) * gap * 0.42, y: Math.sin(a) * gap * 0.42, z: 0.15, s: 2.6 });
      if (piece.name === 'headL')
        return at({
          x: -Math.cos(a) * gap * 0.86,
          y: -Math.sin(a) * gap * 0.86,
          z: 0.05,
          s: 1.95,
        });
      if (piece.name === 'arcTop') return at({ rz: 0.9 - p * 0.9, ry: 0.35, s: 1.02 });
      if (piece.name === 'arcBottom') return at({ rz: 0.9 - p * 0.9, ry: 0.35, s: 1.02 });
      return HIDDEN;
    }

    // People gathering: inside the circle, the three of them keep coming together.
    case 'events': {
      if (piece.name.startsWith('arc')) return at({ s: 0.98 });
      const seat = ['headC', 'headL', 'headR'].indexOf(piece.name);
      if (seat < 0) return HIDDEN;
      const a = f.time * 0.28 + (seat * Math.PI * 2) / 3;
      const r = 0.43 + Math.cos(f.time * 0.8) * 0.15;
      return at({
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        z: Math.sin(a * 2) * 0.12,
        s: [1.35, 1.65, 1.65][seat],
      });
    }

    // One person stands outside the circle until the visitor reaches for the button; then
    // they step over the front into the empty seat.
    case 'cta': {
      if (piece.name !== 'headC') return at({});
      const j = f.joined;
      return at({
        x: mix(1.3, x, j),
        y:
          mix(-0.72 + Math.abs(Math.sin(f.time * 2.2)) * 0.08, y, j) +
          Math.sin(clamp(j) * Math.PI) * 0.2,
        z: Math.sin(clamp(j) * Math.PI) * 0.7,
      });
    }

    default:
      return HIDDEN;
  }
}

/** How large the mark is drawn relative to its anchor's shorter side. */
const FILL: Record<SceneName, number> = {
  hero: 0.47,
  path: 0.4,
  mentor: 0.46,
  events: 0.46,
  none: 0.4,
  cta: 0.42,
};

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
  });
  const pieces = buildPieces(material);
  const group = new Group();
  group.add(...pieces.map((p) => p.mesh));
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

  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const pointer = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  /** Which two stages we are between, how far, and each one's own progress. */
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
        if (!prev) return { a: s, b: s, t: 0, pa: 0, pb: 0 };
        const t = clamp(-prev.end / Math.max(1, s.start - prev.end));
        return { a: prev, b: s, t: ease(clamp((t - 0.12) / 0.76)), pa: 1, pb: 0 };
      }
      if (s.end >= 0 || i === last) {
        const p = s.end === s.start ? 1 : clamp(-s.start / (s.end - s.start));
        return { a: s, b: s, t: 0, pa: p, pb: p };
      }
    }
    return null;
  };

  const place = (stage: Stage) => {
    const r = stage.anchor.getBoundingClientRect();
    return {
      x: (r.left + r.width / 2 - width / 2) / UNIT,
      y: -(r.top + r.height / 2 - height / 2) / UNIT,
      s: (Math.min(r.width, r.height, height) * FILL[stage.name]) / UNIT,
    };
  };

  let raf = 0;
  let last = performance.now();
  let time = 0;
  let joined = 0;
  let velocity = 0;
  let dwell = 0;
  let drawnEmpty = false;
  let ready = false;

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    const where = locate();
    if (!where) return;
    const { a, b, t, pa, pb } = where;
    const current = t > 0.5 ? b.stage : a.stage;

    // Touch has no hover: the seat fills shortly after arriving at the section.
    dwell = current.name === 'cta' && (t === 0 || t > 0.95) ? dwell + dt : 0;

    // Spring for the person who takes the empty seat.
    const cta = stages.find((s) => s.name === 'cta');
    const wants = cta && (cta.el.dataset.joined === 'true' || (coarse && dwell > 0.9)) ? 1 : 0;
    velocity += ((wants - joined) * 130 - velocity * 13) * dt;
    joined += velocity * dt;

    // Sections without the mark lend no position: the pieces shrink away where they are.
    const from = place(a.stage.name === 'none' ? b.stage : a.stage);
    const to = place(b.stage.name === 'none' ? a.stage : b.stage);
    group.position.set(mix(from.x, to.x, t), mix(from.y, to.y, t), 0);
    const size = mix(from.s, to.s, t);
    group.scale.setScalar(size);

    look.x += (pointer.x - look.x) * Math.min(1, dt * 4);
    look.y += (pointer.y - look.y) * Math.min(1, dt * 4);
    const calm = (n: SceneName) => (n === 'path' ? 0.25 : 1);
    const amount = mix(calm(a.stage.name), calm(b.stage.name), t);
    group.rotation.y = (look.x * 0.42 + Math.sin(time * 0.5) * 0.2) * amount;
    group.rotation.x = (look.y * 0.26 + Math.cos(time * 0.4) * 0.05) * amount;

    const frame: Frame = {
      time,
      halfW: width / UNIT / 2 / size,
      halfH: height / UNIT / 2 / size,
      joined,
    };
    // Slower while the mark first assembles, then close behind the scroll.
    const follow = 1 - Math.exp(-dt * mix(2.2, 9, clamp((time - 0.6) / 1.4)));
    let visible = false;
    pieces.forEach((piece, i) => {
      const from = pose(a.stage.name, piece, i, pieces.length, pa, frame);
      const to = t > 0 ? pose(b.stage.name, piece, i, pieces.length, pb, frame) : from;
      const now = piece.now;
      for (const k of ['x', 'y', 'z', 'rx', 'ry', 'rz', 's'] as const)
        now[k] += (mix(from[k], to[k], t) - now[k]) * follow;
      piece.mesh.visible = now.s > 0.02;
      visible ||= piece.mesh.visible;
      piece.mesh.position.set(now.x, now.y, now.z);
      piece.mesh.rotation.set(now.rx, now.ry, now.rz);
      piece.mesh.scale.setScalar(now.s);
    });
    // Nothing on screen (blog, channels, footer): clear once, then stay idle.
    const reach = size * 1.6 * UNIT;
    const cy = height / 2 - group.position.y * UNIT;
    const onScreen = visible && (current.name === 'path' || (cy > -reach && cy < height + reach));
    if (onScreen || !drawnEmpty) renderer.render(scene, camera);
    drawnEmpty = !onScreen;
    if (!ready && (onScreen || current.name === 'none')) {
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
      pieces.forEach((p) => p.mesh.geometry.dispose());
      material.dispose();
      environment.dispose();
      room.dispose();
      renderer.dispose();
    },
  };
}
