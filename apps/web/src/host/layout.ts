export function position(index: number, count: number) {
  const angle = ((index + (count > 2 ? 0.5 : 0)) * Math.PI * 2) / Math.max(1, count);
  return { x: Math.cos(angle), y: Math.sin(angle) };
}
export type PublicSeat = {
  slot: number;
  places: number;
  id: string;
  name: string;
  voted: boolean;
  online: boolean;
  value: string | null;
};
export function tableSize(width: number, height: number) {
  return Math.min(width / 12.9, height / 7.95);
}

// Alternate card depth on crowded tables. Leave the unpaired gap on the
// wide edge of the oval when the seat count is odd.
export function cardRadius(index: number, count: number) {
  if (count <= 12) return 1;
  return ((index + Math.round(count / 4)) % count) % 2 ? 0.66 : 1;
}
