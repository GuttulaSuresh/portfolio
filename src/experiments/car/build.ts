import * as THREE from "three";
import { LIDAR_MOUNT } from "./model";

// Scene helpers for the car view: a soft contact shadow and the lidar field-of-view beam.
/** A soft round shadow under the car, drawn once on a canvas. */
export function contactShadow(): THREE.Mesh {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, "rgba(0,0,0,0.75)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.position.z = 0.005;
  return m;
}

/** A faint translucent fan from the pod down to the road ahead: the lidar's field of view. */
export function beam(mount: readonly [number, number, number] = LIDAR_MOUNT): THREE.Mesh {
  const fov = (60 * Math.PI) / 180, segs = 24, reach = 16;
  const pos: number[] = [];
  for (let i = 0; i < segs; i++) {
    const a0 = -fov + (2 * fov * i) / segs, a1 = -fov + (2 * fov * (i + 1)) / segs;
    pos.push(...mount, mount[0] + Math.cos(a0) * reach, Math.sin(a0) * reach, 0.02, mount[0] + Math.cos(a1) * reach, Math.sin(a1) * reach, 0.02);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff6a3d, transparent: true, opacity: 0.06, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
}
