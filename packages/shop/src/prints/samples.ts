import * as THREE from "three";
import type { Trio } from "./looks";

/** A twisted, open vase, 60 mm tall: curves, a rim and an inside, so every material has something to show. */
function vase(): THREE.BufferGeometry {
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

function gear(): THREE.BufferGeometry {
  const teeth = 14;
  const outline = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const step = (Math.PI * 2) / teeth;
    [[26, 0], [26, 0.42], [32, 0.54], [32, 0.86]].forEach(([r, along], j) => {
      const a = (i + along!) * step;
      const point: [number, number] = [Math.cos(a) * r!, Math.sin(a) * r!];
      if (i === 0 && j === 0) outline.moveTo(...point);
      else outline.lineTo(...point);
    });
  }
  outline.closePath();
  outline.holes.push(new THREE.Path().absarc(0, 0, 6.5, 0, Math.PI * 2, true));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    outline.holes.push(new THREE.Path().absarc(Math.cos(a) * 16, Math.sin(a) * 16, 5, 0, Math.PI * 2, true));
  }
  return new THREE.ExtrudeGeometry(outline, { depth: 14, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 2, curveSegments: 32 }).translate(0, 0, 0.8);
}

const knot = () => new THREE.TorusKnotGeometry(18, 6, 260, 28, 2, 3).rotateX(Math.PI / 2.6);

/** Sets a shape on the bed, and measures it. */
function grounded(shape: THREE.BufferGeometry): THREE.BufferGeometry {
  shape.computeBoundingBox();
  const { min, max } = shape.boundingBox!;
  return shape.translate(-(min.x + max.x) / 2, -(min.y + max.y) / 2, -min.z);
}

function sizeOf(shape: THREE.BufferGeometry): Trio {
  const size = grounded(shape).boundingBox!.getSize(new THREE.Vector3());
  shape.dispose();
  return size.toArray();
}

const sample = (label: string, make: () => THREE.BufferGeometry) => ({ label, size: sizeOf(make()), shape: () => grounded(make()) });

/** Things to print when there is no model to show yet, or none we can. */
export const SAMPLES = {
  vase: sample("Vase", vase),
  gear: sample("Gear", gear),
  knot: sample("Knot", knot),
};

export type SampleName = keyof typeof SAMPLES;
