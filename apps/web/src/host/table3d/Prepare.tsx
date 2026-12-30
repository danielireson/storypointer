import { useThree, useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect } from "react";
export type Quality = "starting" | "full" | "slow";

// Taking over rendering only during preparation lets the existing HTML
// table serve live votes while the driver compiles the first programs.
export function Prepare({
  setQuality,
  fail,
  start,
}: {
  setQuality: (q: Quality) => void;
  fail: () => void;
  start: number;
}) {
  const { gl, camera, scene, size } = useThree();
  useFrame(() => {}, 1);
  useLayoutEffect(() => {
    const root = gl.domElement.closest<HTMLElement>("[data-canvas]");
    if (!root) return;
    // Resizing a buffer can synchronously wait for all pending programs.
    // Keep the hidden canvas stable even if the host footer changes.
    root.style.width = size.width + "px";
    root.style.height = size.height + "px";
    return () => {
      root.style.removeProperty("width");
      root.style.removeProperty("height");
    };
  }, [gl, size.width, size.height]);
  useEffect(() => {
    let cancelled = false;
    const context = gl.getContext() as WebGL2RenderingContext;
    let fence: WebGLSync | null = null;
    let timer: number | undefined;
    const deadline = window.setTimeout(fail, 90000);
    function ready() {
      if (cancelled) return;
      if (fence) {
        const status = context.clientWaitSync(fence, 0, 0);
        if (status === context.TIMEOUT_EXPIRED) {
          timer = window.setTimeout(ready, 32);
          return;
        }
        if (status === context.WAIT_FAILED) return fail();
      }
      clearTimeout(deadline);
      setQuality(performance.now() - start > 150 ? "slow" : "full");
    }
    const prepare = async () => {
      try {
        await gl.compileAsync(scene, camera);
        if (cancelled) return;
        // Without parallel shader compilation Three resolves after one
        // timer tick. Poll a GPU fence without blocking the socket thread.
        if (!gl.extensions.has("KHR_parallel_shader_compile")) {
          fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
          if (!fence) return fail();
          context.flush();
        }
        ready();
      } catch {
        if (!cancelled) fail();
      }
    };
    void prepare();
    return () => {
      cancelled = true;
      clearTimeout(deadline);
      clearTimeout(timer);
      if (fence) context.deleteSync(fence);
    };
  }, [gl, camera, scene, setQuality, fail, start]);
  return null;
}
