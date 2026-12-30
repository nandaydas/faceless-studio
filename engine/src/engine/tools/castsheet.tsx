// Cast sheet: draws characters flat on a neutral card so the drawing can be judged on its own.
// npx remotion still src/engine/tools/castsheet.tsx Cast out.png --props='{"who":["lk_filmer"],"rows":[["idle","neutral","front"]]}'
import React from 'react';
import * as THREE from 'three';
import {Composition, registerRoot, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Character, type ActName} from '../chars/rig';
import {setRC, type Who, type Expr, type View} from '../chars/charparts';
setRC();
type P = {who: Who[]; rows: [ActName, Expr, View, boolean?][]; w: number; h: number; bg: string};
const Cast: React.FC<P> = ({who, rows, w, h, bg}) => {
  const f = useCurrentFrame(), CW = 0.95, RH = 1.75, W = who.length * CW, z = w / W;
  return <ThreeCanvas width={w} height={h} orthographic camera={{position: [0, 0, 50], zoom: z, near: 0.1, far: 100}} style={{background: bg}} gl={{antialias: true}}
    onCreated={({camera}) => camera.layers.enable(3)}>
    {rows.map(([act, expr, view, talk], r) => who.map((n, i) => { const x = (i + 0.5) * CW - W / 2, y = h / z / 2 - (r + 1) * RH + 0.08;
      return <Character key={n + r} c={{who: n, p: [x, y, 0], act, expr, view, talk, seed: i + 1, lf: 30}} f={f} cam={new THREE.Vector3(x, y, 50)} />; }))}
  </ThreeCanvas>;
};
const D: P = {who: ['lk_filmer', 'lk_usher', 'lk_proj', 'lk_tech', 'lk_boss', 'lk_aud1', 'lk_aud2'], rows: [['idle', 'neutral', 'front'], ['idle', 'grin', 'back']], w: 1680, h: 885 * 1, bg: '#7f9a86'};
registerRoot(() => <Composition id="Cast" component={Cast as any} durationInFrames={90} fps={30} width={D.w} height={D.h} defaultProps={D as any}
  calculateMetadata={({props}: any) => ({width: props.w, height: Math.round(props.rows.length * 1.75 * props.w / (props.who.length * 0.95)), props: {...props, h: Math.round(props.rows.length * 1.75 * props.w / (props.who.length * 0.95))}})} />);
