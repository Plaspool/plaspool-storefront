import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { SAMPLES, type SampleName } from "./samples";
import { SIDE_COLOURS, familiarTo, lookOf, shadeOf, type Trio } from "./looks";

export interface StageView {
  material: string;
  colour: string;
  /** The exact shade, when the shop has set one. */
  hex?: string;
  /** How fine the layers are: "draft", "standard" or "fine". */
  finish: string;
  /** Show it at this size beside something familiar. */
  compare: Trio | null;
}

const TURN_MS = 9000;
const FRONT = new THREE.Vector3(0.5, 0.48, 1).normalize();

const PRINT_MS = 2600;
const FINISH: Record<string, { lines: number; depth: number }> = {
  draft: { lines: 0.5, depth: 1.5 },
  fine: { lines: 2, depth: 0.55 },
};

/** The sides a model can be stood on, the usual fix first. */
const STANDS: Trio[] = [
  [0, 0, 0],
  [Math.PI / 2, 0, 0],
  [Math.PI, 0, 0],
  [-Math.PI / 2, 0, 0],
  [0, Math.PI / 2, 0],
  [0, -Math.PI / 2, 0],
];

function release(root: THREE.Object3D) {
  root.traverse((part) => part instanceof THREE.Mesh && part.geometry.dispose());
}

export class StageScene {
  private renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 1, 1000);
  private controls: OrbitControls;
  private plastic = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide });
  private layers = { freq: { value: 1 }, depth: { value: 0.4 }, cut: { value: 1e9 } };
  private paint = new THREE.Color();
  private shown: THREE.Object3D;
  private shownSize: Trio;
  private sample: SampleName | null = "vase";
  private model: THREE.Object3D | null = null;
  private standing = 0;
  private printFrom: number | null = null;
  /** Holds the print the way it sits on a printer: its Z is up. */
  private stand = new THREE.Group();
  private extras = new THREE.Group();
  private shadow: THREE.Mesh;
  private view: StageView = { material: "", colour: "", finish: "", compare: null };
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
      shader.uniforms.uCut = this.layers.cut;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vUp;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvUp = (modelMatrix * vec4(transformed, 1.0)).y;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vUp;\nuniform float uFreq;\nuniform float uDepth;\nuniform float uCut;")
        .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (vUp > uCut) discard;")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.32, 0.05) * smoothstep(uCut - 1.6 / uFreq, uCut, vUp);")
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
    this.shown = new THREE.Mesh(SAMPLES.vase.shape(), plastic);
    this.shownSize = SAMPLES.vase.size;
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
    const shade = shadeOf(next.colour, next.hex);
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
    this.paint.set(shade.hex);
    if (was.material === "") plastic.color.copy(this.paint);
    if (was.material !== next.material) this.bounce(look.bounce);
    if (was.finish !== next.finish || was.material !== next.material) this.score();
    if (JSON.stringify(was.compare) !== JSON.stringify(next.compare)) this.arrange(!was.compare !== !next.compare);
    this.wake();
  }

  /** Swaps the sample for a real model. Answers its size. */
  show(model: THREE.Object3D): Trio {
    model.traverse((part) => {
      if (!(part instanceof THREE.Mesh)) return;
      part.material = this.plastic;
      /* Many exporters write empty normals, which would render black. */
      part.geometry.deleteAttribute("normal");
      part.geometry.computeVertexNormals();
    });
    this.standing = 0;
    return this.place(model, 0);
  }

  /** Stands the model on its next side. Answers its new size. */
  turn(): Trio | null {
    if (!this.model) return null;
    this.standing = (this.standing + 1) % STANDS.length;
    return this.place(this.model, this.standing);
  }

  private place(model: THREE.Object3D, standing: number): Trio {
    model.removeFromParent();
    const turned = new THREE.Group();
    turned.rotation.set(...STANDS[standing]!);
    turned.add(model);
    const holder = new THREE.Group();
    holder.add(turned);
    holder.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(holder, true);
    const size = bounds.getSize(new THREE.Vector3());
    if (bounds.isEmpty() || !(size.length() > 0) || !Number.isFinite(size.length())) throw new Error("empty");
    const centre = bounds.getCenter(new THREE.Vector3());
    turned.position.set(-centre.x, -centre.y, -bounds.min.z);
    const again = this.model === model;
    this.model = model;
    this.swap(holder, size.toArray(), null, again);
    return size.toArray();
  }

  showSample(name: SampleName) {
    if (this.sample === name) return;
    this.model = null;
    this.swap(new THREE.Mesh(SAMPLES[name].shape(), this.plastic), SAMPLES[name].size, name);
  }

  /** Builds it up from the bed, one layer at a time. */
  print() {
    if (this.calm) return;
    this.printFrom = performance.now();
    this.layers.cut.value = 0;
    this.wake();
  }

  private swap(next: THREE.Object3D, size: Trio, sample: SampleName | null, kept = false) {
    this.stand.remove(this.shown);
    if (!kept) release(this.shown);
    this.shown = next;
    this.shownSize = size;
    this.sample = sample;
    this.stand.add(next);
    this.arrange(!kept);
    if (kept) this.bounce(0.1);
    else this.print();
  }

  /** How many layers show, and how deep. */
  private score() {
    const [, , h] = this.view.compare ?? this.shownSize;
    const finish = FINISH[this.view.finish] ?? { lines: 1, depth: 1 };
    this.layers.freq.value = ((h < 12 ? 40 : Math.min(h / 0.9, 70)) * finish.lines) / Math.max(h, 0.001);
    this.layers.depth.value = lookOf(this.view.material).lines * finish.depth;
  }

  private arrange(face = false) {
    const mm = this.view.compare;
    const [l, w, h] = mm ?? this.shownSize;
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
    this.score();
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
    this.goal.distance = (this.radius / Math.sin(narrow)) * 1.12;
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

    if (this.printFrom !== null) {
      const done = (now - this.printFrom) / PRINT_MS;
      const tallest = (this.view.compare ?? this.shownSize)[2];
      this.layers.cut.value = done < 1 ? tallest * (1 - (1 - done) ** 1.6) : 1e9;
      if (done >= 1) this.printFrom = null;
    }
    const printing = this.printFrom !== null;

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
    if (this.host.clientWidth && (painting || printing || wobbling || goal.moving || controls.autoRotate || drifting)) {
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
