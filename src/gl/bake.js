import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Merge everything that never moves, per material, so the whole block costs a few dozen draw calls. */
export function bake(root, keep = []) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), sets = new Map(), skip = new Set(keep.flatMap((k) => { const a = []; k.traverse((o) => a.push(o)); return a; })), gone = [];
  root.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || skip.has(o) || Array.isArray(o.material) || o.renderOrder || o.material.transparent) return; const key = o.material.uuid + Object.keys(o.geometry.attributes).sort() + !!o.geometry.index + o.castShadow; if (!sets.has(key)) sets.set(key, []); sets.get(key).push(o); });
  for (const list of sets.values()) { if (list.length < 2) continue; const m = new T.Mesh(mergeGeometries(list.map((o) => o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)))), list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = true; root.add(m); gone.push(...list); }
  gone.forEach((o) => o.removeFromParent());
}
