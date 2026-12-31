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
const porcelain = "#ffebcf";

// A batch per shape keeps draw calls independent of the number of seats.
export function figures(shadow: (x: number, z: number, k: number) => void, lite: boolean) {
  const root = new Group();
  const material = new MeshLambertMaterial();
  const sphere = new InstancedMesh(
    new SphereGeometry(1, lite ? 14 : 20, lite ? 10 : 14),
    material,
    20 * 16,
  );
  const rounded = new InstancedMesh(new RoundedBoxGeometry(2, 2, 2, 2, 0.63), material, 20 * 6);
  // Spend extra segments on the large, unobstructed silhouette of each hood.
  const headParts = new InstancedMesh(
    new SphereGeometry(1, lite ? 28 : 40, lite ? 18 : 28),
    material,
    20 * 2,
  );
  const batches = [sphere, rounded, headParts];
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
    const shirt = shirts[Math.floor(variation(id, "shirt") * shirts.length)]!;
    const crown = 0.375 + variation(id, "shape") * 0.047;
    const reach = reachAt(t);
    const shift = reach * 0.11 + lean * 0.1;
    model.position.set(a.startX, 0, a.startZ);
    model.rotation.y = a.yaw;
    model.scale.setScalar(a.scale);
    model.updateMatrix();
    // Layered bentwood chair and turned feet
    shape(rounded, "#ae7751", 0, -0.615, -0.035, 0.485, 0.082, 0.445);
    shape(rounded, "#d7ac7e", 0, -0.17, -0.426, 0.475, 0.415, 0.082, -0.13);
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
    const nod = variation(id, "cheer") < 0.38;
    // Keep the face and hood on the same pivot throughout the deal.
    head.position.set(0, 0.561 + cheer * 0.037, shift + 0.038);
    head.rotation.set(
      -0.22 + lean * 0.21 + reach * 0.18 + nodIn * 0.25 + cheer * (nod ? 0.24 : -0.28),
      (variation(id, "look") - 0.5) * 0.38,
      reach * a.hand * 0.075,
    );
    head.updateMatrix();
    head.matrix.premultiply(model.matrix);
    shape(headParts, shirt, 0, 0, 0, 0.408, crown, 0.37, 0, 0, head.matrix);
    shape(headParts, porcelain, 0, -0.008, 0.246, 0.329, 0.258, 0.157, 0, 0, head.matrix);
    for (const side of [-1, 1]) {
      shape(sphere, "#292b31", side * 0.117, 0.01, 0.39, 0.033, 0.052, 0.022, 0, 0, head.matrix);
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
      shape(sphere, porcelain, palm.x, palm.y, palm.z, 0.114, 0.103, 0.127);
      shape(
        sphere,
        porcelain,
        palm.x - side * 0.08,
        palm.y + 0.043,
        palm.z + 0.03,
        0.057,
        0.049,
        0.055,
      );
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
