// Slims public/models/car.glb (the output of build-car.ts) so it downloads fast and appears quickly on modest GPUs.
// - Drops the expensive material effects: glass transmission (an extra full render pass every frame) and clearcoat.
//   Without them three.js uses its standard shader, which compiles far faster on integrated graphics.
// - Joins meshes that share a material (fewer draw calls), simplifies the geometry, and caps textures at 512 px.
// Usage: bun scripts/assets/slim-car.ts [in.glb] [out.glb]   (defaults: public/models/car.glb in place)
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dedup, prune, weld, quantize, dequantize, meshopt, flatten, join, simplify, textureCompress } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

const [src = "public/models/car.glb", out = src] = process.argv.slice(2);
const RATIO = Number(process.env.RATIO ?? 1); // keep about this share of the triangles
const ERROR = Number(process.env.ERROR ?? 0.002); // max shape error, as a share of the model's size
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(src);
const root = doc.getRoot();
const tris = () => root.listMeshes().flatMap((m) => m.listPrimitives()).reduce((s, p) => s + (p.getIndices()?.getCount() ?? p.getAttribute("POSITION")!.getCount()) / 3, 0);
const before = { tris: tris(), prims: root.listMeshes().flatMap((m) => m.listPrimitives()).length };

for (const m of root.listMaterials()) {
  const glass = !!m.getExtension("KHR_materials_transmission");
  for (const ext of ["KHR_materials_transmission", "KHR_materials_clearcoat", "KHR_materials_iridescence", "KHR_materials_volume", "KHR_materials_ior", "KHR_materials_specular", "KHR_materials_sheen"]) m.setExtension(ext, null);
  // Glass: a dark, see-through tint with alpha blending instead of real refraction.
  if (glass) m.setBaseColorFactor([0.04, 0.05, 0.06, 0.35]).setAlphaMode("BLEND").setMetallicFactor(0).setRoughnessFactor(0.05).setDoubleSided(true);
}
for (const ext of root.listExtensionsUsed()) if (/transmission|clearcoat|iridescence|volume|_ior|specular|sheen/.test(ext.extensionName)) ext.dispose();

// Drop vertex data no shader reads: UVs on untextured parts, a second UV set nothing samples, and tangents
// (three.js derives normal-map tangents in the shader when none are given).
for (const mesh of root.listMeshes()) for (const prim of mesh.listPrimitives()) {
  const mat = prim.getMaterial();
  const infos = mat ? [mat.getBaseColorTextureInfo(), mat.getNormalTextureInfo(), mat.getMetallicRoughnessTextureInfo(), mat.getOcclusionTextureInfo(), mat.getEmissiveTextureInfo()].filter((i) => i !== null) : [];
  if (!infos.length) prim.setAttribute("TEXCOORD_0", null);
  if (!infos.some((i) => i.getTexCoord() === 1)) prim.setAttribute("TEXCOORD_1", null);
  prim.setAttribute("TANGENT", null);
}

// JOIN=1 merges meshes per material; RATIO<1 simplifies. Both are off by default: on this model they crumpled the
// body panels and threw the bounding box off (checked by screenshot, 2026-11-28).
const JOIN = process.env.JOIN === "1";
await doc.transform(
  dequantize(), // simplify and join need plain float attributes
  dedup(), ...(JOIN ? [flatten(), join({ keepNamed: false })] : []), weld(),
  ...(RATIO < 1 ? [simplify({ simplifier: MeshoptSimplifier, ratio: RATIO, error: ERROR, lockBorder: true })] : []),
  textureCompress({ encoder: sharp, targetFormat: "webp", resize: [512, 512], quality: 82 }),
  prune(), quantize(), meshopt({ encoder: MeshoptEncoder, level: "high" }),
);
doc.createExtension(EXTMeshoptCompression).setRequired(true);
await io.write(out, doc);
const after = { tris: tris(), prims: root.listMeshes().flatMap((m) => m.listPrimitives()).length };
console.log(JSON.stringify({ before, after, materials: root.listMaterials().length, bytes: (await Bun.file(out).arrayBuffer()).byteLength, extensions: root.listExtensionsUsed().map((e) => e.extensionName) }));
