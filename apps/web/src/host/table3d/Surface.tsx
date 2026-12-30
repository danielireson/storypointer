import { useEffect, useMemo } from "react";
import { Vector2 } from "three";
import { oak, baize, shade } from "./materials.ts";

// A turned lip with a rounded outside edge and a small recess at the cloth.
const profile = [
  [0.97, -0.34],
  [0.984, -0.32],
  [0.987, -0.18],
  [0.995, -0.16],
  [1, -0.12],
  [1, -0.065],
  [0.998, -0.025],
  [0.993, 0.018],
  [0.986, 0.043],
  [0.971, 0.059],
  [0.953, 0.059],
  [0.941, 0.053],
  [0.932, 0.038],
  [0.926, 0.01],
  [0.925, -0.04],
].map(([radius, height]) => new Vector2(radius, height));

export function Surface({ lite }: { lite: boolean }) {
  const maps = useMemo(() => ({ wood: oak(), felt: baize(), shadow: shade() }), []);
  useEffect(
    () => () => {
      for (const texture of Object.values(maps)) texture.dispose();
    },
    [maps],
  );
  return (
    <group>
      <mesh scale={[6.55, 4.7, 1]} position={[0.09, -0.922, 0.12]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1, 48]} />
        <meshBasicMaterial
          map={maps.shadow}
          color="#633e28"
          transparent
          opacity={0.24}
          depthWrite={false}
        />
      </mesh>
      {!lite && (
        <mesh position={[0, -0.91, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[24, 18]} />
          <shadowMaterial transparent opacity={0.095} depthWrite={false} />
        </mesh>
      )}
      <mesh scale={[4.8, 1, 3.28]} receiveShadow>
        <latheGeometry args={[profile, 128]} />
        <meshLambertMaterial map={maps.wood} />
      </mesh>
      {/* The solid underside casts one shadow. The open lathe leaves a thin arc on the floor. */}
      <mesh scale={[4.74, 1, 3.234]} position={[0, -0.18, 0]} castShadow>
        <cylinderGeometry args={[1, 1, 0.038, 128]} />
        <meshLambertMaterial color="#9e653a" />
      </mesh>
      <mesh scale={[4.47, 3.055, 1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1, 128]} />
        {lite ? (
          <meshBasicMaterial map={maps.felt} color="#f8f6f2" />
        ) : (
          <meshLambertMaterial map={maps.felt} />
        )}
      </mesh>
    </group>
  );
}
