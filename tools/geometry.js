// Bake a common little-endian position/normal stream for GLES and WebGL.
import {
  SphereGeometry,
  TorusGeometry,
  ExtrudeGeometry,
  Shape,
  CylinderGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
const outline = new Shape();
for (let i = 0; i < 10; i++) {
  const r = i % 2 ? 0.52 : 1,
    x = Math.sin((i * Math.PI) / 5) * r,
    y = Math.cos((i * Math.PI) / 5) * r;
  if (!i) outline.moveTo(x, y);
  else outline.lineTo(x, y);
}
outline.closePath();
export function atlas() {
  const meshes = [
    new SphereGeometry(1, 18, 12),
    new RoundedBoxGeometry(2, 2, 2, 2, 0.4),
    new TorusGeometry(1, 0.105, 10, 48),
    new ExtrudeGeometry(outline, {
      depth: 0.24,
      bevelThickness: 0.13,
      bevelSize: 0.085,
      bevelSegments: 3,
    }).translate(0, 0, -0.12),
    new CylinderGeometry(0.95, 0.39, 2, 9, 1),
    new TorusGeometry(1, 0.018, 6, 64, Math.PI),
    new SphereGeometry(1, 10, 7),
  ];
  const data = [meshes.length];
  for (let g of meshes) {
    if (g.index) g = g.toNonIndexed();
    const { position: p, normal: n } = g.attributes;
    data.push(p.count);
    for (let i = 0; i < p.count; i++)
      data.push(
        p.getX(i),
        p.getY(i),
        p.getZ(i),
        n.getX(i),
        n.getY(i),
        n.getZ(i),
      );
  }
  return new Float32Array(data);
}
