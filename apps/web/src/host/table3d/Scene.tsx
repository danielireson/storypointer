import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useState, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  DoubleSide,
  Group,
  PlaneGeometry,
  RingGeometry,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PerspectiveCamera,
  SRGBColorSpace,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { figures } from "./figures.ts";
import { anchor, createDirector, deal, smooth, type PublicFrame } from "./motion.ts";
import { projection } from "./projection.ts";
import { revealPose } from "./reveal.ts";
type Props = PublicFrame & {
  deadline: number | null;
  sync: { current: number };
  high: string | null;
  low: string | null;
  onFailure: () => void;
  onReady: () => void;
};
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
function Ensemble({ frame, reduced }: { frame: Props; reduced: boolean }) {
  const cast = useMemo(figures, []);
  const director = useMemo(createDirector, []);
  const geometry = useMemo(cardResources, []);
  const hands = useRef(new Map<string, Group>());
  const { gl, size, camera, invalidate } = useThree();
  const view = useMemo(projection, []);
  useLayoutEffect(() => {
    view.bind(gl.domElement);
    gl.domElement
      .closest("[data-scene]")
      ?.setAttribute("data-framed", String(Math.round(size.width)));
    invalidate();
  }, [gl, view, size, frame.seats, invalidate]);
  const actors = useMemo(
    () => frame.seats.map((seat) => ({ seat, a: anchor(seat, frame.round) })),
    [frame.seats, frame.round],
  );
  useEffect(
    () => () => {
      cast.dispose();
      for (const item of Object.values(geometry)) item.dispose();
    },
    [cast, geometry],
  );
  useLayoutEffect(() => {
    const snap = () => {
      director.update(frame, performance.now(), true);
      invalidate();
    };
    director.update(frame, performance.now(), reduced || document.hidden);
    invalidate();
    document.addEventListener("visibilitychange", snap);
    return () => document.removeEventListener("visibilitychange", snap);
  }, [director, frame, reduced, invalidate]);
  useFrame(() => {
    const now = performance.now();
    if (!(camera instanceof PerspectiveCamera)) return;
    const remaining =
      frame.deadline === null ? null : frame.deadline + frame.sync.current - Date.now();
    const pose = revealPose(remaining, director.flipAge(now), frame.revealed, reduced);
    const resize = view.frame(camera, size.width, size.height, pose, now, !reduced);

    cast.begin();
    for (const { seat, a } of actors) {
      const t = director.elapsed(seat, now);
      cast.draw(a, seat.id, t, pose.lean);
      const card = hands.current.get(seat.id)!;
      card.visible = t > 0;

      const path = deal(a, t);
      const turn = seat.value === null ? 0 : pose.turn;
      const lift = pose.lift * smooth(t / 620);
      const high = seat.value !== null && (seat.value === frame.high || seat.value === frame.low);
      const sin = Math.sin(a.yaw),
        cos = Math.cos(a.yaw);
      card.position.set(
        a.startX + cos * path.x + sin * path.z,
        path.y +
          (frame.revealed ? pose.height * smooth(t / 620) : lift * 0.14) +
          (high ? 0.12 * pose.emphasis : 0),
        a.startZ - sin * path.x + cos * path.z,
      );
      card.rotation.set(0, path.yaw * (1 - turn) * (1 - lift), path.roll + turn * Math.PI, "YXZ");
      card.scale.setScalar(path.size * a.cardScale);
      view.project(camera, seat, a, card, turn, size.width, size.height);
    }
    cast.finish();
    if (director.active(now) || pose.moving || resize) invalidate();
  });
  return (
    <>
      <primitive object={cast.root} />
      {actors.map(({ seat }) => (
        <group
          key={seat.id}
          ref={(node) => {
            if (node) hands.current.set(seat.id, node);
            else hands.current.delete(seat.id);
          }}
        >
          <mesh castShadow geometry={geometry.front} material={geometry.white} />
          <mesh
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
      ))}
    </>
  );
}
function Stage(props: Props & { lite: boolean; slow: boolean; reduceQuality: () => void }) {
  const { gl } = useThree();
  const { seats, onFailure, onReady } = props;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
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
      <Ensemble frame={props} reduced={reduced} />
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
    a.instance === b.instance &&
    a.online === b.online &&
    a.round === b.round &&
    a.deadline === b.deadline &&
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
