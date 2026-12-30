import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useState, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  DoubleSide,
  Group,
  InstancedMesh,
  Color,
  Object3D,
  Mesh,
  PlaneGeometry,
  RingGeometry,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PerspectiveCamera,
  SRGBColorSpace,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { cardRadius, position, tableSize, type PublicSeat } from "../layout.ts";
type Props = {
  seats: PublicSeat[];
  high: string | null;
  low: string | null;
  round: number;
  revealed: boolean;
  onFailure: () => void;
  onReady: () => void;
};
const colours = ["#367a63", "#b27a62", "#5d7796", "#a98399", "#818766", "#467d88"];
const skins = ["#c9926c", "#704732", "#f3c699", "#9b6346", "#e4ae84"];
function grain() {
  const el = document.createElement("canvas");
  el.width = el.height = 512;
  const ctx = el.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y++) {
    ctx.strokeStyle = `rgba(127,88,43,${(Math.sin(y * 27.1) + 1) * 0.075})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(90, y + 8, 310, y - 9, 512, y + Math.cos(y / 27) * 6);
    ctx.stroke();
  }
  const texture = new CanvasTexture(el);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
function Surface({ lite }: { lite: boolean }) {
  const wood = useMemo(grain, []);
  useEffect(() => () => wood.dispose(), [wood]);
  return (
    <group>
      <mesh position={[0, -0.23, 0]} scale={[4.8, 1, 3.28]} castShadow receiveShadow>
        <cylinderGeometry args={[1, 0.986, 0.36, 128]} />
        <meshLambertMaterial color="#dfcbb0" map={wood} />
      </mesh>
      <mesh scale={[4.76, 3.25, 1]} position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.956, 0.047, 16, 128]} />
        <meshLambertMaterial map={wood} color="#dfd1bc" />
      </mesh>
      <mesh scale={[4.48, 1, 3.06]} position={[0, -0.055, 0]} receiveShadow>
        <cylinderGeometry args={[1, 1, 0.11, 128]} />
        <meshLambertMaterial color="#d7e8dd" />
      </mesh>
      <mesh scale={[4.08, 2.77, 1]} position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.996, 1, 128]} />
        <meshBasicMaterial color="#99b5a2" />
      </mesh>
      {lite ? (
        <mesh position={[0.1, -0.89, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[4.95, 3.44, 1]}>
          <circleGeometry args={[1, 96]} />
          <meshBasicMaterial color="#64462a" transparent opacity={0.08} />
        </mesh>
      ) : (
        <mesh position={[0, -0.9, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[60, 60]} />
          <shadowMaterial transparent opacity={0.085} />
        </mesh>
      )}
    </group>
  );
}
function Players({ seats }: { seats: PublicSeat[] }) {
  const body = useMemo(() => new RoundedBoxGeometry(0.8, 0.97, 0.64, 2, 0.26), []);
  const shirts = useRef<InstancedMesh>(null),
    heads = useRef<InstancedMesh>(null),
    hair = useRef<InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => () => body.dispose(), [body]);
  useLayoutEffect(() => {
    const parts = [shirts.current!, heads.current!, hair.current!];
    const obj = new Object3D();
    const color = new Color();
    const scale = (seats[0]?.places ?? 0) > 10 ? 0.74 : 1;
    for (const mesh of parts) mesh.count = seats.length;
    seats.forEach((seat, i) => {
      const { x, y } = position(seat.slot, seat.places);
      const seed = parseInt(seat.id.slice(0, 6), 16);
      const palette = [
        colours[seed % colours.length]!,
        skins[seed % skins.length]!,
        seed % 3 ? "#47392f" : "#302b27",
      ];
      obj.scale.setScalar(scale);
      parts.forEach((mesh, j) => {
        obj.position.set(5.34 * x, [-0.29, 0.44, 0.49][j]! * scale, 3.78 * y);
        obj.rotation.set(j === 2 ? -0.32 : 0, Math.atan2(x, y), 0, "YXZ");
        obj.updateMatrix();
        mesh.setMatrixAt(i, obj.matrix);
        mesh.setColorAt(i, color.set(palette[j]!));
      });
    });
    for (const mesh of parts) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
    invalidate();
  }, [seats, invalidate]);
  return (
    <>
      <instancedMesh ref={shirts} args={[body, undefined, 20]} castShadow>
        <meshLambertMaterial />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, 20]} castShadow>
        <sphereGeometry args={[0.32, 18, 12]} />
        <meshLambertMaterial />
      </instancedMesh>
      <instancedMesh ref={hair} args={[undefined, undefined, 20]}>
        <sphereGeometry args={[0.331, 18, 10, 0, Math.PI * 2, 0, 1.31]} />
        <meshLambertMaterial />
      </instancedMesh>
    </>
  );
}
function cardResources() {
  return {
    front: new RoundedBoxGeometry(0.64, 0.055, 1, 2, 0.027),
    back: new PlaneGeometry(0.56, 0.92),
    mark: new RingGeometry(0.09, 0.13, 4),
    white: new MeshLambertMaterial({ color: "#ffffff" }),
    green: new MeshLambertMaterial({ color: "#1b4d35", side: DoubleSide }),
    ivory: new MeshBasicMaterial({ color: "#f9f7ed" }),
  };
}
function cardPosition(index: number, count: number) {
  const { x, y } = position(index, count);
  const radius = cardRadius(index, count);
  return {
    left: x * radius * (count > 12 ? 3.55 : 3.04),
    depth: y * radius * (count > 12 ? 2.45 : count > 10 ? 2.22 : 2.04),
  };
}
function Card({
  seat,
  i,
  n,
  extreme,
  reduced,
  geometry,
}: {
  seat: PublicSeat;
  i: number;
  n: number;
  extreme: boolean;
  reduced: boolean;
  geometry: ReturnType<typeof cardResources>;
}) {
  const group = useRef<Group>(null);
  const back = useRef<Mesh>(null);
  const { x, y } = position(i, n);
  const { left, depth } = cardPosition(i, n);
  const { invalidate } = useThree();
  const face = seat.value !== null;
  const dealStart = useRef(face ? -Infinity : performance.now());
  const flipStart = useRef<number | null>(face ? -Infinity : null);
  useLayoutEffect(() => {
    if (face && flipStart.current === null) flipStart.current = performance.now();
    invalidate();
  }, [face, reduced, invalidate]);
  useFrame(() => {
    if (!group.current || !back.current) return;
    const now = performance.now();
    const p = {
      deal: reduced ? 1 : Math.min(1, (now - dealStart.current) / 240),
      flip: face ? (reduced ? 1 : Math.min(1, (now - (flipStart.current ?? now)) / 420)) : 0,
    };
    const away = (1 - p.deal) ** 2;
    group.current.position.set(
      left + x * away,
      0.055 + away * 0.25 + Math.sin(Math.PI * p.flip) * 0.63 + (extreme ? 0.12 : 0),
      depth + y * away * 0.74,
    );
    group.current.rotation.z = p.flip * Math.PI;
    back.current.visible = p.flip < 0.5;
    if (p.deal < 1 || (face && p.flip < 1)) invalidate();
  });
  return (
    <group ref={group} scale={n > 15 ? 0.59 : n > 10 ? 0.72 : 1}>
      <mesh castShadow geometry={geometry.front} material={geometry.white} />
      <mesh
        ref={back}
        position={[0, 0.032, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={geometry.back}
        material={geometry.green}
      />
      <mesh
        position={[0, 0.036, 0]}
        rotation={[-Math.PI / 2, 0, Math.PI / 4]}
        geometry={geometry.mark}
        material={geometry.ivory}
      />
    </group>
  );
}
function Stage(props: Props & { lite: boolean; slow: boolean; reduceQuality: () => void }) {
  const { gl, camera, size, invalidate } = useThree();
  const { seats, revealed, onFailure, onReady } = props;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const geometry = useMemo(cardResources, []);
  useEffect(
    () => () => {
      for (const asset of Object.values(geometry)) asset.dispose();
    },
    [geometry],
  );
  // Measure work inside a demand frame, excluding idle time between draws.
  // A busy WebGL driver can block the main thread and delay socket events.
  const stalled = useRef(-Infinity);
  useFrame(() => {
    if (document.hidden) return;
    const start = performance.now();
    queueMicrotask(() => {
      if (document.hidden || !gl.domElement.isConnected) return;
      const end = performance.now();
      const cost = end - start;
      if (!props.slow) {
        if (cost > 150) props.reduceQuality();
      } else if (cost > 1000 && seats.length) {
        if (cost > 3000 || end - stalled.current < 30000) onFailure();
        stalled.current = end;
      }
    });
  });
  // Also catch delayed presentation at startup. Keep text at native resolution.
  useEffect(() => {
    if (props.lite) return;
    const start = performance.now();
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (performance.now() - start > 150) props.reduceQuality();
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [props.lite, props.reduceQuality]);
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", onFailure);
    onReady();
    return () => canvas.removeEventListener("webglcontextlost", onFailure);
  }, [gl, onReady, onFailure]);
  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const { width, height } = size;
    const distance = 26;
    camera.position.set(0, 19, Math.sqrt(distance ** 2 - 19 ** 2));
    camera.lookAt(0, 0, 0.35);
    camera.fov =
      (2 * Math.atan(height / (2 * tableSize(width, height) * distance)) * 180) / Math.PI;
    camera.zoom = revealed && !reduced ? 1.025 : 1;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const root = gl.domElement.closest("[data-scene]");
    root?.setAttribute("data-framed", String(Math.round(width)));
    const point = new Vector3();
    seats.forEach((s) => {
      const node = root?.querySelector<HTMLElement>(`[data-seat="${s.id}"]`);
      if (!node) return;
      const { x, y } = position(s.slot, s.places);
      function anchor(prefix: string, a: number, b: number, c: number) {
        point.set(a, b, c).project(camera);
        node?.style.setProperty("--" + prefix + "x", 50 * (1 + point.x) + "%");
        node?.style.setProperty("--" + prefix + "y", 50 * (1 - point.y) + "%");
      }
      const height = s.places > 10 ? 0.96 + (s.slot % 2) * 0.15 : 1.24;
      const front = y > 0.7;
      anchor("name", 5.34 * x, front ? height - (s.places > 12 ? 0.33 : 0.16) : height, 3.78 * y);
      const extreme = s.value && (s.value === props.high || s.value === props.low);
      const { left, depth } = cardPosition(s.slot, s.places);
      anchor("card", left, extreme ? 0.2 : 0.075, depth);
    });
    invalidate();
  }, [camera, size, gl, seats, revealed, reduced, props.high, props.low, invalidate]);
  return (
    <>
      <hemisphereLight intensity={1.75} color="#fffcf4" groundColor="#f7eee0" />
      <directionalLight
        position={[-4, 10, 4]}
        intensity={1.7}
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-bias={-0.0005}
      />
      <Surface lite={props.lite} />
      <Players seats={seats} />
      {seats.map((seat) =>
        seat.voted ? (
          <Card
            key={seat.id + props.round}
            geometry={geometry}
            seat={seat}
            i={seat.slot}
            n={seat.places}
            reduced={reduced}
            extreme={!!seat.value && (seat.value === props.high || seat.value === props.low)}
          />
        ) : null,
      )}
    </>
  );
}
function Scene(props: Props) {
  const [slow, setSlow] = useState(false);
  const reduceQuality = useMemo(() => () => setSlow(true), []);
  const [motion] = useState(() => matchMedia("(prefers-reduced-motion: reduce)"));
  const [reduced, reduce] = useState(motion.matches);
  useEffect(() => {
    const update = () => reduce(motion.matches);
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, [motion]);
  const lite = slow || props.seats.length > 10 || reduced;
  return (
    <Canvas
      aria-hidden="true"
      resize={{ debounce: 0 }}
      frameloop="demand"
      shadows={lite ? false : "percentage"}
      dpr={slow ? 0.7 : lite ? 1 : [1, 1.5]}
      gl={{ alpha: true, antialias: true }}
    >
      <Stage {...props} lite={lite} slow={slow} reduceQuality={reduceQuality} />
    </Canvas>
  );
}

// Avoid re-rendering the canvas for unrelated queue, timer or cosmetic updates.
export default memo(
  Scene,
  (a, b) =>
    a.round === b.round &&
    a.revealed === b.revealed &&
    a.high === b.high &&
    a.low === b.low &&
    a.seats.length === b.seats.length &&
    a.seats.every((seat, i) => {
      const next = b.seats[i]!;
      return (
        seat.slot === next.slot &&
        seat.places === next.places &&
        seat.id === next.id &&
        seat.voted === next.voted &&
        seat.value === next.value
      );
    }),
);
