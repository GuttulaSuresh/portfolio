import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

export interface LoadedCar { car: THREE.Group; mount: [number, number, number]; length: number }

/**
 * Loads the stand-in car and puts it in the page's frame: z up, front toward +x, wheels on z = 0, about 4.9 m long.
 * The front is found from the headlight material, so the model's own orientation doesn't matter.
 */
export async function loadCar(url: string): Promise<LoadedCar> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(url);
  const model = gltf.scene;
  model.rotation.x = Math.PI / 2; // glTF is y-up; the page is z-up
  model.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3()), centre = box.getCenter(new THREE.Vector3());
  const lengthAxis = size.x >= size.y ? "x" : "y";
  let front = new THREE.Vector3();
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    const mats = m.isMesh ? ([] as THREE.Material[]).concat(m.material) : [];
    if (mats.some((mt) => /headlight/i.test(mt.name))) new THREE.Box3().setFromObject(m).getCenter(front);
  });
  const dir = lengthAxis === "x" ? Math.sign(front.x - centre.x) || 1 : Math.sign(front.y - centre.y) || 1;
  const holder = new THREE.Group();
  holder.add(model);
  // Turn so the front faces +x.
  holder.rotation.z = lengthAxis === "x" ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? -Math.PI / 2 : Math.PI / 2);
  holder.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(holder);
  const len = b2.max.x - b2.min.x;
  const k = 4.9 / len;
  holder.scale.setScalar(k);
  holder.updateMatrixWorld(true);
  const b3 = new THREE.Box3().setFromObject(holder);
  holder.position.set(-(b3.min.x + b3.max.x) / 2, -(b3.min.y + b3.max.y) / 2, -b3.min.z);
  holder.updateMatrixWorld(true);
  const fin = new THREE.Box3().setFromObject(holder);
  model.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } });
  // Roof-line lidar: just above the top of the windscreen, about a quarter of the length back from the nose.
  const mount: [number, number, number] = [fin.max.x - (fin.max.x - fin.min.x) * 0.36, 0, fin.max.z + 0.05];
  const car = new THREE.Group();
  car.add(holder);
  return { car, mount, length: fin.max.x - fin.min.x };
}

/** A small lidar pod with a glowing lens, placed at the mount. */
export function lidarPod(mount: [number, number, number]): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.4, 6, 16), new THREE.MeshStandardMaterial({ color: 0x0d0f12, roughness: 0.2, metalness: 0.3 }) /* standard, not physical: one less slow shader */);
  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.34, 0.04), new THREE.MeshBasicMaterial({ color: 0xff6a3d }));
  lens.position.x = 0.06;
  g.add(body, lens);
  g.position.set(mount[0], mount[1], mount[2]);
  return g;
}
