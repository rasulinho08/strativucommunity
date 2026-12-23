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
 * The community mark as one solid 3D object that drops into place and then stays still.
 *
 * Sections that want it set data-scene="<name>" and hold one element with data-scene-anchor.
 * When such a section comes into view the mark falls from above, once, and lands on the
 * anchor; from then on it scrolls with the page like a picture. It never spins, sways or
 * follows the cursor, and most sections leave it out: constant motion tired visitors' eyes.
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

type SceneName = 'hero' | 'programs' | 'cta';

interface Stage {
  el: HTMLElement;
  anchor: HTMLElement;
  name: SceneName;
  /** 0 = waiting above, 1 = landed. */
  fall: number;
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

/** Fixed angle per section, radians: [x, y]. Enough to show the depth. */
const TILT: Record<SceneName, [number, number]> = {
  hero: [0.04, -0.22],
  programs: [0.05, -0.3],
  cta: [0, 0],
};

/** How large the mark is drawn relative to its anchor's shorter side. */
const FILL = 0.46;
/** Seconds the fall takes. */
const FALL = 0.9;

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
    fall: 0,
  }));

  let raf = 0;
  let last = performance.now();
  let ready = false;
  let glow = 0;
  let drawn = '';

  const tick = (stamp: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (stamp - last) / 1000);
    last = stamp;

    // The stage nearest the middle of the screen, among those on screen.
    let stage: Stage | undefined;
    let rect: DOMRect | undefined;
    let best = Infinity;
    for (const candidate of stages) {
      const r = candidate.anchor.getBoundingClientRect();
      if (!r.height || r.bottom < 0 || r.top > height) continue;
      const away = Math.abs(r.top + r.height / 2 - height / 2);
      if (away < best) [best, stage, rect] = [away, candidate, r];
    }

    if (stage && rect) {
      const middle = rect.top + rect.height / 2;
      // Already in view when the page opens: no fall. Otherwise wait until there is room.
      if (!ready) stage.fall = 1;
      else if (stage.fall > 0 || middle < height * 0.8)
        stage.fall = Math.min(1, stage.fall + dt / FALL);

      const lit = root.querySelector('[data-scene-lit]:hover, [data-scene-lit]:focus-visible');
      glow += ((lit ? 1 : 0) - glow) * Math.min(1, dt * 7);
      if (glow < 0.004) glow = 0;

      // Falls from above the screen and slows into place.
      const left = (1 - stage.fall) ** 3;
      const y = middle - left * (middle + rect.height);
      const size = (Math.min(rect.width, rect.height, height) * FILL) / UNIT;
      const [tiltX, tiltY] = TILT[stage.name];
      const key = [
        stage.name,
        y.toFixed(1),
        rect.left,
        size,
        glow.toFixed(3),
        width,
        height,
      ].join();
      if (key !== drawn) {
        group.visible = stage.fall > 0;
        group.position.set(
          (rect.left + rect.width / 2 - width / 2) / UNIT,
          (height / 2 - y) / UNIT,
          0,
        );
        group.scale.setScalar(size);
        body.rotation.set(tiltX, tiltY, 0);
        material.emissiveIntensity = glow * 0.35;
        renderer.render(scene, camera);
        drawn = key;
      }
    } else if (drawn) {
      renderer.clear();
      drawn = '';
    }
    if (!ready) {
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
      body.children.forEach((child) => (child as Mesh).geometry.dispose());
      material.dispose();
      environment.dispose();
      room.dispose();
      renderer.dispose();
    },
  };
}
