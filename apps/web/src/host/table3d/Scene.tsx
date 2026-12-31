import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useState, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  Group,
  InstancedMesh,
  type Mesh,
  type RingGeometry,
  type MeshBasicMaterial,
  PlaneGeometry,
  MeshLambertMaterial,
  MeshPhongMaterial,
  PerspectiveCamera,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Prepare, type Quality } from "./Prepare.tsx";
import { contacts } from "./shadows.ts";
import { Surface } from "./Surface.tsx";
import { cardPrint, sheen, imprint } from "./materials.ts";
import { figures } from "./figures.ts";
import { anchor, createDirector, deal, smooth, type PublicFrame } from "./motion.ts";
import { projection, edgeYaw } from "./projection.ts";
import { revealPose, celebration, impression } from "./reveal.ts";
type Props = PublicFrame & {
  consensus: boolean;
  deadline: number | null;
  sync: { current: number };
  high: string | null;
  low: string | null;
  onFailure: () => void;
  onReady: (ready: boolean) => void;
};
function cardResources() {
  const map = cardPrint(),
    glint = sheen();
  return {
    front: new RoundedBoxGeometry(0.64, 0.055, 1, 2, 0.027),
    back: new PlaneGeometry(0.595, 0.955).rotateX(-Math.PI / 2).translate(0, 0.032, 0),
    map,
    glint,
    white: new MeshPhongMaterial({
      color: "#fff9ea",
      emissive: "#908575",
      specular: "#fff5df",
      shininess: 28,
    }),
    green: new MeshLambertMaterial({ map, emissiveMap: glint, emissive: "#a8997c" }),
  };
}
function Ensemble({ frame, reduced, lite }: { frame: Props; reduced: boolean; lite: boolean }) {
  const pulse = useRef<Mesh<RingGeometry, MeshBasicMaterial>>(null);
  const shadows = useMemo(contacts, []);
  const cast = useMemo(() => figures(shadows.hand, lite), [shadows, lite]);
  const director = useMemo(createDirector, []);
  const geometry = useMemo(cardResources, []);
  const card = useMemo(() => new Group(), []);
  const stocks = useRef<InstancedMesh>(null),
    backs = useRef<InstancedMesh>(null);
  const { gl, size, camera, invalidate } = useThree();
  const view = useMemo(projection, []);
  const stamp = useRef<Mesh<PlaneGeometry, MeshBasicMaterial>>(null);
  const ink = useMemo(
    () => (frame.accepted == null ? null : imprint(frame.accepted)),
    [frame.accepted],
  );
  useEffect(() => () => ink?.dispose(), [ink]);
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
  useEffect(() => () => cast.dispose(), [cast]);
  useEffect(
    () => () => {
      shadows.dispose();
      for (const item of Object.values(geometry)) item.dispose();
    },
    [geometry, shadows],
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
    const agreement = celebration(director.flipAge(now), frame.consensus && !reduced);
    const ring = pulse.current!;
    ring.visible = agreement.light > 0;
    ring.scale.set(4.45 * agreement.radius, 3.04 * agreement.radius, 1);
    ring.material.opacity = agreement.light;
    const mark = impression(director.stampAge(now));
    const resize = view.frame(camera, size.width, size.height, pose, now, !reduced, mark.opacity);

    const paper = stocks.current!,
      print = backs.current!;
    paper.count = print.count = 0;
    cast.begin();
    shadows.begin(pose.height);
    geometry.glint.offset.x = frame.revealed ? -0.12 - pose.turn * 2 : 1 - pose.lift * 1.12;
    for (const { seat, a: home } of actors) {
      const arrival = director.arrival(seat.id, now);
      const seatBack = 0.18 * home.scale * (1 - smooth(arrival / 0.6));
      const a =
        seatBack === 0
          ? home
          : {
              ...home,
              startX: home.startX - Math.sin(home.yaw) * seatBack,
              startZ: home.startZ - Math.cos(home.yaw) * seatBack,
              distance: home.distance + seatBack,
            };
      const nodIn = smooth((arrival - 0.24) / 0.33) * (1 - smooth((arrival - 0.57) / 0.43));
      const t = director.elapsed(seat, now);
      shadows.seat(a);
      cast.draw(a, seat.id, t, pose.lean, agreement.cheer, nodIn);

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
      card.rotation.set(
        0,
        path.yaw * (1 - turn) * (1 - lift) +
          edgeYaw(card.position.x, card.position.z, camera.position.z, turn),
        path.roll + turn * Math.PI,
        "YXZ",
      );
      card.scale.setScalar(path.size * a.cardScale);
      card.updateMatrix();
      if (t > 0) {
        shadows.stock(card.position, card.scale.x, card.rotation.y);
        paper.setMatrixAt(paper.count++, card.matrix);
        if (turn < 1) print.setMatrixAt(print.count++, card.matrix);
      }
      view.project(camera, seat, home, card, turn, pose.emphasis, size.width, size.height);
    }
    if (stamp.current) {
      stamp.current.visible = mark.opacity > 0;
      stamp.current.scale.setScalar(mark.scale);
      stamp.current.material.opacity = mark.opacity * 0.75;
    }
    paper.instanceMatrix.needsUpdate = print.instanceMatrix.needsUpdate = true;
    cast.finish();
    shadows.finish();
    const moving = mark.moving || director.active(now) || pose.moving || agreement.moving || resize;
    if (moving) invalidate();
  });
  return (
    <>
      <mesh ref={pulse} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.013, 0]} visible={false}>
        <ringGeometry args={[0.975, 1, 128]} />
        <meshBasicMaterial transparent color="#fffbce" depthWrite={false} />
      </mesh>
      {ink && (
        <mesh ref={stamp} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]} visible={false}>
          <planeGeometry args={[1.45, 1.45]} />
          <meshBasicMaterial transparent map={ink} depthWrite={false} />
        </mesh>
      )}
      <primitive object={cast.root} />
      <primitive object={shadows.root} />
      <instancedMesh
        ref={stocks}
        args={[geometry.front, geometry.white, 20]}
        castShadow
        frustumCulled={false}
      />
      <instancedMesh ref={backs} args={[geometry.back, geometry.green, 20]} frustumCulled={false} />
    </>
  );
}
function Stage(
  props: Props & {
    start: number;
    lite: boolean;
    quality: Quality;
    setQuality: (level: Quality) => void;
  },
) {
  const { gl } = useThree();
  const { seats, onFailure, onReady } = props;
  const preparing = props.quality === "starting";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Measure work inside a demand frame, excluding idle time between draws.
  // A busy WebGL driver can block the main thread and delay socket events.
  const drawn = useRef(false);
  const stalled = useRef(-Infinity);
  useFrame(() => {
    if (preparing) return;
    // Fiber draws after useFrame callbacks. Reveal the canvas only after that draw.
    if (!drawn.current) {
      drawn.current = true;
      queueMicrotask(() => {
        if (gl.domElement.isConnected) onReady(true);
      });
    }
    if (document.hidden) return;
    const start = performance.now();
    queueMicrotask(() => {
      if (document.hidden || !gl.domElement.isConnected) return;
      const end = performance.now();
      const cost = end - start;
      if (props.quality !== "slow") {
        if (cost > 150) props.setQuality("slow");
      } else if (cost > 1000 && seats.length) {
        if (cost > 3000 || end - stalled.current < 30000) onFailure();
        stalled.current = end;
      }
    });
  });
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", onFailure);
    return () => {
      canvas.removeEventListener("webglcontextlost", onFailure);
      drawn.current = false;
      onReady(false);
    };
  }, [gl, onReady, onFailure]);
  return (
    <>
      {preparing && <Prepare start={props.start} setQuality={props.setQuality} fail={onFailure} />}
      <hemisphereLight intensity={1.48} color="#fffdf8" groundColor="#ffe3c9" />
      <directionalLight
        position={[-5, 9, 4]}
        color="#fff3dd"
        intensity={1.94}
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[3, 4, -6]} intensity={0.67} color="#e8f5ff" />
      <Surface lite={props.lite} />
      <Ensemble frame={props} reduced={reduced || preparing} lite={props.lite} />
    </>
  );
}
function Scene(props: Props) {
  const [start] = useState(() => performance.now());
  const [quality, setQuality] = useState<Quality>("starting");
  const [motion] = useState(() => matchMedia("(prefers-reduced-motion: reduce)"));
  const [reduced, reduce] = useState(motion.matches);
  useEffect(() => {
    const update = () => reduce(motion.matches);
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, [motion]);
  const lite = quality !== "full" || props.seats.length > 10 || reduced;
  return (
    <Canvas
      aria-hidden="true"
      resize={{ debounce: 0 }}
      frameloop="demand"
      shadows={lite ? false : "percentage"}
      dpr={quality !== "full" ? 1 : lite ? 1.25 : 1.5}
      gl={{ alpha: true, antialias: false }}
    >
      <Stage {...props} start={start} lite={lite} quality={quality} setQuality={setQuality} />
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
    a.consensus === b.consensus &&
    a.accepted === b.accepted &&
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
        seat.online === next.online &&
        seat.voted === next.voted &&
        seat.value === next.value
      );
    }),
);
