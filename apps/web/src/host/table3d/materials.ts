import { CanvasTexture, SRGBColorSpace } from "three";

// Draw once per scene. Mipmaps average the fine weave and printed lines
// when the table is small or shared at a lower resolution.
function texture(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d", { willReadFrequently: true })!);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

export function oak() {
  return texture(1024, 256, (c) => {
    c.fillStyle = "#edc99c";
    c.fillRect(0, 0, 1024, 256);
    for (let y = 0; y < 256; y++) {
      const n = Math.sin(y * 27.1);
      c.strokeStyle = "rgba(124,66,23," + (0.14 + 0.11 * n) + ")";
      c.lineWidth = 0.8 + Math.cos(y * 3) ** 2;
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(200, y + 16 * n, 770, y - 12 * n, 1024, y);
      c.stroke();
    }
  });
}
export function baize() {
  return texture(1024, 1024, (c) => {
    const light = c.createRadialGradient(414, 360, 35, 512, 512, 512);
    light.addColorStop(0, "#d9f5e4");
    light.addColorStop(0.75, "#b3e0cd");
    light.addColorStop(0.945, "#99d0b8");
    light.addColorStop(0.99, "#92baa8");
    light.addColorStop(1, "#688f79");
    c.fillStyle = light;
    c.fillRect(0, 0, 1024, 1024);
    for (let i = -1024; i < 1024; i += 4) {
      c.strokeStyle = "rgba(255,255,255,0.16)";
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i + 1024, 1024);
      c.stroke();
      c.strokeStyle = "rgba(36,84,50,0.09)";
      c.beginPath();
      c.moveTo(i, 1024);
      c.lineTo(i + 1024, 0);
      c.stroke();
    }
    for (const r of [452, 461]) {
      c.lineWidth = r === 452 ? 2.5 : 3.6;
      c.strokeStyle = r === 452 ? "rgba(43,99,74,.42)" : "rgba(255,255,240,.85)";
      c.setLineDash(r === 452 ? [] : [11, 7]);
      c.beginPath();
      c.arc(512, 512, r, 0, 2 * Math.PI);
      c.stroke();
    }
  });
}
export function cardPrint() {
  return texture(256, 400, (c) => {
    const ivory = "#fff4d2";
    const emerald = c.createLinearGradient(0, 0, 256, 400);
    emerald.addColorStop(0, "#307c60");
    emerald.addColorStop(0.5, "#125b44");
    emerald.addColorStop(1, "#103e31");
    c.fillStyle = emerald;
    c.fillRect(0, 0, 256, 400);
    c.strokeStyle = ivory;
    c.lineWidth = 4;
    c.beginPath();
    c.roundRect(11, 11, 234, 378, 17);
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(20, 20, 216, 360, 11);
    c.stroke();
    c.save();
    c.clip();
    c.globalAlpha = 0.25;
    for (let i = -400; i < 656; i += 36) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i + 400, 400);
      c.moveTo(i, 0);
      c.lineTo(i - 400, 400);
      c.stroke();
    }
    c.restore();
    c.translate(128, 200);

    c.fillStyle = ivory;
    c.beginPath();
    c.moveTo(0, -82);
    c.quadraticCurveTo(8, -10, 72, 0);
    c.quadraticCurveTo(8, 10, 0, 82);
    c.quadraticCurveTo(-8, 10, -72, 0);
    c.quadraticCurveTo(-8, -10, 0, -82);
    c.fill();
    c.fillStyle = "#155440";
    c.beginPath();
    c.arc(0, 0, 19, 0, 2 * Math.PI);
    c.fill();
    c.fillStyle = ivory;
    c.beginPath();
    c.arc(0, 0, 9, 0, 2 * Math.PI);
    c.fill();
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.beginPath();
      c.arc(0, 102, 6, 0, 2 * Math.PI);
      c.fill();
    }
  });
}

export function shade() {
  return texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.45, "#ffffffb0");
    g.addColorStop(0.82, "#ffffff28");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}

// A clamp-to-edge emissive map sweeps over the varnish without a second draw.
export function sheen() {
  return texture(128, 128, (c) => {
    const light = c.createLinearGradient(0, 0, 128, 38);
    light.addColorStop(0, "black");
    light.addColorStop(0.44, "black");
    light.addColorStop(0.58, "#766749");
    light.addColorStop(0.62, "#f6efd9");
    light.addColorStop(0.67, "black");
    light.addColorStop(1, "black");
    c.fillStyle = light;
    c.fillRect(0, 0, 128, 128);
  });
}

export function imprint(label: string) {
  return texture(256, 256, (ctx) => {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold " + (label.length === 1 ? 170 : 132) + "px sans-serif";
    // Offset the lit edge slightly to suggest a shallow press into the cloth.
    for (const [index, tone] of ["#ecf8ed", "#275841"].entries()) {
      ctx.lineWidth = 7;
      ctx.strokeStyle = ctx.fillStyle = tone;
      const y = index === 0 ? 132 : 128;
      ctx.beginPath();
      ctx.arc(128, y, 114, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.fillText(label, 128, y + 8, 172);
    }
  });
}
