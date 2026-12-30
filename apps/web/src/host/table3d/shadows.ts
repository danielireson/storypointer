import {
  Color,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  type Vector3,
} from "three";
import { shade } from "./materials.ts";
import type { Anchor } from "./motion.ts";

// Cheap baked-style contact shading for the reduced quality path too.
// All shadows sit on their own receiving surface in world coordinates.
export function contacts() {
  const map = shade();
  const geometry = new PlaneGeometry(1, 1);
  const root = new Group();
  const shadow = new Object3D();
  function layer(capacity: number, opacity: number, color: string) {
    const material = new MeshBasicMaterial({
      map,
      transparent: true,
      opacity,
      depthWrite: false,
      color: new Color(color),
    });
    const mesh = new InstancedMesh(geometry, material, capacity);
    mesh.frustumCulled = false;
    mesh.count = 0;
    root.add(mesh);
    return mesh;
  }
  const floor = layer(20, 0.24, "#523225");
  const card = layer(20, 0.33, "#092c1d");
  const hands = layer(40, 0.16, "#452714");
  function add(
    mesh: typeof floor,
    x: number,
    y: number,
    z: number,
    width: number,
    depth: number,
    yaw = 0,
  ) {
    shadow.position.set(x, y, z);
    shadow.rotation.set(-Math.PI / 2, yaw, 0, "YXZ");
    shadow.scale.set(width, depth, 1);
    shadow.updateMatrix();
    mesh.setMatrixAt(mesh.count++, shadow.matrix);
  }
  const layers = [floor, card, hands];
  return {
    root,
    begin(height: number) {
      card.material.opacity = 0.3 / (1 + height * 2);
      for (const l of layers) l.count = 0;
    },
    seat(a: Anchor) {
      const k = a.scale;
      add(floor, a.startX + 0.06, -0.905, a.startZ + 0.065, 2.01 * k, 1.7 * k, a.yaw);
    },
    hand(x: number, z: number, scale: number) {
      add(hands, x, 0.071, z, 0.6 * scale, 0.58 * scale);
    },
    stock(p: Vector3, k: number, yaw: number) {
      if (k === 0) return;
      const spread = 1 + Math.min(0.65, p.y) * 0.75;
      add(
        card,
        p.x + p.y * 0.24,
        0.008,
        p.z + p.y * 0.18,
        1.03 * k * spread,
        1.46 * k * spread,
        yaw,
      );
    },
    finish() {
      for (const l of layers) l.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      for (const l of layers) {
        l.material.dispose();
        l.dispose();
      }
      geometry.dispose();
      map.dispose();
    },
  };
}
