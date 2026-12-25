// Minimal GLB writer: 16-bit quantised positions and normals, full PBR extensions, group hierarchy with pivots.
import * as THREE from 'three';

const hex = (c) => new THREE.Color(c).toArray().map((v) => +v.toFixed(5));

function material(name, m) {
  const x = {}, col = hex(m.color ?? '#ffffff');
  const o = { name, pbrMetallicRoughness: { baseColorFactor: [...col, m.opacity ?? 1], metallicFactor: m.metalness ?? 0, roughnessFactor: m.roughness ?? 0.5 } };
  if ((m.opacity ?? 1) < 1) o.alphaMode = 'BLEND';
  if (m.doubleSided) o.doubleSided = true;
  if (m.emissive) { o.emissiveFactor = hex(m.emissive); if (m.emissiveIntensity) x.KHR_materials_emissive_strength = { emissiveStrength: m.emissiveIntensity }; }
  if (m.clearcoat) x.KHR_materials_clearcoat = { clearcoatFactor: m.clearcoat, clearcoatRoughnessFactor: m.clearcoatRoughness ?? 0.05 };
  if (m.transmission) x.KHR_materials_transmission = { transmissionFactor: m.transmission };
  if (m.thickness) x.KHR_materials_volume = { thicknessFactor: m.thickness, ...(m.attenuationColor && { attenuationColor: hex(m.attenuationColor), attenuationDistance: m.attenuationDistance ?? 5 }) };
  if (m.ior) x.KHR_materials_ior = { ior: m.ior };
  if (m.iridescence) x.KHR_materials_iridescence = { iridescenceFactor: m.iridescence, iridescenceIor: m.iridescenceIOR ?? 1.3, iridescenceThicknessMinimum: m.iridescenceThicknessRange?.[0] ?? 100, iridescenceThicknessMaximum: m.iridescenceThicknessRange?.[1] ?? 400 };
  if (m.sheen) x.KHR_materials_sheen = { sheenColorFactor: hex(m.sheenColor ?? '#ffffff').map((v) => v * m.sheen), sheenRoughnessFactor: m.sheenRoughness ?? 0.5 };
  if (m.specularIntensity !== undefined || m.specularColor) x.KHR_materials_specular = { specularFactor: m.specularIntensity ?? 1, specularColorFactor: hex(m.specularColor ?? '#ffffff') };
  if (m.anisotropy) x.KHR_materials_anisotropy = { anisotropyStrength: m.anisotropy, anisotropyRotation: m.anisotropyRotation ?? 0 };
  if (Object.keys(x).length) o.extensions = x;
  return o;
}

export function writeGLB({ name, materials, parts, pivots = {} }) {
  const chunks = []; let size = 0;
  const views = [], accessors = [], meshes = [], nodes = [{ name, scale: [0.001, 0.001, 0.001], children: [] }];
  const matNames = Object.keys(materials), groups = new Map([['', 0]]);
  const view = (arr, target, stride) => {
    const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - (b.length % 4)) % 4;
    views.push({ buffer: 0, byteOffset: size, byteLength: b.length, target, ...(stride && { byteStride: stride }) });
    chunks.push(b, Buffer.alloc(pad)); size += b.length + pad; return views.length - 1;
  };
  const group = (path) => {
    if (groups.has(path)) return groups.get(path);
    const cut = path.lastIndexOf('/'), parent = cut < 0 ? '' : path.slice(0, cut), pi = group(parent);
    const a = pivots[path] || [0, 0, 0], b = pivots[parent] || [0, 0, 0];
    nodes.push({ name: path, translation: a.map((v, i) => v - b[i]), children: [] });
    const id = nodes.length - 1; nodes[pi].children.push(id); groups.set(path, id); return id;
  };
  for (const { name: pn, material: mn, group: gp = 'bud', mesh } of parts) {
    const gi = group(gp), pv = pivots[gp] || [0, 0, 0], n = mesh.position.length / 3;
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = mesh.position[i * 3 + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
    const c = lo.map((v, k) => (v + hi[k]) / 2), s = Math.max(...hi.map((v, k) => (v - lo[k]) / 2), 1e-6);
    const P = new Int16Array(n * 4), N = new Int16Array(n * 4), mn3 = [32767, 32767, 32767], mx3 = [-32767, -32767, -32767];
    for (let i = 0; i < n; i++) {
      const l = Math.hypot(mesh.normal[i * 3], mesh.normal[i * 3 + 1], mesh.normal[i * 3 + 2]) || 1;
      for (let k = 0; k < 3; k++) {
        const q = Math.round(((mesh.position[i * 3 + k] - c[k]) / s) * 32767);
        P[i * 4 + k] = q; if (q < mn3[k]) mn3[k] = q; if (q > mx3[k]) mx3[k] = q;
        N[i * 4 + k] = Math.round((mesh.normal[i * 3 + k] / l) * 32767);
      }
    }
    const acc = (o) => { accessors.push(o); return accessors.length - 1; };
    const attributes = {
      POSITION: acc({ bufferView: view(P, 34962, 8), componentType: 5122, normalized: true, count: n, type: 'VEC3', min: mn3, max: mx3 }),
      NORMAL: acc({ bufferView: view(N, 34962, 8), componentType: 5122, normalized: true, count: n, type: 'VEC3' }),
    };
    if (mesh.uv) attributes.TEXCOORD_0 = acc({ bufferView: view(mesh.uv, 34962), componentType: 5126, count: n, type: 'VEC2' });
    const I = n < 65536 ? new Uint16Array(mesh.index) : mesh.index;
    const indices = acc({ bufferView: view(I, 34963), componentType: n < 65536 ? 5123 : 5125, count: I.length, type: 'SCALAR' });
    const mi = matNames.indexOf(mn); if (mi < 0) throw new Error(`part "${pn}" uses unknown material "${mn}"`);
    meshes.push({ name: pn, primitives: [{ attributes, indices, material: mi }] });
    nodes.push({ name: pn, mesh: meshes.length - 1, translation: c.map((v, k) => v - pv[k]), scale: [s, s, s] });
    nodes[gi].children.push(nodes.length - 1);
  }
  for (const o of nodes) if (o.children && !o.children.length) delete o.children;
  const mats = matNames.map((k) => material(k, materials[k]));
  const used = [...new Set(['KHR_mesh_quantization', ...mats.flatMap((m) => Object.keys(m.extensions || {}))])];
  const json = Buffer.from(JSON.stringify({ asset: { version: '2.0', generator: 'earbuds forge' }, extensionsUsed: used, extensionsRequired: ['KHR_mesh_quantization'],
    scene: 0, scenes: [{ nodes: [0] }], nodes, meshes, materials: mats, accessors, bufferViews: views, buffers: [{ byteLength: size }] }));
  const jp = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]), bin = Buffer.concat(chunks);
  const h = Buffer.alloc(20), bh = Buffer.alloc(8);
  h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + jp.length + bin.length, 8); h.writeUInt32LE(jp.length, 12); h.writeUInt32LE(0x4e4f534a, 16);
  bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([h, jp, bh, bin]);
}
