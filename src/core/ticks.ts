import { SPECIES } from './data';

// A call has two anchors and three intervals. Five lengths per interval
// leave room for 125 distinct calls without changing the combat clock.
export function callOf(id: string): number[] {
  const n = Math.max(0, SPECIES.findIndex(x => x.id === id));
  const times = [0];
  for (const power of [1, 5, 25]) times.push(times[times.length - 1] + 240 + 85 * (Math.floor(n / power) % 5));
  return times;
}
export function echoOf(taps: number[], call: number[]): boolean {
  return taps.length === call.length && taps.every((t, i) => !i || Math.abs(t - taps[i - 1] - (call[i] - call[i - 1])) <= 155);
}
export function layers(scene: string | undefined, at: string): number[][] {
  if (scene === 'r0' && at === '4') return [[0, 570, 1140]];
  if (scene === 'r0' && at === '8') return [[0, 570, 1140, 1710]];
  if (scene === 'b2' && at === '7') return [[0, 670, 1590]];
  if (scene !== 's36' || !['2','3','5','6'].includes(at)) return [];
  return [[0, 620, 1240, 1860], [100, 310, 950, 1160, 1800], [200, 980, 1760], [410, 720, 1030, 1340, 1650]].slice(0, Number(at) === 2 ? 2 : at === '3' ? 3 : 4);
}
