// M02 input contract. Binding paths must be verified against the active PICO profile.
export const actions = [
  ["move", "vector2f"],
  ["aim", "pose"],
  ["grip", "float"],
  ["primary", "boolean"],
  ["trigger", "float"],
  ["click", "boolean"],
].map(([id, type]) => ({
  id,
  type,
  subactionPaths: ["/user/hand/left", "/user/hand/right"],
}));
// Metres in local space. The board remains fixed after initial placement.
export function boardHit(ray, center = [0, 1.6, -2]) {
  if (!ray?.valid) return null;
  const [x, y, z] = ray.origin,
    [dx, dy, dz] = ray.direction;
  if (!(dz < -1e-6)) return null;
  const t = (center[2] - z) / dz;
  const u = 0.5 + (x + t * dx - center[0]) / 1.6,
    v = 0.5 - (y + t * dy - center[1]) / 0.9;
  return t > 0 && u >= 0 && u <= 1 && v >= 0 && v <= 1 ? [u, v] : null;
}
