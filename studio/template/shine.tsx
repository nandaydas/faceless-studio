// bastion: real-world shine. Mirror = blurred live floor reflection, Env = the room mirrored in metal and lacquer,
// Flare = lens glare on a lamp (hidden when something stands in front), Glass = moving sheen on a pane.
import React, {useEffect, useLayoutEffect, useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {now} from './light';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import type {V3} from '../../hotel-tv/src/engine/core/clock';
const L = 3, HP = Math.PI / 2;
const MIRROR = {name: 'floorShine', uniforms: {tDiffuse: {value: null}, color: {value: null}, textureMatrix: {value: null}, uK: {value: 0.5}, uB: {value: 0.012}},
  vertexShader: 'uniform mat4 textureMatrix; varying vec4 vU; varying vec3 vW; varying vec2 vQ; void main(){ vQ = uv; vU = textureMatrix * vec4(position,1.); vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 color; uniform float uK, uB; varying vec4 vU; varying vec3 vW; varying vec2 vQ;
    float n2(vec2 p){ return sin(p.x*3.1+sin(p.y*2.3))*sin(p.y*3.7+sin(p.x*1.9)); }
    void main(){ vec2 u = vU.xy / vU.w; u += .0022 * vec2(n2(vW.xz*4.), n2(vW.zx*5.+7.));
      vec3 c = vec3(0.); float w = 0.;
      for (int i = -4; i <= 4; i++) for (int j = -1; j <= 1; j++) { float g = exp(-float(i*i)/7. - float(j*j)*.7); c += g * min(texture2D(tDiffuse, u + uB * vec2(float(j)*.55, float(i)*.6)).rgb, vec3(1.6)); w += g; }
      float up = normalize(cameraPosition - vW).y, F = mix(.35, 1., pow(1. - clamp(up, 0., 1.), 2.));
      vec2 e = smoothstep(vec2(0.), vec2(.04), vQ) * smoothstep(vec2(0.), vec2(.04), 1. - vQ);
      gl_FragColor = vec4(c / w * color * F * uK * e.x * e.y * (.88 + .12 * n2(vW.xz * 1.3)), 1.); }`};
export const Mirror: React.FC<{p: V3; s: [number, number]; k?: number; blur?: number; c?: string}> = ({p, s, k = 0.5, blur = 0.012, c = '#ffffff'}) => {
  const o = useMemo(() => { const m = new Reflector(new THREE.PlaneGeometry(...s), {textureWidth: 540, textureHeight: 960, multisample: 0, color: c, shader: MIRROR}), q = m.material as THREE.ShaderMaterial;
    q.transparent = true; q.depthWrite = false; q.blending = THREE.AdditiveBlending; q.uniforms.uK.value = k; q.uniforms.uB.value = blur; m.layers.set(L); m.renderOrder = 1; m.rotation.x = -HP; m.position.set(...p); return m; }, []);
  useEffect(() => () => { o.getRenderTarget().dispose(); (o.material as THREE.Material).dispose(); o.geometry.dispose(); }, [o]);
  return <primitive object={o} dispose={null} />;
};

/** glowing panels in a dark box, baked once per room: what polished things see. a, b = wall colours, c = the light in front */
const envs = new WeakMap<THREE.WebGLRenderer, Map<string, THREE.Texture>>();
export const Env: React.FC<{a: string; b: string; c: string; k?: number}> = ({a, b, c, k = 0.5}) => {
  const {gl, scene} = useThree(), key = a + b + c;
  const tex = useMemo(() => { let m = envs.get(gl); if (!m) envs.set(gl, m = new Map()); const old = m.get(key); if (old) return old;
    const sc = new THREE.Scene(), box = new THREE.BoxGeometry(), add = (col: string, i: number, p: V3, s: V3) => { const q = new THREE.Mesh(box, new THREE.MeshBasicMaterial({color: new THREE.Color(col).multiplyScalar(i), side: THREE.DoubleSide})); q.position.set(...p); q.scale.set(...s); sc.add(q); };
    add('#0c0912', 1, [0, 0, 0], [14, 9, 14]); add(c, 7, [0, 1.4, -6], [6, 3.2, 0.1]); for (const z of [-3, 1, 5]) { add(a, 9, [-6.4, 1, z], [0.1, 3, 0.5]); add(b, 9, [6.4, 1, z], [0.1, 3, 0.5]); } for (const x of [-2.4, 2.4]) add('#fff1dc', 8, [x, 4.2, 1], [1.1, 0.1, 5]); add('#ffe2c0', 4, [0, 2, 6.4], [2, 1.4, 0.1]);
    const g = new THREE.PMREMGenerator(gl), t = g.fromScene(sc, 0.015).texture; g.dispose(); m.set(key, t); return t; }, [gl, key]);
  scene.environment = tex; scene.environmentIntensity = k * now.env;
  useLayoutEffect(() => { scene.environment = tex; return () => { scene.environment = null; }; }, [scene, tex]);   // layout effect: the old place clears before the new one sets, or the first frames after a cut go dark
  return null;
};

let FT: THREE.CanvasTexture | null = null;
const flareTex = () => { if (FT) return FT; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.globalCompositeOperation = 'lighter';   // opaque: a transparent canvas reads back as white
  const rad = (r0: number, r: number, stops: [number, number][]) => { const q = g.createRadialGradient(256, 256, r0, 256, 256, r); stops.forEach(([o, a]) => q.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = q; g.fillRect(0, 0, 512, 512); };
  rad(0, 250, [[0, 0.5], [0.12, 0.2], [0.4, 0.05], [1, 0]]); rad(150, 200, [[0, 0], [0.55, 0.05], [1, 0]]);
  const ray = (a: number, l: number, w: number, o: number) => { g.save(); g.translate(256, 256); g.rotate(a); g.scale(l, w); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(255,255,255,${o})`); q.addColorStop(0.3, `rgba(255,255,255,${o * 0.35})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  ray(0, 252, 5, 0.95); for (const [a, l] of [[0.55, 150], [1.2, 110], [1.85, 130], [2.55, 160]]) ray(a, l, 3.2, 0.6);
  return (FT = new THREE.CanvasTexture(c)); };
const fmat = (col: string) => new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {t: {value: flareTex()}, uC: {value: new THREE.Color(col)}, uO: {value: 1}, uS: {value: new THREE.Vector2(1, 1)}},
  // billboard pulled 45 cm toward the lens at the same place on screen, so the lamp itself never cuts it; the rays turn a little as the camera moves
  vertexShader: 'uniform vec2 uS; varying vec2 v; void main(){ v = uv; vec4 m = modelViewMatrix * vec4(0.,0.,0.,1.); float a = .12 * sin(m.x * .9); vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy; m.xy += q * uS; m.xyz *= 1. - .45 / max(1., length(m.xyz)); gl_Position = projectionMatrix * m; }',
  fragmentShader: 'uniform sampler2D t; uniform vec3 uC; uniform float uO; varying vec2 v; void main(){ float a = texture2D(t, v).r; gl_FragColor = vec4(mix(uC, vec3(1.), smoothstep(.55, 1., a)) * a * uO, 1.); }'});
const quad = new THREE.PlaneGeometry(1, 1);
export const Flare: React.FC<{p: V3; s: number; c: string; o?: number}> = ({p, s, c, o = 0.6}) => { const m = useMemo(() => fmat(c), [c]); m.uniforms.uO.value = o * now.glow; m.uniforms.uS.value.set(s, s); return <mesh geometry={quad} material={m} position={p} layers={L} renderOrder={6} frustumCulled={false} />; };

const glassMat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec2 v; varying vec3 w; void main(){ v = uv; vec4 q = modelMatrix * vec4(position,1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
  fragmentShader: 'varying vec2 v; varying vec3 w; float b(float x, float c, float d){ return smoothstep(c-d, c-d*.8, x) * smoothstep(c+d, c+d*.8, x); } void main(){ vec3 e = normalize(cameraPosition - w); float x = v.x + v.y * .45 - e.x * 1.1 - .72; gl_FragColor = vec4(vec3(.82,.92,1.) * (b(x, 0., .17) * .13 + b(x, .27, .05) * .1) * (.45 + .55 * v.y), 1.); }'});
/** a pane of glass: two diagonal reflections that slide as the camera moves */
export const Glass: React.FC<{p: V3; s: [number, number]}> = ({p, s}) => <mesh geometry={quad} material={glassMat} position={p} scale={[s[0], s[1], 1]} layers={L} renderOrder={5} />;
