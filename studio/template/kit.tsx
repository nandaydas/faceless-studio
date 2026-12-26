// bastion: shared Canvas2D + Three.js mesh helpers
import React from 'react';
import * as THREE from 'three';
import type {V3} from '../../hotel-tv/src/engine/core/clock';
const INKC = '#241726', FONT = '"Archivo Black", Impact, sans-serif';
export const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
export const tx = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
export const txt = (g: CanvasRenderingContext2D, t: string, x: number, y: number, px: number, col: string) => { g.fillStyle = col; g.font = `${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
export const ink = (g: CanvasRenderingContext2D, lw: number) => { g.strokeStyle = INKC; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; };
export const rnd = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 16), cone = new THREE.CylinderGeometry(0.4, 1, 1, 16, 1, true), ico = new THREE.IcosahedronGeometry(1, 1),
  torus = new THREE.TorusGeometry(1, 0.12, 8, 20, Math.PI), plane = new THREE.PlaneGeometry(1, 1);
export const B: React.FC<{m: THREE.Material; p: V3; s: V3; r?: V3}> = ({m, p, s, r}) => <mesh geometry={box} material={m} position={p} scale={s} rotation={r} castShadow receiveShadow />;
export const C: React.FC<{m: THREE.Material; p: V3; s: V3; r?: V3; g?: THREE.BufferGeometry}> = ({m, p, s, r, g = cyl}) => <mesh geometry={g} material={m} position={p} scale={s} rotation={r} castShadow receiveShadow />;
export const Q: React.FC<{m: THREE.Material; p: V3; s: [number, number]; r?: V3; order?: number}> = ({m, p, s, r, order = 0}) => <mesh geometry={plane} material={m} renderOrder={order} position={p} scale={[s[0], s[1], 1]} rotation={r} />;
