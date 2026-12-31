import { PerspectiveCamera, Vector3, type Group } from "three";
import { tableSize, type PublicSeat } from "../layout.ts";
import { type Anchor } from "./motion.ts";
import { followSize, type revealPose } from "./reveal.ts";

type Pose = ReturnType<typeof revealPose>;

// The camera and HTML use the same frame, including while the footer changes
// height. Avoid any synchronous DOM measurements inside the drawing loop.
export function projection() {
  const fit = followSize(0, 0);
  const point = new Vector3();
  const edge = new Vector3();
  let issue: HTMLElement | null = null;
  let nodes = new Map<string, HTMLElement>();
  function bind(canvas: HTMLCanvasElement) {
    const root = canvas.closest("[data-scene]");
    issue = root?.querySelector<HTMLElement>("#issue-details") ?? null;
    nodes = new Map(
      Array.from(root?.querySelectorAll<HTMLElement>("[data-seat]") ?? [], (node) => [
        node.dataset.seat!,
        node,
      ]),
    );
  }
  function frame(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    pose: Pose,
    now: number,
    animate: boolean,
    stamp = 0,
  ) {
    const targetHeight = Math.max(280, height - pose.reserve);
    const size = fit(width, targetHeight, now, animate && !pose.reserve);
    const distance = 26;
    // A taller results footer can remove an entire row of vertical space.
    // Never interpolate through a frame that crops the nearest chair.
    const safeHeight = Math.min(size.height, height);
    const elevation = 19 + 0.32 * pose.lean;
    camera.position.set(0, elevation, Math.sqrt(distance ** 2 - elevation ** 2));
    camera.lookAt(0, 0, 0.35 - 0.1 * pose.lean);
    camera.fov =
      (2 * Math.atan(height / (2 * tableSize(width, safeHeight) * distance)) * 180) / Math.PI;
    camera.zoom = pose.zoom;
    // Anchor the miniature set to the top of the available space. As
    // the real footer replaces the allowance the same points stay put.
    camera.setViewOffset(width, height, 0, (height - safeHeight) / 2, width, height);
    camera.updateMatrixWorld();
    // Follow the center of the felt as the camera makes room for the results.
    if (issue) {
      point.set(0, 0, 0).project(camera);
      const unit = tableSize(width, safeHeight);
      const dense = nodes.size > 12;
      issue.style.setProperty("--felt-center", height * 0.5 * (1 - point.y) + "px");
      issue.style.setProperty("--felt-width", unit * (dense ? 2.9 : 3.8) + "px");
      issue.style.setProperty("--felt-height", unit * (nodes.size > 6 ? 1.14 : 1.48) + "px");
      issue.style.setProperty("--issue-opacity", String(1 - stamp));
    }
    return size.moving;
  }
  function project(
    camera: PerspectiveCamera,
    seat: PublicSeat,
    a: Anchor,
    card: Group,
    turn: number,
    emphasis: number,
    width: number,
    height: number,
  ) {
    const style = nodes.get(seat.id)?.style;
    if (!style) return;
    const dense = seat.places > 10;
    const top = dense ? 1.15 + (seat.slot % 2) * 0.15 : 1.62;
    const front = a.startZ > 2.646;
    point
      .set(a.startX, top - (front ? (seat.places > 12 ? 0.4 : 0.2) : 0), a.startZ)
      .project(camera);
    // Spread pills along the rail, especially where perspective compresses
    // the back row. Keep their outside edges within the shared stage.
    const spread = dense ? 1.125 : 1.075;
    const halfName = Math.min(dense ? 44 : 75, height * (dense ? 0.077 : 0.138));
    const x = width * 0.5 * (1 + point.x * spread);
    style.setProperty("--namex", Math.max(halfName, Math.min(width - halfName, x)) + "px");
    style.setProperty("--name-width", 2 * halfName + "px");
    style.setProperty("--namey", Math.max(dense ? 12 : 16, height * 0.5 * (1 - point.y)) + "px");
    // Project the white side of the stock. The horizontal basis reverses as
    // the card turns, so only print on its outward-facing half.
    point.set(0, -0.03, 0).applyMatrix4(card.matrix).project(camera);
    edge.set(-0.32, -0.03, 0).applyMatrix4(card.matrix).project(camera);
    style.setProperty("--cardx", width * 0.5 * (1 + point.x) + "px");
    style.setProperty("--cardy", height * 0.5 * (1 - point.y) + "px");
    if (seat.value === null) {
      style.setProperty("--print", "0");
      return;
    }
    const dx = (edge.x - point.x) * width;
    const dy = (point.y - edge.y) * height;
    // Use both projected axes for shear as well as rotation. The width
    // denominator stays positive as the stock crosses its edge-on pose.
    const w = Math.max(
      1,
      (card.scale.x * 0.32 * camera.projectionMatrix.elements[0]! * width) /
        -edge.copy(card.position).applyMatrix4(camera.matrixWorldInverse).z,
    );
    edge.set(0, -0.03, 0.5).applyMatrix4(card.matrix).project(camera);
    const h = Math.max(1, (point.y - edge.y) * height);
    // Keep the text layout on whole pixels. Apply fractional movement,
    // scale and perspective to the entire face in the same transform.
    const boxWidth = Math.round(w);
    const boxHeight = Math.round(h);
    const skew = ((edge.x - point.x) * width) / boxHeight;
    style.setProperty("--print", turn > 0.5 ? "1" : "0");
    style.setProperty("--emphasis", emphasis * 2 + "px");
    style.setProperty(
      "--plane",
      "matrix(" + [dx / boxWidth, dy / boxWidth, skew, h / boxHeight, 0, 0].join(",") + ")",
    );
    style.setProperty("--stock-width", boxWidth + "px");
    style.setProperty("--stock-height", boxHeight + "px");
  }
  return { bind, frame, project };
}

// At half turn, a card's plane should contain the eye of the camera.
// Without this small yaw, one side of the table shows a sliver of the
// back while the other has already exposed the front.
export function edgeYaw(x: number, z: number, cameraZ: number, turn: number) {
  return Math.atan2(-x, cameraZ - z) * Math.sin(Math.PI * turn);
}
