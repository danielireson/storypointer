export function position(index: number, count: number) {
  const angle = ((index + (count > 2 ? 0.5 : 0)) * Math.PI * 2) / Math.max(1, count);
  return { x: Math.cos(angle), y: Math.sin(angle) };
}
export type PublicSeat = {
  id: string;
  name: string;
  voted: boolean;
  online: boolean;
  value: string | null;
};
export function tableSize(width: number, height: number) {
  return Math.min(width / 12.9, height / 7.95);
}
