import {
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Object3D,
  SphereGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { type Anchor, type Point, variation, wrist, reachAt } from "./motion.ts";

const shirts = [
  "#167864",
  "#cc7149",
  "#577599",
  "#b56778",
  "#888f48",
  "#25758a",
  "#72569a",
  "#e3a23b",
];
const skin = ["#d68e5e", "#8d5137", "#fac59a", "#b66e4b", "#f1aa75"];
const hair = ["#412a22", "#2a2228", "#bc6635", "#734735", "#e4b66d", "#4b3331"];

// A batch per shape keeps draw calls independent of the number of seats.
export function figures(shadow: (x: number, z: number, k: number) => void, lite: boolean) {
  const root = new Group();
  const material = new MeshLambertMaterial();
  const sphere = new InstancedMesh(
    new SphereGeometry(1, lite ? 8 : 12, lite ? 6 : 9),
    material,
    20 * 50,
  );
  const rounded = new InstancedMesh(new RoundedBoxGeometry(2, 2, 2, 1, 0.52), material, 20 * 9);
  const cap = new InstancedMesh(
    new SphereGeometry(1, lite ? 12 : 18, lite ? 6 : 10, 0, Math.PI * 2, 0, 1.55),
    material,
    20,
  );
  const batches = [sphere, rounded, cap];
  const color = new Color();
  for (const mesh of batches) {
    // Compile the same vertex-colour variant even in an empty room.
    mesh.setColorAt(0, color);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    root.add(mesh);
  }
  const model = new Object3D(),
    part = new Object3D();
  const head = new Object3D();
  const world = new Matrix4();
  const touch = new Vector3();
  const direction = new Vector3(),
    up = new Vector3(0, 1, 0);
  function put(mesh: InstancedMesh, tone: string, parent = model.matrix) {
    mesh.setMatrixAt(mesh.count, world.multiplyMatrices(parent, part.matrix));
    mesh.setColorAt(mesh.count++, color.set(tone));
  }
  function shape(
    mesh: InstancedMesh,
    tone: string,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    pitch = 0,
    roll = 0,
    parent = model.matrix,
  ) {
    part.position.set(x, y, z);
    part.scale.set(rx, ry, rz);
    part.rotation.set(pitch, 0, roll);
    part.updateMatrix();
    put(mesh, tone, parent);
  }
  function segment(tone: string, a: Point, b: Point, r: number) {
    direction.set(b.x - a.x, b.y - a.y, b.z - a.z);
    part.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    part.scale.set(r, direction.length() * 0.5 + r * 0.62, r);
    part.quaternion.setFromUnitVectors(up, direction.normalize());
    part.updateMatrix();
    put(sphere, tone);
  }
  function draw(a: Anchor, id: string, t: number, lean = 0, cheer = 0, nodIn = 0) {
    const pick = (list: string[], key: string) =>
      list[Math.floor(variation(id, key) * list.length)]!;
    const shirt = pick(shirts, "shirt"),
      face = pick(skin, "skin"),
      locks = pick(hair, "hair");
    const style = variation(id, "style");
    const reach = reachAt(t);
    const shift = reach * 0.11 + lean * 0.1;
    model.position.set(a.startX, 0, a.startZ);
    model.rotation.y = a.yaw;
    model.scale.setScalar(a.scale);
    model.updateMatrix();
    // Layered bentwood chair and turned feet
    shape(rounded, "#ae7751", 0, -0.615, -0.035, 0.485, 0.082, 0.445);
    shape(rounded, "#d7ac7e", 0, -0.17, -0.426, 0.475, 0.415, 0.082, -0.13);
    shape(rounded, "#70432f", 0, -0.21, -0.425, 0.481, 0.029, 0.084, -0.13);
    for (const side of [-1, 1]) {
      segment(
        "#936043",
        { x: side * 0.32, y: -0.61, z: -0.29 },
        { x: side * 0.37, y: -0.92, z: -0.33 },
        0.052,
      );
      shape(rounded, "#354053", side * 0.18, -0.48, 0.28, 0.165, 0.115, 0.325);
    }
    shape(rounded, shirt, 0, -0.127, shift * 0.5, 0.375, 0.41, 0.286, shift);
    shape(sphere, shirt, 0, 0.105, shift, 0.406, 0.198, 0.3);
    shape(sphere, "#fff6e6", 0, 0.226, shift, 0.226, 0.092, 0.199);
    shape(sphere, face, 0, 0.284, shift, 0.152, 0.138, 0.15);
    const nod = variation(id, "cheer") < 0.38;
    // A single pivot for head, ears, hair and eyes
    head.position.set(0, 0.561 + cheer * 0.037, shift + 0.038);
    head.rotation.set(
      -0.11 + lean * 0.21 + reach * 0.18 + nodIn * 0.25 + cheer * (nod ? 0.24 : -0.28),
      (variation(id, "look") - 0.5) * 0.38,
      reach * a.hand * 0.075,
    );
    head.updateMatrix();
    head.matrix.premultiply(model.matrix);
    function detail(
      tone: string,
      x: number,
      y: number,
      z: number,
      rx: number,
      ry: number,
      rz: number,
      pitch = 0,
      roll = 0,
    ) {
      shape(sphere, tone, x, y, z, rx, ry, rz, pitch, roll, head.matrix);
    }
    detail(face, 0, 0, 0, 0.368, 0.363, 0.346);
    detail(face, 0, -0.052, 0.337, 0.047, 0.043, 0.042);
    for (const side of [-1, 1]) {
      detail(face, side * 0.352, -0.015, -0.012, 0.066, 0.081, 0.052);
      detail("#2a2020", side * 0.132, -0.026, 0.32, 0.026, 0.04, 0.016);
      detail(locks, side * 0.134, 0.055, 0.311, 0.053, 0.015, 0.019, 0, -side * 0.09);
    }
    if (variation(id, "glasses") < 0.3) {
      for (const side of [-1, 1]) {
        detail("#3c2d29", side * 0.137, -0.027, 0.321, 0.121, 0.094, 0.023);
        detail(face, side * 0.137, -0.027, 0.34, 0.095, 0.071, 0.016);
        detail("#2a2020", side * 0.132, -0.026, 0.355, 0.026, 0.04, 0.016);
      }
      detail("#3c2d29", 0, 0, 0.35, 0.065, 0.015, 0.014);
    }
    shape(cap, locks, 0, 0.036, -0.026, 0.395, 0.376, 0.37, -0.37, 0, head.matrix);
    detail(locks, 0, 0.015, -0.182, 0.347, 0.26, 0.219);
    if (style < 0.26) {
      detail(locks, 0, 0.328, -0.223, 0.194, 0.182, 0.187);
      detail(locks, -0.12, 0.228, 0.19, 0.192, 0.091, 0.121, 0, 0.35);
    } else if (style < 0.55) {
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        detail(
          locks,
          Math.sin(angle) * 0.266,
          0.172 + Math.cos(angle) * 0.058,
          Math.cos(angle) * 0.259,
          0.142,
          0.15,
          0.136,
        );
      }
    } else {
      detail(locks, -0.079, 0.244, 0.169, 0.273, 0.139, 0.171, 0, 0.24);
      detail(locks, 0.168, 0.221, 0.134, 0.16, 0.13, 0.169, 0, -0.45);
    }
    for (const side of [-1, 1]) {
      const shoulder = { x: side * 0.298, y: 0.094, z: shift };
      const palm = wrist(a, t, side);
      const raise = cheer * (nod ? 0.15 : side === a.hand ? 1 : 0.56);
      palm.y += raise * 0.62;
      palm.z -= raise * 0.31;
      palm.x += raise * side * 0.18;
      touch.set(palm.x, palm.y, palm.z).applyMatrix4(model.matrix);
      if (touch.y < 0.35) shadow(touch.x, touch.z, a.scale * (1 - touch.y));
      const elbow = {
        x: side * (0.497 - 0.12 * reach),
        y: 0.046 + raise * 0.25 + reach * 0.069,
        z: (palm.z + shift) * 0.48,
      };
      segment(shirt, shoulder, elbow, 0.14);
      segment(shirt, elbow, palm, 0.116);
      shape(
        sphere,
        "#fff2de",
        palm.x * 0.86 + elbow.x * 0.14,
        palm.y * 0.86 + elbow.y * 0.14,
        palm.z * 0.86 + elbow.z * 0.14,
        0.111,
        0.102,
        0.045,
      );
      shape(sphere, face, palm.x, palm.y, palm.z, 0.107, 0.093, 0.124);
      shape(sphere, face, palm.x - side * 0.08, palm.y + 0.043, palm.z + 0.03, 0.057, 0.049, 0.055);
    }
  }
  return {
    root,
    draw,
    begin() {
      for (const mesh of batches) mesh.count = 0;
    },
    finish() {
      for (const mesh of batches) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      for (const mesh of batches) {
        mesh.dispose();
        mesh.geometry.dispose();
      }
      material.dispose();
    },
  };
}
