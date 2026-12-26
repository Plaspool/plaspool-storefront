import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { ThreeMFLoader } from "three/addons/loaders/3MFLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";
import { SIDE_COLOURS, familiarTo, lookOf, shadeOf, type Trio } from "./looks";

export interface StageView {
  material: string;
  colour: string;
  /** Show it at this size beside something familiar. */
  compare: Trio | null;
}

const TURN_MS = 9000;
const FRONT = new THREE.Vector3(0.5, 0.48, 1).normalize();

function parse(data: ArrayBuffer, name: string): THREE.Object3D {
  const type = name.split(".").pop()?.toLowerCase();
  if (type === "3mf") return new ThreeMFLoader().parse(data);
  if (type === "obj") return new OBJLoader().parse(new TextDecoder().decode(data));
  return new THREE.Mesh(new STLLoader().parse(data));
}

/** A twisted, open vase, 60 mm tall: curves, a rim and an inside, so every material has something to show. */
function sampleGeometry(): THREE.BufferGeometry {
  const around = 180;
  const up = 60;
  const height = 60;
  const wall = 2.4;
  const at = (turn: number, z: number, inset: number): Trio => {
    const t = z / height;
    const a = turn * Math.PI * 2;
    const belly = 17 + 9 * Math.sin(0.35 + t * 2.3);
    const r = belly * (1 + 0.075 * Math.cos(8 * a + t * 2.6)) - inset;
    return [Math.cos(a) * r, Math.sin(a) * r, z];
  };
  const points: number[] = [];
  const faces: number[] = [];
  const rows: ((turn: number) => Trio)[] = [() => [0, 0, 0]];
  for (let i = 0; i <= up; i++) rows.push((turn) => at(turn, (i / up) * height, 0));
  for (let i = up; i >= 3; i--) rows.push((turn) => at(turn, (i / up) * height, wall));
  rows.push(() => [0, 0, (3 / up) * height]);
  for (const row of rows) for (let j = 0; j <= around; j++) points.push(...row(j / around));
  const w = around + 1;
  for (let i = 0; i < rows.length - 1; i++) {
    for (let j = 0; j < around; j++) {
      const a = i * w + j;
      faces.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

function release(root: THREE.Object3D) {
  root.traverse((part) => part instanceof THREE.Mesh && part.geometry.dispose());
}

export class StageScene {
  private renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 1, 1000);
  private controls: OrbitControls;
  private plastic = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide });
  private layers = { freq: { value: 1 }, depth: { value: 0.4 } };
  private paint = new THREE.Color();
  private shown: THREE.Object3D;
  private shownSize: Trio;
  private isSample = true;
  /** Holds the print the way it sits on a printer: its Z is up. */
  private stand = new THREE.Group();
  private extras = new THREE.Group();
  private shadow: THREE.Mesh;
  private view: StageView = { material: "", colour: "", compare: null };
  private goal = { target: new THREE.Vector3(), distance: 100, moving: true, facing: false };
  private radius = 1;
  private squash = { value: 0, speed: 0 };
  private turnUntil = 0;
  private frame = 0;
  private last = 0;
  private watcher: ResizeObserver;
  private calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(private host: HTMLElement) {
    const { renderer, scene, camera, plastic } = this;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.NeutralToneMapping;
    const studio = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    scene.environment = studio.fromScene(room, 0.04).texture;
    scene.environmentIntensity = 0.42;
    room.dispose();
    studio.dispose();
    const light = new THREE.DirectionalLight(0xffffff, 1.5);
    light.position.set(-1.2, 1.6, 1.2);
    camera.add(light);
    scene.add(camera);

    plastic.onBeforeCompile = (shader) => {
      shader.uniforms.uFreq = this.layers.freq;
      shader.uniforms.uDepth = this.layers.depth;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vUp;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvUp = (modelMatrix * vec4(transformed, 1.0)).y;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vUp;\nuniform float uFreq;\nuniform float uDepth;")
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
          float layer = vUp * uFreq;
          float seen = uDepth * (1.0 - smoothstep(0.25, 0.7, fwidth(layer)));
          vec3 upward = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          normal = normalize(normal + upward * sin(layer * 6.2831853) * seen * (1.0 - abs(dot(normal, upward))));`,
        );
    };

    const blob = document.createElement("canvas");
    blob.width = blob.height = 128;
    const ink = blob.getContext("2d")!;
    const fade = ink.createRadialGradient(64, 64, 8, 64, 64, 64);
    fade.addColorStop(0, "rgba(35,28,80,.32)");
    fade.addColorStop(1, "rgba(35,28,80,0)");
    ink.fillStyle = fade;
    ink.fillRect(0, 0, 128, 128);
    this.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blob), transparent: true, depthWrite: false }),
    );
    this.shadow.rotation.x = -Math.PI / 2;

    this.stand.rotation.x = -Math.PI / 2;
    this.shown = new THREE.Mesh(sampleGeometry(), plastic);
    this.shownSize = [52, 52, 60];
    this.stand.add(this.shown);
    scene.add(this.stand, this.extras, this.shadow);

    this.controls = new OrbitControls(camera, renderer.domElement);
    this.controls.enableDamping = !this.calm;
    this.controls.enablePan = false;
    /* A mouse wheel over it should scroll the page. Fingers can still pinch. */
    this.controls.enableZoom = window.matchMedia("(pointer: coarse)").matches;
    this.controls.autoRotateSpeed = 2.4;
    this.controls.addEventListener("start", () => {
      this.turnUntil = 0;
      this.goal.moving = false;
      this.goal.facing = false;
      this.wake();
    });
    this.controls.addEventListener("change", () => this.wake());
    camera.position.copy(FRONT).multiplyScalar(150);

    host.append(renderer.domElement);
    this.watcher = new ResizeObserver(() => this.fit());
    this.watcher.observe(host);
    this.arrange();
    this.fit();
    camera.position.sub(this.controls.target).setLength(this.goal.distance).add(this.goal.target);
    this.controls.target.copy(this.goal.target);
  }

  update(next: StageView) {
    const was = this.view;
    this.view = next;
    const look = lookOf(next.material);
    const shade = shadeOf(next.colour);
    const { plastic } = this;
    plastic.roughness = look.roughness;
    plastic.metalness = look.metalness;
    plastic.clearcoat = shade.clear ? 1 : look.clearcoat;
    plastic.clearcoatRoughness = 0.15;
    plastic.opacity = shade.clear ? 0.55 : 1;
    if (plastic.transparent !== shade.clear) {
      plastic.transparent = shade.clear;
      plastic.needsUpdate = true;
    }
    this.layers.depth.value = look.lines;
    this.paint.set(shade.hex);
    if (was.material === "") plastic.color.copy(this.paint);
    if (was.material !== next.material) this.bounce(look.bounce);
    if (JSON.stringify(was.compare) !== JSON.stringify(next.compare)) this.arrange(!was.compare !== !next.compare);
    this.wake();
  }

  /** Swaps the sample for a real model. Answers its size in mm. */
  show(data: ArrayBuffer, name: string): Trio {
    const model = parse(data, name);
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    if (bounds.isEmpty()) throw new Error("empty");
    const size = bounds.getSize(new THREE.Vector3());
    const centre = bounds.getCenter(new THREE.Vector3());
    model.traverse((part) => {
      if (!(part instanceof THREE.Mesh)) return;
      part.material = this.plastic;
      /* Many exporters write empty normals, which would render black. */
      part.geometry.deleteAttribute("normal");
      part.geometry.computeVertexNormals();
    });
    model.position.sub(new THREE.Vector3(centre.x, centre.y, bounds.min.z));
    const holder = new THREE.Group();
    holder.add(model);
    this.swap(holder, size.toArray(), false);
    return size.toArray();
  }

  showSample() {
    if (!this.isSample) this.swap(new THREE.Mesh(sampleGeometry(), this.plastic), [52, 52, 60], true);
  }

  private swap(next: THREE.Object3D, size: Trio, isSample: boolean) {
    this.stand.remove(this.shown);
    release(this.shown);
    this.shown = next;
    this.shownSize = size;
    this.isSample = isSample;
    this.stand.add(next);
    this.arrange(true);
    this.bounce(Math.max(0.1, lookOf(this.view.material).bounce));
  }

  private box: THREE.Mesh | null = null;

  private arrange(face = false) {
    const mm = this.view.compare;
    const [l, w, h] = mm ?? this.shownSize;
    const useBox = mm !== null && this.isSample;
    this.shown.visible = !useBox;
    if (useBox && !this.box) {
      this.box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), this.plastic);
      this.stand.add(this.box);
    }
    if (this.box) {
      this.box.visible = useBox;
      this.box.scale.set(l, w, h);
    }
    this.shown.scale.set(...(this.shownSize.map((s, i) => ([l, w, h][i]! / (s || 1)) || 1) as Trio));

    release(this.extras);
    this.extras.clear();
    let left = -l / 2;
    let right = l / 2;
    let tall = h;
    if (mm) {
      const familiar = familiarTo(mm);
      const [fw, fh, deep] = familiar.size;
      const gap = Math.max(l, fw) * 0.22;
      const body = new THREE.Mesh(
        new RoundedBoxGeometry(fw, fh, deep, 3, Math.min(deep / 2.1, 3)),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }),
      );
      const thing = new THREE.Group();
      thing.add(body);
      for (const [x, y, across, up] of familiar.marks) {
        const mark = new THREE.Mesh(
          new THREE.PlaneGeometry(across * fw, up * fh),
          new THREE.MeshStandardMaterial({ color: 0x8f88c4, roughness: 0.4 }),
        );
        mark.position.set((x + across / 2 - 0.5) * fw, (y + up / 2 - 0.5) * fh, deep / 2 + fh * 0.002);
        thing.add(mark);
      }
      thing.position.set(l / 2 + gap + fw / 2, fh / 2, 0);
      this.extras.add(thing);
      right += gap + fw;
      tall = Math.max(h, fh);

      const thick = Math.max(right - left, tall) * 0.008;
      const off = thick * 2.5;
      const edges: [Trio, Trio][] = [
        [[l, thick, thick], [0, thick / 2, w / 2 + off]],
        [[thick, thick, w], [l / 2 + off, thick / 2, 0]],
        [[thick, h, thick], [-l / 2 - off, h / 2, w / 2 + off]],
      ];
      edges.forEach(([size, at], i) => {
        const line = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ color: SIDE_COLOURS[i], toneMapped: false }));
        line.position.set(...at);
        this.extras.add(line);
      });
    }
    /* Centre the pair, so turning them goes round the middle. */
    const shift = -(left + right) / 2;
    this.stand.position.x = shift;
    this.extras.position.x = shift;
    this.shadow.position.set(shift, -0.01 * tall, 0);
    this.shadow.scale.set(l * 1.9, w * 1.9, 1);
    this.layers.freq.value = THREE.MathUtils.clamp(h / 0.9, 14, 70) / Math.max(h, 0.001);
    this.radius = Math.max(Math.hypot(right - left, tall, w) / 2, 0.001);
    this.goal.target.set(0, tall / 2, 0);
    this.aim();
    if (face) this.goal.facing = true;
    this.controls.maxPolarAngle = mm ? Math.PI * 0.49 : Math.PI * 0.95;
    this.turnUntil = this.calm || mm ? 0 : performance.now() + TURN_MS;
    if (this.calm) {
      this.camera.position.copy(FRONT).multiplyScalar(this.goal.distance).add(this.goal.target);
      this.controls.target.copy(this.goal.target);
    }
    this.wake();
  }

  private aim() {
    const half = THREE.MathUtils.degToRad(this.camera.fov / 2);
    const narrow = Math.atan(Math.tan(half) * Math.min(1, this.camera.aspect));
    this.goal.distance = (this.radius / Math.sin(narrow)) * 1.02;
    this.goal.moving = true;
    this.controls.minDistance = this.goal.distance * 0.3;
    this.controls.maxDistance = Infinity;
    this.camera.near = this.goal.distance / 100;
    this.camera.far = this.goal.distance * 12;
    this.camera.updateProjectionMatrix();
  }

  private bounce(strength: number) {
    if (!this.calm) this.squash = { value: -strength, speed: 0 };
    this.wake();
  }

  private fit() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.aim();
    this.wake();
  }

  private wake() {
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  /** Runs only while something is moving, so a phone is not drawing a still picture. */
  private tick = (now: number) => {
    this.frame = 0;
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    const { camera, controls, goal, plastic, squash } = this;
    const ease = 1 - Math.exp(-dt * 7);

    const painting =
      Math.abs(plastic.color.r - this.paint.r) + Math.abs(plastic.color.g - this.paint.g) + Math.abs(plastic.color.b - this.paint.b) > 0.004;
    if (painting && !this.calm) plastic.color.lerp(this.paint, ease);
    else plastic.color.copy(this.paint);

    squash.speed += (-260 * squash.value - 9 * squash.speed) * dt;
    squash.value += squash.speed * dt;
    const wobbling = Math.abs(squash.value) + Math.abs(squash.speed) / 20 > 0.002;
    if (!wobbling) this.squash = { value: 0, speed: 0 };
    const tall = 1 + this.squash.value;
    this.stand.scale.set(1 / Math.sqrt(tall), 1 / Math.sqrt(tall), tall);

    controls.autoRotate = !goal.facing && now < this.turnUntil;
    if (goal.moving) {
      const offset = camera.position.clone().sub(controls.target);
      const reach = offset.length();
      controls.target.lerp(goal.target, ease);
      if (goal.facing) {
        const turn = new THREE.Spherical().setFromVector3(offset);
        const front = new THREE.Spherical().setFromVector3(FRONT);
        const round = Math.atan2(Math.sin(front.theta - turn.theta), Math.cos(front.theta - turn.theta));
        turn.theta += round * ease;
        turn.phi += (front.phi - turn.phi) * ease;
        offset.setFromSpherical(turn);
        goal.facing = Math.abs(round) + Math.abs(front.phi - turn.phi) > 0.01;
      }
      camera.position.copy(controls.target).add(offset.setLength(THREE.MathUtils.lerp(reach, goal.distance, ease)));
      goal.moving = goal.facing || Math.abs(reach / goal.distance - 1) > 0.002 || controls.target.distanceTo(goal.target) > goal.distance * 0.001;
    }
    const drifting = controls.update();
    this.renderer.render(this.scene, camera);
    if (this.host.clientWidth && (painting || wobbling || goal.moving || controls.autoRotate || drifting)) {
      this.last = now;
      this.frame ||= requestAnimationFrame(this.tick);
    }
  };

  dispose() {
    cancelAnimationFrame(this.frame);
    this.watcher.disconnect();
    this.controls.dispose();
    release(this.scene);
    this.plastic.dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
