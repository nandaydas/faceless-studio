// bastion: CC0 Poly Haven textures + 3D models (from shared assets/polyhaven)
import React, {useEffect, useMemo, useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {delayRender, continueRender, cancelRender, staticFile} from 'remotion';
import {lookToon, lookColor} from '../../hotel-tv/src/engine/look/look';
import type {V3} from '../../hotel-tv/src/engine/core/clock';

const TEX = ['aerial_sand', 'brown_mud_rocks_01', 'cliff_side', 'metal_plate', 'castle_brick_07', 'castle_wall_slates', 'wood_planks', 'marble_tiles'] as const;

const GC_MOD = ['dead_tree_trunk', 'wooden_crate_01', 'barrel_03', 'oil_tin', 'steel_frame_shelves_01', 'industrial_pipe_lamp', 'wooden_bucket_01', 'wooden_lantern_01'] as const;


export type TexN = typeof TEX[number];
export type ModN = typeof GC_MOD[number];
export type PH = {
  tex: Record<TexN, {map: THREE.Texture; nor: THREE.Texture; avg: THREE.Color}>;
  mod: Record<ModN, THREE.Object3D>;
};

export const avgOf = (img: CanvasImageSource) => {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d')!; g.drawImage(img, 0, 0, 16, 16);
  const d = g.getImageData(0, 0, 16, 16).data;
  let r = 0, gg = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
  return new THREE.Color().setRGB(r / 256 / 255, gg / 256 / 255, b / 256 / 255, THREE.SRGBColorSpace);
};

const PROP_L = 0.34;
export const convertScene = (root: THREE.Object3D, boost = PROP_L, maxBoost = 3.2) => {
  root.traverse((o) => {
    const me = o as THREE.Mesh;
    if (!me.isMesh) return;
    const s = me.material as THREE.MeshStandardMaterial;
    if (me.name.includes('glass')) {
      me.material = new THREE.MeshBasicMaterial({color: '#ffe8a8', transparent: true, opacity: 0.72});
      return;
    }
    const t = lookToon({
      map: s.map,
      normalMap: s.normalMap,
      transparent: s.transparent,
      alphaTest: s.alphaTest || (s.transparent ? 0.35 : 0),
      side: s.side,
    });
    if (s.map?.image) {
      const a = avgOf(s.map.image as CanvasImageSource);
      const l = Math.max(0.05, 0.2126 * a.r + 0.7152 * a.g + 0.0722 * a.b);
      t.color.setScalar(Math.min(maxBoost, Math.max(1, boost / l)));
    } else if (s.color) {
      t.color.copy(s.color).lerp(new THREE.Color('#ffffff'), 0.25);
    }
    me.material = t;
    me.castShadow = me.receiveShadow = true;
  });
};

export const groundCenter = (scene: THREE.Object3D): THREE.Object3D => {
  const g = new THREE.Group();
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(scene);
  if (!box.isEmpty()) {
    const cx = (box.min.x + box.max.x) * 0.5;
    const cz = (box.min.z + box.max.z) * 0.5;
    scene.position.set(-cx, -box.min.y, -cz);
  }
  g.add(scene);
  return g;
};


const load = async (): Promise<PH> => {
  const tl = new THREE.TextureLoader(), gl = new GLTFLoader();
  const tex = Object.fromEntries(await Promise.all(TEX.map(async (n) => {
    const [map, nor] = await Promise.all(['diff', 'nor'].map((k) => tl.loadAsync(staticFile(`polyhaven/tex/${n}_${k}.jpg`))));
    map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [map, nor]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
    const avg = avgOf(map.image as CanvasImageSource);
    return [n, {map, nor, avg}];
  }))) as PH['tex'];

  const gcMod = await Promise.all(GC_MOD.map(async (n) => { const g = await gl.loadAsync(staticFile(`polyhaven/models/${n}/${n}.gltf`)); convertScene(g.scene); return [n, groundCenter(g.scene)] as const; }));

  return {
    tex,
    mod: Object.fromEntries(gcMod) as Record<ModN, THREE.Object3D>,
  };
};

let P: Promise<PH> | null = null, READY: PH | null = null;
export const usePH = () => {
  const [a, setA] = useState<PH | null>(READY);
  const [h] = useState(() => (READY ? null : delayRender('polyhaven assets')));
  useEffect(() => { if (h === null) return; (P ??= load()).then(setA, (e) => cancelRender(e)); }, [h]);
  useEffect(() => { if (a && h !== null) requestAnimationFrame(() => requestAnimationFrame(() => continueRender(h))); }, [a, h]);
  if (a) READY = a;
  return a;
};

export const phMat = (ph: PH, n: TexN, rx: number, ry: number, to?: string, o: THREE.MeshToonMaterialParameters = {}, ns = 1) => {
  const t = ph.tex[n], map = t.map.clone(), nor = t.nor.clone();
  map.repeat.set(rx, ry); nor.repeat.set(rx, ry);
  const m = lookToon({map, normalMap: nor, normalScale: new THREE.Vector2(ns, ns), ...o});
  if (to) { const c = lookColor(to); m.color.setRGB(c.r / Math.max(0.05, t.avg.r), c.g / Math.max(0.05, t.avg.g), c.b / Math.max(0.05, t.avg.b)); }
  return m;
};

export const modSize = (ph: PH, n: ModN) => { const o = ph.mod[n]; return (o.userData.size ??= new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3())) as THREE.Vector3; };
export const Prop: React.FC<{ph: PH | null; n: ModN; p: V3; s?: number | V3; h?: number; ry?: number; r?: V3}> = ({ph, n, p, s = 1, h, ry = 0, r}) => {
  const o = useMemo(() => ph?.mod[n].clone(), [ph, n]);
  if (!o || !ph) return null;
  if (h) s = h / modSize(ph, n).y;
  const sc: V3 = typeof s === 'number' ? [s, s, s] : s;
  return <primitive object={o} position={p} scale={sc} rotation={r ?? [0, ry, 0]} />;
};
