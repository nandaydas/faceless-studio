// bastion: where the six sets stand (far apart in x, one is drawn per shot) and the cuts inside a line.
import type {V3} from '../../hotel-tv/src/engine/core/clock';
export const CRASH: V3 = [0, 0, 0], HANG: V3 = [26, 0, 0], SPACE: V3 = [-30, 0, 0], VAULT: V3 = [54, 0, 0], SEA: V3 = [-60, 0, 0], BEACH: V3 = [84, 0, 0];
export type Where = 'crash' | 'hang' | 'space' | 'vault' | 'sea' | 'beach' | 'own';
export const LOGO = {y: 3.5, z: -3.3, w: 3.75};              // the film title burning in the sky over the crash
export const POD: V3 = [0.72, -0.22, -1.15];                  // the crashed pod
export const PLINTH: V3 = [VAULT[0] - 0.62, 0, -0.5];         // the empty stand he hides behind
export const VPOD: V3 = [VAULT[0] + 2.05, 0, -2.5];           // the pod he escapes in
