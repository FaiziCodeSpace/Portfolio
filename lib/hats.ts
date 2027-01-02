export const dress = (kind: number, size: number, px: number, py: number, pz: number, hw: number, hh: number) => {
  if (!kind || size <= 0) return 0;
  const x = px / size;
  const y = (py + hh) / size;
  const z = pz / size;
  const ax = Math.abs(x);
  const az = Math.abs(z);
  if (kind === 1) {
    const d = y + 0.52;
    if (d < -0.17 || d > 0.32) return 0;
    const half = d < 0 ? 0.29 + d * 0.6 : 0.29 * (1 - d / 0.33);
    return Math.max(ax, az, (ax + az) * 0.72) < half ? 2 : 0;
  }
  if (kind === 2) return ((x + 0.1) / (hw * 0.98)) ** 2 + ((y + 0.11 + x * 0.09) / 0.19) ** 2 + (z / 0.58) ** 2 < 1 ? 2 : 0;
  if (kind === 3) {
    if (y > -0.32 && y < -0.21 && ax < 0.72 && az < 0.54) return 1;
    if (y >= -0.21 && y < 0.06 && ax < 0.45 && az < 0.42) return 2;
    if (y >= -0.21 && y < 0.2 && x > 0.55 && x < 0.69 && z > 0.38 && z < 0.54) return 2;
    return 0;
  }
  if (y > -0.2 && y < 0.06 && Math.hypot(x, z) < 0.46) return 2;
  const puff = (cx: number, cy: number, r: number) => Math.hypot(x - cx, y - cy, z) < r;
  return puff(-0.3, -0.36, 0.25) || puff(0.3, -0.36, 0.25) || puff(0, -0.44, 0.3) ? 1 : 0;
};
