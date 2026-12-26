// The light of each place: storm night, the lamp-lit room, the room once the roof is gone, sunrise.
import { Grade } from './core';
export interface Look {
  hemiS: string; hemiG: string; hemi: number; key: number; keyCol: string; keyDir: [number, number, number]; shadow: [number, number, number, number]; // x, y, z, half size
  fog: string; fogD: number; sky: { top: string; mid: string; hor: string; bot: string; ca: string; cb: string; cover: number; speed: number; stars: number }; sun: number; sunDir: [number, number, number]; sunCol: string;
  tint: [number, number, number]; ink: number; ao: number; bloom: [number, number]; grade: Partial<Grade>; rim: number; rimCol: string; rain: number; wind: [number, number, number]; gust: number; leaves: number;
  water: { deep: string; shal: string; foam: string; sky: string; amp: number; foamK: number }; street: number; inner: number; wet: number; flash: number;
}
export const NIGHT: Look = {
  hemiS: '#6f8df0', hemiG: '#2a3278', hemi: 1.9, key: 1.7, keyCol: '#b4ccff', keyDir: [0.35, 0.8, 0.5], shadow: [-4, 0, 0, 17],
  fog: '#2f4cb4', fogD: 0.017, sky: { top: '#142470', mid: '#2440a4', hor: '#4a70d4', bot: '#2f4cb4', ca: '#182a78', cb: '#4d6cd0', cover: 0.62, speed: 0.5, stars: 0 }, sun: 0, sunDir: [0, 0.3, 1], sunCol: '#ffffff',
  tint: [0.84, 0.90, 1.10], ink: 0.9, ao: 0.75, bloom: [0.55, 1.0], grade: { exposure: 1.12, lift: 0.075, liftTint: [0.7, 0.75, 1.5], gain: 0.98, sat: 1.12, contrast: 1.04, gamma: 0.92, vig: 0.26, storm: 0.09 }, rim: 0.8, rimCol: '#9cc0ff', rain: 1, wind: [0.9, 0, 0.45], gust: 1, leaves: 1,
  water: { deep: '#0c1f78', shal: '#2453c4', foam: '#a9c9f6', sky: '#4166cf', amp: 0.055, foamK: 1 }, street: 1, inner: 1, wet: 1, flash: 1,
};
export const ROOM: Look = {
  ...NIGHT, hemiS: '#8a6a70', hemiG: '#4a2f46', hemi: 1.15, key: 0.35, fog: '#3a2438', fogD: 0.004, tint: [1.02, 0.93, 0.84], ink: 0.85, ao: 0.9, bloom: [0.5, 1.15], grade: { exposure: 1.0, lift: 0.07, liftTint: [1.1, 0.8, 1.2], gain: 0.98, sat: 1.08, contrast: 1.02, gamma: 0.95, vig: 0.34, storm: 0 }, rim: 0.25, rimCol: '#ffcf96', rain: 0, gust: 0.12, leaves: 0, wet: 0, flash: 0.35,
};
export const RUIN: Look = {
  ...NIGHT, hemiS: '#7f9af0', hemiG: '#3a3a80', hemi: 1.45, key: 2.3, keyCol: '#c2d6ff', keyDir: [-0.42, 0.88, -0.12], fog: '#22367e', fogD: 0.01, tint: [0.84, 0.90, 1.08], ink: 0.9, ao: 0.95, bloom: [0.5, 1.05], grade: { exposure: 1.12, lift: 0.075, liftTint: [0.75, 0.75, 1.45], gain: 0.98, sat: 1.1, contrast: 1.04, gamma: 0.92, vig: 0.32, storm: 0.03 }, rim: 0.7, rain: 0.8, gust: 0.75, leaves: 0.25, inner: 0, wet: 0.8, wind: [0.7, 0, 0.3],
};
export const DAWN: Look = {
  hemiS: '#b4bcf6', hemiG: '#b07a72', hemi: 1.45, key: 3.5, keyCol: '#ffc07c', keyDir: [0.78, 0.46, 0.62], shadow: [-3, 2, -6, 22], fog: '#ffcfa2', fogD: 0.0085,
  sky: { top: '#5c8fe6', mid: '#ffc3a4', hor: '#ffdf95', bot: '#f6bd8c', ca: '#e58d8c', cb: '#ffeccb', cover: 0.50, speed: 0.05, stars: 0 }, sun: 1, sunDir: [-0.055, 0.125, 1], sunCol: '#ffd093',
  tint: [1.06, 1.0, 0.94], ink: 0.8, ao: 0.7, bloom: [0.6, 1.25], grade: { exposure: 0.98, lift: 0.055, liftTint: [1.25, 0.95, 1.1], gain: 1.0, sat: 1.12, contrast: 1.03, gamma: 0.95, vig: 0.16, storm: 0 }, rim: 0.75, rimCol: '#ffe0ae', rain: 0, wind: [0.5, 0, 0.3], gust: 0.10, leaves: 0,
  water: { deep: '#3a5fa8', shal: '#7f9fd0', foam: '#fff0d8', sky: '#ffbf8a', amp: 0.018, foamK: 0.25 }, street: 0, inner: 0, wet: 0, flash: 0,
};
/** mix two looks: numbers and '#rrggbb' colours blend, nested parts field by field */
export function mixLook(a: Look, b: Look, k: number): Look {
  if (k <= 0) return a; if (k >= 1) return b;
  const m = (x: unknown, y: unknown): unknown => {
    if (typeof x === 'number' && typeof y === 'number') return x + (y - x) * k;
    if (typeof x === 'string' && typeof y === 'string') { const p = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)); const A = p(x), B = p(y); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
    if (Array.isArray(x) && Array.isArray(y)) return x.map((v, i) => m(v, y[i]));
    if (x && y && typeof x === 'object') { const o: Record<string, unknown> = {}; for (const key of new Set([...Object.keys(x), ...Object.keys(y as object)])) { const u = (x as Record<string, unknown>)[key], v = (y as Record<string, unknown>)[key]; o[key] = u === undefined ? v : v === undefined ? u : m(u, v); } return o; }
    return k < 0.5 ? x : y;
  };
  return m(a, b) as Look;
}
