import * as THREE from "three";
import { unzipSync } from "three/addons/libs/fflate.module.js";
import { ThreeMFLoader } from "three/addons/loaders/3MFLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";

export interface ReadModel {
  object: THREE.Object3D;
  /** The file says what its numbers mean, so its size can be trusted. */
  knownUnits: boolean;
}

const STEP_WAIT_MS = 90_000;
const MM_PER: Record<string, number> = { micron: 0.001, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1000 };

/** What a file is, from its contents first: a renamed file still opens. */
function kindOf(data: ArrayBuffer, name: string): string {
  const start = new TextDecoder("latin1").decode(data.slice(0, 512)).trimStart();
  if (start.startsWith("PK")) return "3mf";
  if (start.startsWith("ISO-10303-21")) return "step";
  if (data.byteLength > 84 && data.byteLength === 84 + 50 * new DataView(data).getUint32(80, true)) return "stl";
  if (/^(#|mtllib|o |g |v |vn )/.test(start)) return "obj";
  const type = name.split(".").pop()?.toLowerCase() ?? "";
  return type === "stp" ? "step" : type;
}

function meshFrom(position: ArrayLike<number>, index: ArrayLike<number>): THREE.Mesh {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(position), 3));
  geometry.setIndex(new THREE.BufferAttribute(Uint32Array.from(index), 1));
  return new THREE.Mesh(geometry);
}

function readStep(data: ArrayBuffer): Promise<THREE.Object3D> {
  return new Promise((resolve, reject) => {
    const worker = new Worker("/step/worker.js");
    const timer = setTimeout(() => finish(() => reject(new Error("slow"))), STEP_WAIT_MS);
    const finish = (then: () => void) => {
      clearTimeout(timer);
      worker.terminate();
      then();
    };
    worker.onerror = () => finish(() => reject(new Error("step")));
    worker.onmessage = ({ data: parts }: MessageEvent<{ position: Float32Array; index: Uint32Array }[]>) =>
      finish(() => {
        const group = new THREE.Group();
        for (const part of parts) group.add(meshFrom(part.position, part.index));
        resolve(group);
      });
    worker.postMessage(data);
  });
}

function has3mfMesh(object: THREE.Object3D): boolean {
  let found = false;
  object.traverse((part) => {
    if (part instanceof THREE.Mesh && part.geometry.attributes.position?.count) found = true;
  });
  return found;
}

/** Slicers write 3MF files in their own ways. When the loader gives up, the shapes are still in there. */
function read3mf(data: ArrayBuffer): THREE.Object3D {
  const files = unzipSync(new Uint8Array(data), { filter: (file) => /\.model$/i.test(file.name) });
  const texts = Object.values(files).map((bytes) => new TextDecoder().decode(bytes));
  const unit = texts.map((text) => /<model[^>]*\sunit="(\w+)"/.exec(text)?.[1]).find(Boolean);
  let object: THREE.Object3D | null = null;
  try {
    object = new ThreeMFLoader().parse(data);
  } catch {
    object = null;
  }
  if (!object || !has3mfMesh(object)) {
    object = new THREE.Group();
    for (const text of texts) {
      for (const mesh of text.match(/<mesh[\s>][\s\S]*?<\/mesh>/g) ?? []) {
        const numbers = (tag: string, keys: string[]) =>
          (mesh.match(new RegExp(`<${tag}\\s[^>]*>`, "g")) ?? []).flatMap((row) =>
            keys.map((key) => Number(new RegExp(`\\s${key}="([^"]*)"`).exec(row)?.[1])),
          );
        object.add(meshFrom(numbers("vertex", ["x", "y", "z"]), numbers("triangle", ["v1", "v2", "v3"])));
      }
    }
  }
  object.scale.multiplyScalar(MM_PER[unit ?? "millimeter"] ?? 1);
  return object;
}

export async function readModel(data: ArrayBuffer, name: string): Promise<ReadModel> {
  const kind = kindOf(data, name);
  if (kind === "step") return { object: await readStep(data), knownUnits: true };
  if (kind === "3mf") return { object: read3mf(data), knownUnits: true };
  if (kind === "obj") {
    const object = new OBJLoader().parse(new TextDecoder().decode(data));
    if (standsOnY(object)) object.rotation.x = Math.PI / 2;
    return { object, knownUnits: false };
  }
  return { object: new THREE.Mesh(new STLLoader().parse(data)), knownUnits: false };
}

/** OBJ files come with either Y or Z as up. The flatter bottom is nearly always the real one. */
function standsOnY(object: THREE.Object3D): boolean {
  const bounds = new THREE.Box3().setFromObject(object);
  const slack = bounds.getSize(new THREE.Vector3()).length() * 0.004;
  const corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] as const;
  const area = { y: 0, z: 0 };
  object.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    const at = part.geometry.attributes.position;
    for (let i = 0; at && i + 2 < at.count; i += 3) {
      corners.forEach((corner, j) => corner.fromBufferAttribute(at, i + j));
      for (const axis of ["y", "z"] as const) {
        if (corners.every((corner) => corner[axis] < bounds.min[axis] + slack)) {
          area[axis] += new THREE.Triangle(...corners).getArea();
        }
      }
    }
  });
  return area.y >= area.z;
}
