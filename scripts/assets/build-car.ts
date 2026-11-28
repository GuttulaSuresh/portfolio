// Builds public/models/car.glb from Khronos's CarConcept sample (CC BY 4.0, Eric Chadwick / Darmstadt Graphics Group, 2024).
// Removes everything carrying the Khronos logo (excluded from that licence), bakes one paint option, and compresses.
// Usage: bun scripts/assets/build-car.ts <path to CarConcept.gltf (glTF-WEBP variant)>
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMaterialsVariants } from "@gltf-transform/extensions";
import { dedup, prune, quantize, weld, meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";

const [src] = process.argv.slice(2);
const VARIANT = process.env.VARIANT ?? "Torched Graphite"; // graphite reads as a real production paint; "Pearly Swirly" is iridescent
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(src);
const root = doc.getRoot();

// 1. Bake the chosen paint variant into every primitive, then drop the variants extension.
for (const mesh of root.listMeshes()) for (const prim of mesh.listPrimitives()) {
  const mapList = prim.getExtension<any>("KHR_materials_variants");
  if (!mapList) continue;
  for (const mapping of mapList.listMappings()) {
    if (mapping.listVariants().some((v: any) => v.getName() === VARIANT)) prim.setMaterial(mapping.getMaterial());
  }
  prim.setExtension("KHR_materials_variants", null);
}
doc.createExtension(KHRMaterialsVariants).dispose();

// 2. Strip the Khronos logo texture from every material, and remove the plate and steering emblem.
const logoParts = new Set<string>();
for (const t of root.listTextures()) if (/khronos/i.test(t.getURI() || t.getName())) {
  for (const m of root.listMaterials()) if (m.getBaseColorTexture() === t) logoParts.add(m.getName());
  t.dispose();
}
// Parts that only had the logo decal get real finishes instead of flat white.
const FINISH: Record<string, { color: [number, number, number, number]; metal: number; rough: number }> = {
  // Rims: dark gunmetal and fairly rough, so they don't mirror the bright studio light as flat white discs.
  Rim1: { color: [0.09, 0.095, 0.1, 1], metal: 0.85, rough: 0.5 }, Rim2: { color: [0.04, 0.045, 0.05, 1], metal: 0.7, rough: 0.55 },
  Brake: { color: [0.55, 0.12, 0.08, 1], metal: 0.6, rough: 0.4 }, Mirror: { color: [0.08, 0.09, 0.1, 1], metal: 0.3, rough: 0.3 },
  Hardware: { color: [0.2, 0.21, 0.22, 1], metal: 0.9, rough: 0.35 },
  Disc: { color: [0.2, 0.21, 0.22, 1], metal: 0.8, rough: 0.6 }, // brake discs: steel, not white
};
for (const m of root.listMaterials()) {
  const fin = FINISH[m.getName()];
  if (logoParts.has(m.getName()) || fin) { const x = fin ?? { color: [0.15, 0.16, 0.17, 1], metal: 0.6, rough: 0.4 }; m.setBaseColorFactor(x.color).setMetallicFactor(x.metal).setRoughnessFactor(x.rough).setEmissiveFactor([0, 0, 0]); } // the logo glowed; without it the whole part did
  m.setExtension("KHR_materials_iridescence", null); // the concept paints are iridescent; real paint is not
}
let removed = 0;
for (const node of root.listNodes()) if (/^(License Plate|InteriorSteeringEmblem)$/.test(node.getName())) { node.dispose(); removed++; }

// 3. Clean up and compress.
await doc.transform(prune(), dedup(), weld(), quantize(), meshopt({ encoder: MeshoptEncoder, level: "high" }));
doc.createExtension(EXTMeshoptCompression).setRequired(true);
await io.write("public/models/car.glb", doc);
const left = root.listTextures().map((t) => t.getURI() || t.getName());
console.log(JSON.stringify({ removedNodes: removed, textures: left, logoLeft: left.some((n) => /khronos/i.test(n)) }));
