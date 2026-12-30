// Cut-out character parts (Ricks-Clips / flat-cartoon look): every body part is painted ONCE into its own Canvas2D
// texture (cached by key) and mounted on an alpha-tested plane by rig.tsx. Units are metres; canvas drawings use a
// y-DOWN frame whose origin is the part's pivot (anchor).
import * as THREE from 'three';
import {rcAcc, rcBody, rcCape, rcHead, rcMaskEyes, rcHornEyes, type RcLook} from './rc';
import {LONG} from './wardrobe';
export const INK = '#241726';

// ---------- skeleton (metres, adult, before Look.scale) ----------
export const SK = {
  T: 0.18, S: 0.18, FH: 0.035,          // FACES: thigh, shin, ankle height - legs ~0.8 head heights (RC 0.6-0.9; was 0.30/0.29 = 1.3-1.6)
  HX: 0.06,                             // hip half spacing (front view; narrower body)
  NECK: 0.49, HC: 0.205,                // neck pivot above hips, head centre above neck
  SX: 0.135, SY: 0.375,                 // shoulder (front view) relative to hips (arms hug the narrower body)
  UA: 0.215, FA: 0.2,                   // upper arm, forearm (hands hang at the hip line, not the knees)
  RX: 0.258, RY: 0.252,                 // FACES: head radii - white ball, h:w ~0.96 after SHAPES (RC 0.9-1.05)
  TOP: 0.56, BOT: 0.075,                // body top above hips / bottom below hips
};
/** FACES: leg length removed vs the old rig (m) - in-car seats and props that sat on the old hip height move up/down by this */
export const LEG_DROP = 0.23;
/** ENGINE v1.1: props sized to the short-legged cast. Shopping cart scale (handle 1.0 m -> 0.65 m, just above the hips; heads stay above the basket) */
export const CART_K = 0.65;
/** FACES: every head is an unlit near-white ball (RC #fcf7f4, luma 0.97-1.0); Look.skin is kept for big bare arms only */
export const FACE = '#fdf9f6';
let OUT = 0.0135;                     // main outline width (m) ~2.8% of head width (reference 2.5-3.2%)
const INK_DX = 0.005, INK_DY = 0.007;   // SHAPE: brush weight - ink is heavier on the lower/back edge (offset ink under the fill)
let LIMB = '#3a2a2c';                 // stick limbs (reference: dark sticks + ball hands)
const LIMB_INK = 0.0105;                // limb/hand/foot outline (was 9 mm)

/** RC style (see rc.ts): the story calls this once at load. Heavier outline, darker sticks, legs as long as a head, big round "wide" eyes. */
let RC = false;
export function setRC() { RC = true; OUT = 0.0115; LIMB = '#5b4250'; SK.T = 0.25; SK.S = 0.25; SK.SX = 0.15; SK.RX = 0.238; SK.RY = 0.236; SK.HC = 0.19; SK.TOP = 0.47; SK.NECK = 0.4; SK.SY = 0.3; for (const k of ['arm', 'fore', 'leg', 'shin'] as const) LIMB_W[k] = LIMB_W[k].map((w) => w * 0.72) as [number, number]; }
export const isRC = () => RC;
/** RC limbs are one smooth curve (rig.tsx Noodle): widths at the root, joint and end, and the two colours */
export const limbSpec = (kind: 'arm' | 'leg') => ({w: kind === 'arm' ? [LIMB_W.arm[0], LIMB_W.fore[0], LIMB_W.fore[1]] : [LIMB_W.leg[0], LIMB_W.shin[0], LIMB_W.shin[1]], col: LIMB, ink: INK, out: LIMB_INK * 0.8});

export type Who = 'goldman' | 'woman' | 'man' | 'grandma' | 'youngman' | 'youngwoman' | 'shopper' | 'shopper2' | 'kid' | 'magee' | 'preacher' | 'rancher' | 'cop' | 'teen' | 'judge' | 'gamer' | 'boss' | 'george' | 'georgepj' | 'george47' | 'prof' | 'anne' | 'builder' | 'neighbour' | 'villager' | 'villkid' | 'elder' | 'officer' | 'charmer' | 'farmer' | 'sackman' | 'sackman2' | 'sackboy' | 'delhiwoman' | 'flykid'
  | 'poynton_eng' | 'uk_chief' | 'uk_mum' | 'uk_nan' | 'uk_commuter' | 'uk_crew1' | 'uk_crew2' | 'uk_cyclist' | 'uk_driver' | 'uk_kid' | 'uk_grocer'
  | 'air_mgr' | 'tx_boss' | 'air_hand1' | 'air_hand2'
  | 'air_flyer' | 'air_mom' | 'air_kid' | 'air_walker' | 'air_student' | 'air_gran' | 'air_packer' | 'air_intern' | 'air_exec'
  | 'vg_mayor' | 'vg_neigh' | 'vg_eng' | 'vg_nonna' | 'vg_kid' | 'vg_baker' | 'vg_girl' | 'vg_work'
  | 'lk_filmer' | 'lk_usher' | 'lk_proj' | 'lk_tech' | 'lk_boss' | 'lk_aud1' | 'lk_aud2' | 'lk_aud3' | 'lk_aud4' | 'lk_ch1' | 'lk_ch2' | 'lk_ch3' | 'lk_ch4' | 'lk_ch5' | 'lk_solo' | 'lk_cond'
  | 'dm_steve' | 'dm_judge' | 'dm_doom' | 'dm_thor' | 'dm_peggy' | 'dm_honest' | 'dm_jur1' | 'dm_jur2' | 'dm_jur3' | 'dm_jur4'   // 13
  | 'ls_ran' | 'ls_hero' | 'ls_v1' | 'ls_v2' | 'ls_v3' | 'ls_v4' | 'ls_cap1' | 'ls_cap2' | 'ls_cap3' | 'ls_boat' | 'ls_doom'   // 14
  | 'sc_charlie' | 'sc_insp' | 'sc_usher' | 'sc_fan1' | 'sc_fan2' | 'sc_batter' | 'sc_cop' | 'sc_judge'
  | 'jr_emperor' | 'jr_inventor' | 'jr_court1' | 'jr_court2' | 'jr_guard1' | 'jr_guard2' | 'jr_court3' | 'jr_court4';
export type View = 'front' | 'side' | 'back';
type HairStyle = 'part' | 'bob' | 'bun' | 'slick' | 'kid' | 'wave';
type HatKind = 'fedora' | 'cloche' | 'cap' | 'boater' | 'wrap' | 'pith' | 'turban' | 'hardhat' | 'beanie' | 'cowboy' | 'bowler' | 'tophat' | 'cophelmet' | 'ballcap' | 'mortar' | 'helm';
type Outfit = 'suit' | 'vest' | 'overalls' | 'dress' | 'kid' | 'robe';
export type Look = {
  skin: string; hair: string; hairStyle: HairStyle; hat?: HatKind; hatCol?: string; hatBand?: string;
  outfit: Outfit; main: string; second: string; accent: string; pants?: string; apron?: boolean; dots?: string; lace?: boolean;
  glasses?: boolean; nose?: 'round' | 'long' | 'button' | 'hook'; freckles?: boolean; shades?: boolean; bags?: boolean; bucks?: boolean; bigGlasses?: boolean; mustache?: boolean; beard?: boolean; hivis?: boolean; stripes?: string; bigArms?: boolean; scale?: number; headK?: number; wide?: number; shoe?: string;
  jersey?: boolean; badge?: boolean; watchChain?: boolean; jabot?: boolean; hanfu?: boolean; goatee?: boolean; sleeves?: boolean; trim?: string; roundel?: boolean; armor?: boolean; rc?: RcLook;
};
// 1930s Oklahoma cast, palette kept to the set's oranges / teals / creams
export const LOOKS: Record<Who, Look> = {
  goldman: {skin: '#f7e4d2', hair: '#3a2a22', hairStyle: 'part', hat: 'fedora', hatCol: '#6b5240', hatBand: '#2a1f1a', outfit: 'suit', main: '#3d4a66', second: '#f4ead6', accent: '#d0532f', pants: '#2c3449', apron: true, glasses: true, shoe: '#2a1d1a'},
  woman: {skin: '#f8e6d6', hair: '#7a3b22', hairStyle: 'bob', hat: 'cloche', hatCol: '#2f6f73', hatBand: '#f2e3c0', outfit: 'dress', main: '#d0532f', second: '#f4ead6', accent: '#7a2f1c', dots: '#f2e3c0', shoe: '#4a2418'},
  man: {skin: '#f2d6bd', hair: '#2a1f1a', hairStyle: 'part', hat: 'cap', hatCol: '#5a5866', outfit: 'overalls', main: '#ece0c6', second: '#4f7fa0', accent: '#f2b234', bigArms: true, mustache: true, wide: 1.18, shoe: '#3a2620'},
  grandma: {skin: '#f8e9dc', hair: '#dedbe4', hairStyle: 'bun', outfit: 'dress', main: '#8f6aa8', second: '#f7f0e2', accent: '#f2b234', lace: true, glasses: true, scale: 0.95, shoe: '#2a1d1a'},
  youngman: {skin: '#f0d2b6', hair: '#2a1f1a', hairStyle: 'slick', hat: 'boater', hatCol: '#e8c878', hatBand: '#d0532f', outfit: 'vest', main: '#f2b234', second: '#f4ead6', accent: '#2f6f73', pants: '#384a6b', shoe: '#3a2620'},
  youngwoman: {skin: '#fbeadb', hair: '#e0a040', hairStyle: 'wave', outfit: 'dress', main: '#3f9a8c', second: '#f4ead6', accent: '#2f6f73', dots: '#bfe3d8', scale: 0.97, shoe: '#7a3b22'},
  shopper: {skin: '#f7e4d2', hair: '#4a2a1e', hairStyle: 'bob', hat: 'cloche', hatCol: '#d0532f', hatBand: '#f2b234', outfit: 'dress', main: '#5b7fb5', second: '#f4ead6', accent: '#2c3449', dots: '#e9dcc0', shoe: '#2a1d1a'},
  shopper2: {skin: '#dcae8c', hair: '#1e1612', hairStyle: 'part', hat: 'fedora', hatCol: '#4a4a58', hatBand: '#d0532f', outfit: 'suit', main: '#a8443a', second: '#f4ead6', accent: '#2f6f73', pants: '#3a3a48', mustache: true, shoe: '#2a1d1a'},
  kid: {skin: '#f8e6d6', hair: '#7a4a2a', hairStyle: 'kid', hat: 'cap', hatCol: '#2f6f73', outfit: 'kid', main: '#f2b234', second: '#4a6a9a', accent: '#7a3b22', scale: 0.64, headK: 1.12, shoe: '#3a2620'},
  magee: {skin: '#f4dcc6', hair: '#b8b4b0', hairStyle: 'part', hat: 'fedora', hatCol: '#8a6a48', hatBand: '#3a2a1e', outfit: 'suit', main: '#6b5440', second: '#f4ead6', accent: '#b2391f', pants: '#4a3a2c', glasses: true, mustache: true, shoe: '#2a1d1a'},
  preacher: {skin: '#f2d4b8', hair: '#2a2024', hairStyle: 'part', hat: 'fedora', hatCol: '#26242c', hatBand: '#4a4650', outfit: 'suit', main: '#2b2a33', second: '#f8f4ea', accent: '#f8f4ea', pants: '#24232a', shoe: '#1a1618'},
  rancher: {skin: '#e2b48e', hair: '#6a4a2a', hairStyle: 'part', hat: 'fedora', hatCol: '#c89a5a', hatBand: '#6a3a1e', outfit: 'vest', main: '#8a5a32', second: '#e8d8b8', accent: '#b2391f', pants: '#4a5a7a', mustache: true, wide: 1.1, shoe: '#5a3a22'},
  cop: {skin: '#f0d0b2', hair: '#2a1f1a', hairStyle: 'part', hat: 'cap', hatCol: '#26324e', outfit: 'suit', main: '#2e3c62', second: '#e8eaf0', accent: '#d8b040', pants: '#26324e', mustache: true, shoe: '#16161c'},
  teen: {skin: '#f2d6bd', hair: '#2a1f1a', hairStyle: 'kid', outfit: 'vest', main: '#5b6f8f', second: '#2c3449', accent: '#c8432a', pants: '#384a6b', scale: 0.95, shoe: '#e8e4dc'},   // hacker: hoodie-grey vest, dark tee, jeans, white trainers
  judge: {skin: '#f2d4b8', hair: '#e4e0e6', hairStyle: 'part', outfit: 'suit', main: '#1f1e26', second: '#f8f4ea', accent: '#f8f4ea', pants: '#1f1e26', glasses: true, shoe: '#1a1618'},   // black robe-suit, white hair
  gamer: {skin: '#f2d6bd', hair: '#2a1f1a', hairStyle: 'kid', outfit: 'suit', main: '#5b6f8f', second: '#f4ead6', accent: '#c8432a', pants: '#384a6b', shoe: '#e8e4dc'},   // the teen at ~30: same blue-grey + red, office shirt and tie
  boss: {skin: '#f4dcc6', hair: '#8a8690', hairStyle: 'part', outfit: 'suit', main: '#2c3449', second: '#f4ead6', accent: '#f2b234', pants: '#2c3449', glasses: true, wide: 1.12, shoe: '#2a1d1a'},   // office manager
  george: {skin: '#f2d6bd', hair: '#2a1f1a', hairStyle: 'slick', outfit: 'vest', main: '#d9a23a', second: '#f4ead6', accent: '#7a2e2a', pants: '#5a4030', glasses: true, scale: 0.97, shoe: '#3a2620'},   // 1939 grad student: mustard sweater vest, round glasses
  georgepj: {skin: '#f2d6bd', hair: '#2a1f1a', hairStyle: 'slick', outfit: 'vest', main: '#7f9ac0', second: '#dfe8f4', accent: '#7f9ac0', pants: '#7f9ac0', glasses: true, scale: 0.97, shoe: '#7a4a3a'},   // same man, blue pajamas + slippers
  george47: {skin: '#f2d6bd', hair: '#2a1f1a', hairStyle: 'slick', outfit: 'suit', main: '#3d4a66', second: '#f4ead6', accent: '#d9a23a', pants: '#2c3449', glasses: true, shoe: '#2a1d1a'},   // 1947: navy suit, mustard tie (callback to the vest)
  prof: {skin: '#f4dcc6', hair: '#d8d4dc', hairStyle: 'part', outfit: 'suit', main: '#7a5a3e', second: '#f4ead6', accent: '#c8432a', pants: '#5a4030', mustache: true, wide: 1.08, shoe: '#2a1d1a'},   // tweed professor, grey hair, red tie
  anne: {skin: '#fbeadb', hair: '#7a3a22', hairStyle: 'wave', outfit: 'dress', main: '#4e8a5a', second: '#f4ead6', accent: '#2f5a3a', scale: 0.95, shoe: '#7a3b22'},   // his wife: green robe-dress
  // 05 desert ice house (ancient Persia): robes, head-wraps, beards
  builder: {skin: '#d9a77e', hair: '#2a1d18', hairStyle: 'part', hat: 'wrap', hatCol: '#efe4cc', hatBand: '#c9b48e', outfit: 'robe', main: '#d8bf8e', second: '#f2e6cc', accent: '#b0502a', pants: '#8a6a48', beard: true, scale: 1.0, shoe: '#6a4a2e'},   // calm builder: sand tunic, rust sash, cream wrap, short beard
  neighbour: {skin: '#e2b48e', hair: '#2a1d18', hairStyle: 'part', hat: 'cap', hatCol: '#a8443a', outfit: 'robe', main: '#3f8a86', second: '#f2e6cc', accent: '#e8c070', stripes: '#e8dcc0', mustache: true, wide: 1.22, scale: 0.96, shoe: '#4a2e1e'},   // round mocker: teal striped robe, red felt cap
  villager: {skin: '#d6a07a', hair: '#2a1d18', hairStyle: 'bob', hat: 'wrap', hatCol: '#4a4e8a', hatBand: '#383c70', outfit: 'robe', main: '#5a5e9a', second: '#e8dcc0', accent: '#d9a23a', scale: 0.95, shoe: '#5a3a22'},   // woman in an indigo wrap
  villkid: {skin: '#d9a77e', hair: '#2a1d18', hairStyle: 'kid', outfit: 'robe', main: '#c8642e', second: '#f2e6cc', accent: '#3f8a86', scale: 0.64, headK: 1.12, shoe: '#5a3a22'},   // kid in an orange tunic
  elder: {skin: '#d9a77e', hair: '#e4e0e6', hairStyle: 'part', hat: 'wrap', hatCol: '#f4f0e6', hatBand: '#d8d0c0', outfit: 'robe', main: '#7a6a8a', second: '#f2e6cc', accent: '#c8642e', beard: true, scale: 0.94, shoe: '#4a2e1e'},   // white-bearded old man, plum robe
  // 06 cobra reward (British-era Delhi): officer, snake charmer, sack farmers, a modern kid
  officer: {skin: '#f4c8b0', hair: '#c8743a', hairStyle: 'part', hat: 'pith', hatCol: '#f2ecdc', hatBand: '#8a6a48', outfit: 'suit', main: '#b8a06a', second: '#e8dcc0', accent: '#d8b040', pants: '#a8905c', mustache: true, scale: 1.06, shoe: '#3a2418'},   // pompous officer: khaki tunic, brass buttons, white pith helmet, ginger handlebar
  charmer: {skin: '#b8835e', hair: '#ecebe6', hairStyle: 'part', hat: 'turban', hatCol: '#e89a2a', hatBand: '#c8641e', outfit: 'robe', main: '#efe6d2', second: '#f6f0e2', accent: '#a8442a', pants: '#e2d6bc', beard: true, scale: 0.9, shoe: '#5a3a22'},   // old charmer: saffron turban, off-white dhoti, rust shawl, white beard
  farmer: {skin: '#a8724e', hair: '#1e1612', hairStyle: 'slick', outfit: 'vest', main: '#e8e0cc', second: '#b03a2e', accent: '#2f5a8a', pants: '#b03a2e', stripes: '#c8b890', mustache: true, scale: 0.97, shoe: '#4a2e1e'},   // sly sack man: striped vest, red-check lungi
  sackman: {skin: '#b8835e', hair: '#1e1612', hairStyle: 'part', hat: 'wrap', hatCol: '#3f8a86', hatBand: '#2e6a66', outfit: 'robe', main: '#d9a23a', second: '#f2e6cc', accent: '#6a3a8a', scale: 0.95, shoe: '#4a2e1e'},   // queue man: mustard kurta, teal wrap
  sackman2: {skin: '#9a6644', hair: '#1e1612', hairStyle: 'part', hat: 'cap', hatCol: '#f2ecdc', outfit: 'robe', main: '#4e7fb0', second: '#f2e6cc', accent: '#e8c070', mustache: true, wide: 1.1, scale: 0.98, shoe: '#4a2e1e'},   // queue man: blue kurta, white cap
  sackboy: {skin: '#b8835e', hair: '#1e1612', hairStyle: 'kid', outfit: 'robe', main: '#c8432a', second: '#f2e6cc', accent: '#3f8a86', scale: 0.64, headK: 1.12, shoe: '#5a3a22'},   // boy dragging a sack bigger than him
  delhiwoman: {skin: '#b8835e', hair: '#1e1612', hairStyle: 'bun', outfit: 'dress', main: '#c8326a', second: '#f2b234', accent: '#f2b234', scale: 0.93, shoe: '#7a3b22'},   // woman in a magenta sari, hops onto a stool
  flykid: {skin: '#f0d2b6', hair: '#7a4a2a', hairStyle: 'kid', outfit: 'kid', main: '#3f9a8c', second: '#f2b234', accent: '#c8432a', scale: 0.64, headK: 1.12, shoe: '#e8e4dc'},   // today: kid in a teal tee with a fly swatter
  // 07 Poynton shared-space (modern British town): engineer, UK highway chief, hi-vis road crew, townsfolk
  poynton_eng: {skin: '#f2d8c2', hair: '#5c3c24', hairStyle: 'part', outfit: 'suit', main: '#586949', second: '#f6eedc', accent: '#d96236', pants: '#323842', glasses: true, beard: true, scale: 0.99, shoe: '#3a241a'},
  uk_chief:    {skin: '#f0d0b4', hair: '#4a4e58', hairStyle: 'part', hat: 'cap', hatCol: '#1f2d48', outfit: 'suit', main: '#25395e', second: '#d8e8f8', accent: '#e5d432', pants: '#1f2d48', hivis: true, mustache: true, wide: 1.1, shoe: '#16181e'},
  uk_mum:      {skin: '#f8e6d6', hair: '#8c3820', hairStyle: 'wave', hat: 'beanie', hatCol: '#c0392b', hatBand: '#f6eedc', outfit: 'dress', main: '#de9635', second: '#f6eedc', accent: '#7a2836', dots: '#faeacc', scale: 0.96, shoe: '#4a261c'},
  uk_nan:      {skin: '#f7eadc', hair: '#cfd4dc', hairStyle: 'bob', hat: 'cloche', hatCol: '#853c54', hatBand: '#e8c488', outfit: 'dress', main: '#588c74', second: '#f8f2e4', accent: '#c88c42', lace: true, glasses: true, scale: 0.94, shoe: '#2c201e'},
  uk_commuter: {skin: '#e4b892', hair: '#9a4a26', hairStyle: 'part', hat: 'cap', hatCol: '#5d4938', outfit: 'suit', main: '#4b5462', second: '#f4ead6', accent: '#2a7a62', pants: '#2f3640', beard: true, wide: 1.06, shoe: '#241c18'},
  uk_crew1:    {skin: '#f0d2b8', hair: '#2e221a', hairStyle: 'part', hat: 'hardhat', hatCol: '#f2cf2c', hatBand: '#e8e8ec', outfit: 'overalls', main: '#e6d62e', second: '#243550', accent: '#f29824', hivis: true, bigArms: true, mustache: true, wide: 1.16, shoe: '#2c221e'},
  uk_crew2:    {skin: '#dcb08a', hair: '#3a281e', hairStyle: 'slick', hat: 'hardhat', hatCol: '#f5f5f2', hatBand: '#e87028', outfit: 'vest', main: '#e66c24', second: '#344864', accent: '#f2cf2c', pants: '#25354c', hivis: true, beard: true, wide: 1.1, shoe: '#2c221e'},
  uk_cyclist:  {skin: '#ecd0b4', hair: '#c89b4e', hairStyle: 'slick', outfit: 'vest', main: '#386ea8', second: '#f4ead6', accent: '#e8b632', pants: '#2f3d52', scale: 0.98, shoe: '#e4e0d8'},
  uk_driver:   {skin: '#f2d6be', hair: '#2e201a', hairStyle: 'part', outfit: 'suit', main: '#8a2e3e', second: '#f4ead6', accent: '#2f6a72', pants: '#2c3442', glasses: true, shoe: '#28262e'},
  uk_kid:      {skin: '#f6e2ce', hair: '#8c4c28', hairStyle: 'kid', hat: 'beanie', hatCol: '#d96236', hatBand: '#f6eedc', outfit: 'kid', main: '#2c6b4a', second: '#324256', accent: '#c8432a', scale: 0.65, headK: 1.12, shoe: '#2e2624'},
  uk_grocer:   {skin: '#f4dcc6', hair: '#4a2b1c', hairStyle: 'bun', outfit: 'dress', main: '#3e8496', second: '#f6eedc', accent: '#9e6c3c', dots: '#e8f4f4', scale: 0.95, shoe: '#4a2e1e'},
  // 08 baggage walk (2000s Texas airport): skinny manager, big boss in a cowboy hat, ramp handlers
  air_mgr:     {skin: '#f2d6be', hair: '#3a2a20', hairStyle: 'slick', outfit: 'vest', main: '#f2efe6', second: '#dfe8f4', accent: '#2f5a8a', pants: '#4a5468', glasses: true, scale: 0.99, wide: 0.9, shoe: '#2a1d1a'},
  tx_boss:     {skin: '#eec6a4', hair: '#9a9690', hairStyle: 'part', hat: 'cowboy', hatCol: '#d2a868', hatBand: '#5a3a22', outfit: 'suit', main: '#e2d4b4', second: '#f6f0e2', accent: '#8a2e2a', pants: '#6a5038', mustache: true, wide: 1.24, scale: 1.04, shoe: '#4a2e1e'},
  air_hand1:   {skin: '#c8946c', hair: '#1e1612', hairStyle: 'part', hat: 'cap', hatCol: '#26324e', outfit: 'overalls', main: '#f29824', second: '#26324e', accent: '#e8e8ec', hivis: true, bigArms: true, wide: 1.12, shoe: '#2c221e'},
  air_hand2:   {skin: '#f0d2b8', hair: '#7a4a2a', hairStyle: 'slick', outfit: 'vest', main: '#e6d62e', second: '#26324e', accent: '#f29824', pants: '#26324e', hivis: true, beard: true, wide: 1.08, shoe: '#2c221e'},
  air_flyer:   {skin: '#d8a47c', hair: '#c8c4be', hairStyle: 'part', hat: 'fedora', hatCol: '#3a3e48', hatBand: '#b8862e', outfit: 'suit', main: '#6a7484', second: '#f6f2ea', accent: '#d8a030', pants: '#3a404c', mustache: true, glasses: true, wide: 1.14, shoe: '#1e1a18'},
  air_mom:     {skin: '#9a6a4a', hair: '#1e1612', hairStyle: 'bun', outfit: 'dress', main: '#d6457a', second: '#fbeef0', accent: '#2a5a8a', dots: '#f8c8d8', scale: 0.96, shoe: '#3a2420'},
  air_kid:     {skin: '#9a6a4a', hair: '#1e1612', hairStyle: 'kid', hat: 'cap', hatCol: '#e8b632', outfit: 'kid', main: '#e05a2a', second: '#2a4a6a', accent: '#f2d22c', scale: 0.64, headK: 1.12, shoe: '#f0ece4'},
  air_walker:  {skin: '#f0cfae', hair: '#c8742e', hairStyle: 'slick', outfit: 'vest', main: '#5c8a3a', second: '#f2ece0', accent: '#e8b632', pants: '#8a7454', beard: true, wide: 1.04, shoe: '#6a4a2a'},
  air_student: {skin: '#f4d8bc', hair: '#e8c060', hairStyle: 'wave', hat: 'beanie', hatCol: '#6a4ab0', hatBand: '#f4ead6', outfit: 'vest', main: '#8a62c0', second: '#f4ead6', accent: '#2ab0a0', pants: '#2a3a5a', scale: 0.95, shoe: '#f0ece4'},
  air_gran:    {skin: '#e8c4a0', hair: '#f2f0ee', hairStyle: 'bun', outfit: 'dress', main: '#2a8a9a', second: '#fff6e8', accent: '#e06a3a', dots: '#f8e0c0', lace: true, glasses: true, scale: 0.93, shoe: '#3a2a22'},
  air_packer:  {skin: '#c08860', hair: '#2a1c14', hairStyle: 'slick', outfit: 'vest', main: '#e0782a', second: '#2c3a4a', accent: '#f6eedc', pants: '#3a6a8a', glasses: true, shoe: '#c8c2b8'},
  air_intern:  {skin: '#e8c0a0', hair: '#d8b050', hairStyle: 'part', outfit: 'suit', main: '#3a5a8a', second: '#f4f0e6', accent: '#e8b632', pants: '#2a2f3a', scale: 0.97, wide: 0.94, shoe: '#e8e4dc'},
  air_exec:    {skin: '#f0d4bc', hair: '#1e1612', hairStyle: 'slick', outfit: 'suit', main: '#1f2a44', second: '#f6f2ea', accent: '#c8432a', pants: '#1f2a44', scale: 1.02, wide: 0.96, shoe: '#16161c'},
  vg_mayor:   {skin: '#f2d2b4', hair: '#b9b6b8', hairStyle: 'part', outfit: 'suit', main: '#2f8a4a', second: '#f4ead6', accent: '#e0332a', pants: '#2c2f33', mustache: true, glasses: true, shoe: '#2a1d1a', nose: 'round', bags: true, wide: 1.38, scale: 0.92, headK: 1.12},   // 09: stout mayor, green jacket, red-white-green sash feel
  vg_neigh:   {skin: '#e6b996', hair: '#4a3a2a', hairStyle: 'part', hat: 'cap', hatCol: '#e8a020', outfit: 'vest', main: '#cf3a2a', second: '#e8dcc0', accent: '#d9a23a', pants: '#4a4a3a', mustache: true, shoe: '#3a2a1e', nose: 'long', bucks: true, wide: 0.9, scale: 1.1, headK: 0.96},   // 09: the sneering neighbour, maroon wool vest
  vg_eng:     {skin: '#f4dcc6', hair: '#2a1f1a', hairStyle: 'slick', hat: 'hardhat', hatCol: '#f08a24', outfit: 'vest', main: '#f0f03a', second: '#f4ead6', accent: '#2c3449', pants: '#2c3449', glasses: true, hivis: true, shoe: '#4a3a2a', nose: 'button', bigGlasses: true, wide: 1.0, scale: 1.04, headK: 1.0},   // 09: the mirror designer, orange hard hat, hi-vis
  vg_nonna:   {skin: '#f4dcc6', hair: '#e0dde6', hairStyle: 'bun', outfit: 'dress', main: '#2b2f7a', second: '#f4ead6', accent: '#f08a24', lace: true, glasses: true, shoe: '#2a1d1a', nose: 'hook', bags: true, wide: 0.95, scale: 0.9, headK: 1.0},   // 09: old woman in black with a rust shawl
  vg_kid:     {skin: '#f2d6bd', hair: '#7a4a2a', hairStyle: 'kid', hat: 'beanie', hatCol: '#1f7fe0', outfit: 'kid', main: '#ee3328', second: '#f4ead6', accent: '#2f6fb0', shoe: '#3a2620', nose: 'button', freckles: true, headK: 1.28},   // 09: kid in a red puffer + blue beanie
  vg_baker:   {skin: '#f0cfb0', hair: '#3a2a22', hairStyle: 'part', hat: 'cap', hatCol: '#f4f0e6', outfit: 'vest', main: '#f4f0e6', second: '#e8dcc0', accent: '#6a8ab0', pants: '#5a5a66', apron: true, shoe: '#3a2a1e', nose: 'round', freckles: true, wide: 1.45, scale: 0.98, headK: 1.18},   // 09: baker in whites
  vg_girl:    {skin: '#f8e6d6', hair: '#e07a1e', hairStyle: 'bob', outfit: 'kid', main: '#16b070', second: '#f4ead6', accent: '#e8c040', shoe: '#6a3a22', nose: 'button', freckles: true, headK: 1.18},   // 09: ginger girl in a green coat
  vg_work:    {skin: '#e2b48e', hair: '#2a1d18', hairStyle: 'part', hat: 'beanie', hatCol: '#e8e4dc', outfit: 'overalls', main: '#2f6fd0', second: '#d9a23a', accent: '#f08a24', hivis: true, bigArms: true, beard: true, shoe: '#4a3a2a', shades: true, nose: 'long', wide: 1.22, scale: 1.12, headK: 1.0},   // 09: mountain worker, white beanie, overalls
  // 10 sunday scorecard (1904 Brooklyn): period-authentic hats & uniforms
  lk_filmer: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#6b3a26', main: '#2fae8f', second: '#f5ecd6', accent: '#f2b632', shoe: '#f0ece4', scale: 1.04, rc: {hair: 'tuft', fit: 'hoodie', up3d: true}},   // 12
  lk_usher: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#8a3a1c', main: '#8e1f3a', second: '#f7f0e2', accent: '#f0b63a', pants: '#2a2236', shoe: '#1c1a22', scale: 0.98, wide: 0.95, rc: {hair: 'crop', fit: 'waistcoat', hat: 'pillbox'}},   // 12
  lk_proj: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#9a98a4', main: '#c9643a', second: '#3b5b86', accent: '#f0b63a', shoe: '#4a3222', scale: 0.98, wide: 1.28, headK: 1.03, rc: {hair: 'bald', fit: 'apron', stache: 'walrus'}},   // 12
  lk_tech: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#c4522a', main: '#eef1f4', second: '#2f7fb0', accent: '#f0a030', shoe: '#2f7fb0', scale: 0.96, wide: 0.95, rc: {hair: 'curly', fit: 'labcoat', specs: 'round', phones: true}},   // 12
  lk_boss: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#b9bcc8', main: '#33416e', second: '#f7f3ea', accent: '#d8952c', shoe: '#1c1a22', scale: 1.1, wide: 1.1, rc: {hair: 'swoop', fit: 'suit', stache: 'thin'}},   // 12
  lk_aud1: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#3a2418', main: '#e2553c', second: '#f7f0e2', accent: '#ffd34a', pants: '#34486e', shoe: '#f0ece4', scale: 0.84, headK: 1.12, rc: {hair: 'bowl', fit: 'tee'}},   // 12
  lk_aud2: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#b7a3cf', main: '#5a8f5c', second: '#f3dfe4', accent: '#f0b63a', shoe: '#3a2a22', scale: 0.93, wide: 1.08, rc: {hair: 'bob', fit: 'cardigan', specs: 'square'}},   // 12
  lk_aud3: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#5a3a28', main: '#d8a23a', second: '#f7f0e2', accent: '#8e1f3a', shoe: '#3a2a22', scale: 1.02, wide: 1.12, rc: {hair: 'crop', fit: 'hoodie'}},   // 12
  lk_aud4: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#1f1a26', main: '#c25a8a', second: '#f7f0e2', accent: '#f0b63a', shoe: '#3a2a22', scale: 0.95, rc: {hair: 'bun', fit: 'cardigan'}},   // 12
  lk_ch1: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'robe', hair: '#4a2c1e', main: '#3458b8', second: '#f8f3e6', accent: '#f0bb3c', shoe: '#1c1a22', scale: 1.06, rc: {hair: 'crop', fit: 'robe'}},   // 12
  lk_ch2: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'robe', hair: '#1f1a26', main: '#3458b8', second: '#f8f3e6', accent: '#f0bb3c', shoe: '#1c1a22', scale: 0.96, rc: {hair: 'bun', fit: 'robe'}},   // 12
  lk_ch3: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'robe', hair: '#d9a63c', main: '#3458b8', second: '#f8f3e6', accent: '#f0bb3c', shoe: '#1c1a22', scale: 0.95, rc: {hair: 'long', fit: 'robe'}},   // 12
  lk_ch4: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'robe', hair: '#7c7a86', main: '#3458b8', second: '#f8f3e6', accent: '#f0bb3c', shoe: '#1c1a22', scale: 1.0, wide: 1.2, rc: {hair: 'bald', stache: 'thin', fit: 'robe'}},   // 12
  lk_ch5: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'robe', hair: '#a34a24', main: '#3458b8', second: '#f8f3e6', accent: '#f0bb3c', shoe: '#1c1a22', scale: 0.99, rc: {hair: 'swoop', fit: 'robe'}},   // 12
  lk_solo: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'robe', hair: '#e8c25a', main: '#3458b8', second: '#f8f3e6', accent: '#f0bb3c', shoe: '#1c1a22', scale: 1.0, wide: 1.1, headK: 1.1, rc: {hair: 'bowl', specs: 'round', fit: 'robe'}},   // 12
  lk_cond: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#f1efec', main: '#26263a', second: '#f8f4ea', accent: '#c8323c', shoe: '#16161c', scale: 1.04, wide: 0.95, rc: {hair: 'wild', fit: 'tails'}},   // 12
  ls_ran: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#5a3226', main: '#e8952e', second: '#3c4668', accent: '#e8e2d4', pants: '#c87a22', shoe: '#3c4668', scale: 1.0, wide: 1.08, rc: {hair: 'slick', fit: 'flight', beard: 'goatee'}},   // 14
  ls_hero: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#5a3226', main: '#7a58d0', second: '#d8894a', accent: '#8af0ff', pants: '#5c40a4', shoe: '#d8894a', scale: 1.08, wide: 1.16, rc: {hair: 'slick', fit: 'armor', beard: 'goatee'}},   // 14
  ls_v1: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#e2b860', main: '#2f8f8a', second: '#e8dcc0', accent: '#ffd86a', pants: '#226a68', shoe: '#e8dcc0', scale: 1.02, wide: 1.1, rc: {hair: 'crop', fit: 'armor', beard: 'goatee', specs: 'square'}},   // 14
  ls_v2: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#b8b2c4', main: '#3f63b8', second: '#c8ccd8', accent: '#ff9a5a', pants: '#2f4a8c', shoe: '#c8ccd8', scale: 1.12, wide: 1.28, rc: {hair: 'bald', fit: 'armor', beard: 'goatee'}},   // 14
  ls_v3: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#c8502c', main: '#5a9a48', second: '#f0d9a0', accent: '#9affc0', pants: '#447a38', shoe: '#f0d9a0', scale: 0.92, wide: 1.06, rc: {hair: 'curly', fit: 'armor', beard: 'goatee'}},   // 14
  ls_v4: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#2a2036', main: '#d0587a', second: '#4a3a5c', accent: '#ffe08a', pants: '#a8405e', shoe: '#4a3a5c', scale: 0.98, wide: 0.98, rc: {hair: 'long', fit: 'armor'}},   // 14
  ls_cap1: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#f0ece6', main: '#2c3f78', second: '#fbf6ec', accent: '#f0b63a', pants: '#24325e', shoe: '#1c1a22', scale: 1.06, wide: 1.22, rc: {hair: 'crop', fit: 'navy', hat: 'captain', stache: 'walrus'}},   // 14
  ls_cap2: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#8a4a2c', main: '#a83244', second: '#fbf6ec', accent: '#f0b63a', pants: '#4a2436', shoe: '#1c1a22', scale: 1.0, wide: 1.0, rc: {hair: 'bob', fit: 'navy', hat: 'captain'}},   // 14
  ls_cap3: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#2e2a3a', main: '#2f7a5c', second: '#fbf6ec', accent: '#e8e2d4', pants: '#245a46', shoe: '#1c1a22', scale: 1.1, wide: 1.1, rc: {hair: 'crop', fit: 'navy', hat: 'captain', stache: 'thin'}},   // 14
  ls_boat: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#d2783c', main: '#f3efe4', second: '#8fd0e8', accent: '#e0a030', pants: '#f3efe4', shoe: '#8a5a34', scale: 0.96, wide: 1.26, rc: {hair: 'crop', fit: 'navy', hat: 'captain', specs: 'shades'}},   // 14
  ls_doom: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#3d4354', main: '#2a5a44', second: '#a9b2c8', accent: '#59657f', pants: '#2a2a3c', shoe: '#3b3350', scale: 1.3, wide: 1.24, rc: {hair: 'bald', fit: 'armor', mask: 'horn', cape: '#1c6a44'}},   // 14
  dm_steve: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#d9a552', main: '#3a5f96', second: '#f3ead2', accent: '#f0b63a', pants: '#2c3350', shoe: '#6a3a22', scale: 1.08, wide: 1.1, rc: {hair: 'combed', fit: 'field', beard: 'stubble'}},   // 13
  dm_judge: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'robe', hair: '#e9e4da', main: '#2a2430', second: '#f8f3e6', accent: '#c8323c', shoe: '#1c1a22', scale: 1.08, wide: 1.1, rc: {hair: 'wig', fit: 'robe', beard: 'stubble'}},   // 13
  dm_doom: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#3d4354', main: '#1f6b46', second: '#6c7486', accent: '#d69a3a', shoe: '#2c303c', scale: 1.24, wide: 1.2, rc: {hair: 'bald', fit: 'dread', mask: true, cape: '#17502f'}},   // 13
  dm_thor: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#c8702c', main: '#54505e', second: '#5a3520', accent: '#e0a43c', shoe: '#4a3022', scale: 1.2, wide: 1.3, rc: {hair: 'mane', fit: 'storm', beard: 'full', cape: '#a52a34'}},   // 13
  dm_peggy: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#6a3420', main: '#c8404a', second: '#f8dcc8', accent: '#2c3350', shoe: '#7a2430', scale: 0.98, wide: 0.92, rc: {hair: 'waves', fit: 'dress'}},   // 13
  dm_honest: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#7a5a44', main: '#e0a030', second: '#f8f3e6', accent: '#2f8f8a', pants: '#5a4a62', shoe: '#5a3222', scale: 0.9, wide: 1.2, headK: 1.06, rc: {hair: 'bowl', fit: 'knit', specs: 'round'}},   // 13
  dm_jur1: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#8a86a0', main: '#6a4a8a', second: '#f3dfe4', accent: '#2c3350', shoe: '#3a2a22', scale: 0.92, wide: 1.1, rc: {hair: 'bun', fit: 'dress', specs: 'square'}},   // 13
  dm_jur2: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#2a2030', main: '#3f8f6a', second: '#f8f3e6', accent: '#e0a030', pants: '#33405e', shoe: '#3a2a22', scale: 1.02, wide: 1.2, rc: {hair: 'crop', fit: 'knit', stache: 'walrus'}},   // 13
  dm_jur3: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#d2582c', main: '#e07a3c', second: '#f8f3e6', accent: '#2f6f9a', pants: '#34486e', shoe: '#f0ece4', scale: 0.96, rc: {hair: 'tuft', fit: 'tee'}},   // 13
  dm_jur4: {skin: '#f7e4d2', hairStyle: 'part', outfit: 'suit', hair: '#e6c46a', main: '#3c8fb0', second: '#f8f3e6', accent: '#c8323c', shoe: '#3a2a22', scale: 0.97, rc: {hair: 'waves', fit: 'dress'}},   // 13
  sc_charlie: {skin: '#f2d2b4', hair: '#5a4230', hairStyle: 'part', hat: 'bowler', hatCol: '#2e2420', hatBand: '#d83428', outfit: 'suit', main: '#1f58b8', second: '#f4ead6', accent: '#d83428', pants: '#1a428a', stripes: '#7aa4e8', watchChain: true, mustache: true, nose: 'round', wide: 1.32, scale: 0.98, headK: 1.12, shoe: '#2a1d1a'},
  sc_insp:    {skin: '#e8be9c', hair: '#2a2224', hairStyle: 'slick', hat: 'tophat', hatCol: '#1e1c24', hatBand: '#b82834', outfit: 'suit', main: '#2e2c38', second: '#f4ead6', accent: '#b82834', pants: '#1e1c24', nose: 'hook', bucks: true, bags: true, glasses: true, wide: 0.88, scale: 1.08, headK: 0.96, shoe: '#18161a'},
  sc_usher:   {skin: '#f6dec6', hair: '#7a4a2a', hairStyle: 'part', hat: 'boater', hatCol: '#f0cf78', hatBand: '#d83428', outfit: 'vest', main: '#f6eed8', second: '#f8f4e8', accent: '#d83428', pants: '#243450', stripes: '#d83428', nose: 'button', freckles: true, wide: 1.04, scale: 1.0, headK: 1.06, shoe: '#3a2620'},
  sc_fan1:    {skin: '#e8c09c', hair: '#3a281e', hairStyle: 'part', hat: 'boater', hatCol: '#e4be68', hatBand: '#20488a', outfit: 'vest', main: '#d85c2a', second: '#f2ead8', accent: '#20488a', pants: '#4a463a', stripes: '#f4e6cc', mustache: true, nose: 'round', wide: 1.18, scale: 1.02, headK: 1.04, shoe: '#3a2a1e'},
  sc_fan2:    {skin: '#f8e6d6', hair: '#b84e24', hairStyle: 'wave', hat: 'cloche', hatCol: '#f2e4c8', hatBand: '#1a9a7a', outfit: 'dress', main: '#1a9a7a', second: '#f6efe0', accent: '#e8b838', dots: '#f6efe0', lace: true, nose: 'button', freckles: true, wide: 0.95, scale: 0.94, headK: 1.02, shoe: '#4a261c'},
  sc_batter:  {skin: '#f0d0b2', hair: '#2a1f1a', hairStyle: 'slick', hat: 'ballcap', hatCol: '#f4f0e4', hatBand: '#1e60d0', outfit: 'vest', main: '#f4f0e4', second: '#1e60d0', accent: '#d83428', pants: '#f4f0e4', stripes: '#1e60d0', jersey: true, nose: 'long', bigArms: true, wide: 1.1, scale: 1.04, headK: 1.0, shoe: '#2a1d1a'},
  sc_cop:     {skin: '#eec6a4', hair: '#4a3a2a', hairStyle: 'part', hat: 'cophelmet', hatCol: '#1e2c5a', hatBand: '#e8b828', outfit: 'suit', main: '#1e2c5a', second: '#e8ecf4', accent: '#e8b828', pants: '#1e2c5a', badge: true, mustache: true, bags: true, wide: 1.24, scale: 1.06, headK: 1.04, shoe: '#16161c'},
  sc_judge:   {skin: '#f4dcc6', hair: '#e8e4ec', hairStyle: 'part', outfit: 'robe', main: '#22202a', second: '#f8f4ea', accent: '#e8b828', pants: '#22202a', jabot: true, nose: 'hook', bigGlasses: true, wide: 1.14, scale: 1.0, headK: 1.14, shoe: '#18161a'},
  jr_emperor: {skin: '#e9c49a', hair: '#1c1a1e', hairStyle: 'part', hat: 'mortar', hatCol: '#1a1418', hatBand: '#e0b030', outfit: 'robe', main: '#e0a824', second: '#7a1c22', accent: '#b8262e', pants: '#a87a14', goatee: true, mustache: true, nose: 'button', wide: 1.3, scale: 1.04, headK: 1.12, shoe: '#2a1810', hanfu: true, roundel: true, trim: '#7a1c22'},
  jr_inventor: {skin: '#efcfa8', hair: '#2a2420', hairStyle: 'bun', outfit: 'robe', main: '#2f6f6a', second: '#e6dcc0', accent: '#c9a24a', pants: '#244e4c', goatee: true, nose: 'long', wide: 0.9, scale: 0.97, headK: 1.0, shoe: '#2a2018', hanfu: true, trim: '#c9a24a'},
  jr_court1: {skin: '#e6bf98', hair: '#2a2024', hairStyle: 'part', hat: 'mortar', hatCol: '#2a2438', hatBand: '#8a5ac0', outfit: 'robe', main: '#5a3f94', second: '#eadfc8', accent: '#d8b24a', pants: '#3b2a66', mustache: true, nose: 'hook', wide: 1.1, scale: 1.0, headK: 1.05, shoe: '#241a22', hanfu: true, trim: '#d8b24a'},
  jr_court2: {skin: '#f2d4b8', hair: '#1c1618', hairStyle: 'bun', outfit: 'dress', main: '#d9602c', second: '#f4e6c8', accent: '#e8c455', pants: '#8a3a1c', nose: 'button', wide: 0.96, scale: 0.96, headK: 1.0, shoe: '#2a1a14', hanfu: true, trim: '#7a2a1c'},
  jr_guard1: {skin: '#d9a676', hair: '#1a1618', hairStyle: 'kid', hat: 'helm', hatCol: '#a6acb8', hatBand: '#d8b040', outfit: 'vest', main: '#3a4a7a', second: '#d8c8a0', accent: '#d8b040', pants: '#3a2c22', nose: 'button', wide: 1.2, scale: 1.08, headK: 1.0, shoe: '#2a1c14', armor: true, sleeves: true, trim: '#b4bccb'},
  jr_court3: {skin: '#dcae86', hair: '#241c1c', hairStyle: 'part', hat: 'mortar', hatCol: '#1c3a52', hatBand: '#d8b24a', outfit: 'robe', main: '#2a6a9a', second: '#eadfc8', accent: '#d8b24a', pants: '#1c4a6a', goatee: true, nose: 'button', wide: 1.2, scale: 1.0, headK: 1.05, shoe: '#241a22', hanfu: true, trim: '#d8b24a'},
  jr_court4: {skin: '#f0d0b0', hair: '#2a1c18', hairStyle: 'bob', outfit: 'dress', main: '#8a3a7a', second: '#f4e6c8', accent: '#e8c455', pants: '#5a2650', nose: 'button', wide: 0.94, scale: 0.95, headK: 1.0, shoe: '#2a1a14', hanfu: true, trim: '#5a2650'},
  jr_guard2: {skin: '#e0b488', hair: '#1a1618', hairStyle: 'kid', hat: 'helm', hatCol: '#a6acb8', hatBand: '#d8b040', outfit: 'vest', main: '#3a4a7a', second: '#d8c8a0', accent: '#d8b040', pants: '#3a2c22', mustache: true, nose: 'button', wide: 0.92, scale: 1.02, headK: 1.0, shoe: '#2a1c14', armor: true, sleeves: true, trim: '#b4bccb'},
};

// ---------- SHAPE language per character (see review_shape/SHAPE_GUIDE.md) ----------
/** head: w/h = width/height factor, jaw = widening toward the chin (+) or egg-narrowing (-), sq = superellipse exponent (2 = ellipse,
 *  >2 = squarer jaw), sk = shear (head leans, asymmetry). body: lean = top shift (front view), belly = front bulge (side view).
 *  hat: tilt (rad, front view; + = clockwise on screen). */
type Shape = {w: number; h: number; jaw: number; sq: number; sk: number; lean: number; tilt: number};
export const SHAPES: Record<Who, Shape> = {   // FACES: all heads are balls now (h:w 0.95-1.0, sq 2.0-2.45, widest at the cheeks)
  goldman:    {w: 1.03, h: 0.97, jaw: 0.1, sq: 2.2, sk: 0.03, lean: 0.018, tilt: 0.1},       // dumpling, proud
  woman:      {w: 1.0, h: 0.98, jaw: -0.04, sq: 2.05, sk: -0.03, lean: -0.014, tilt: 0.18},  // round egg, pert cloche
  man:        {w: 1.05, h: 0.97, jaw: 0.12, sq: 2.45, sk: 0.02, lean: 0.0, tilt: -0.13},     // squarish ball, strong
  grandma:    {w: 1.02, h: 0.96, jaw: 0.14, sq: 2.05, sk: -0.02, lean: 0.022, tilt: 0.0},    // soft pear
  youngman:   {w: 1.05, h: 0.96, jaw: 0.06, sq: 2.3, sk: 0.04, lean: -0.022, tilt: -0.2},   // v12: wider, squarer, fuller jaw (RC heads; user: "too round circle")
  youngwoman: {w: 1.04, h: 0.95, jaw: 0.0, sq: 2.2, sk: -0.03, lean: 0.018, tilt: 0.0},   // v12: wider, squarer, fuller jaw (RC heads; user: "too round circle")
  shopper:    {w: 1.02, h: 0.98, jaw: 0.03, sq: 2.1, sk: 0.025, lean: 0.014, tilt: -0.16},   // round
  shopper2:   {w: 1.03, h: 0.98, jaw: 0.08, sq: 2.35, sk: -0.03, lean: -0.018, tilt: 0.14},  // squarish
  kid:        {w: 1.02, h: 0.97, jaw: 0.04, sq: 2.0, sk: 0.03, lean: 0.0, tilt: -0.22},      // round, cap askew
  magee:      {w: 0.99, h: 1.0, jaw: -0.03, sq: 2.2, sk: -0.04, lean: 0.022, tilt: -0.08},   // ball, inventor
  preacher:   {w: 0.98, h: 1.0, jaw: -0.05, sq: 2.3, sk: 0.02, lean: -0.011, tilt: 0.0},     // narrowest ball, stiff
  rancher:    {w: 1.05, h: 0.97, jaw: 0.14, sq: 2.45, sk: 0.03, lean: 0.018, tilt: 0.16},    // wide square jaw
  cop:        {w: 1.03, h: 0.98, jaw: 0.1, sq: 2.35, sk: 0.0, lean: 0.0, tilt: 0.0},         // square jaw, upright
  teen:       {w: 1.04, h: 0.96, jaw: 0.04, sq: 2.25, sk: 0.03, lean: 0.02, tilt: 0.0},   // v12: wider, squarer, fuller jaw (RC heads; user: "too round circle")
  judge:      {w: 0.99, h: 1.0, jaw: 0.04, sq: 2.25, sk: -0.02, lean: -0.01, tilt: 0.0},     // stern ball
  gamer:      {w: 1.0, h: 1.0, jaw: -0.02, sq: 2.1, sk: 0.03, lean: 0.015, tilt: 0.0},
  boss:       {w: 1.05, h: 0.97, jaw: 0.08, sq: 2.2, sk: -0.02, lean: -0.01, tilt: 0.05},
  george:     {w: 1.05, h: 0.95, jaw: 0.07, sq: 2.3, sk: 0.03, lean: 0.015, tilt: 0.0},   // v12: wider, squarer, fuller jaw (RC heads; user: "too round circle")
  georgepj:   {w: 1.05, h: 0.95, jaw: 0.07, sq: 2.3, sk: 0.03, lean: 0.015, tilt: 0.0},   // v12: wider, squarer, fuller jaw (RC heads; user: "too round circle")
  george47:   {w: 1.06, h: 0.95, jaw: 0.09, sq: 2.32, sk: 0.03, lean: 0.0, tilt: 0.0},   // v12: wider, squarer, fuller jaw (RC heads; user: "too round circle")
  prof:       {w: 1.03, h: 0.98, jaw: 0.08, sq: 2.3, sk: -0.03, lean: -0.012, tilt: 0.0},
  anne:       {w: 1.04, h: 0.95, jaw: 0.02, sq: 2.2, sk: -0.02, lean: 0.015, tilt: 0.0},   // v12: wider, squarer, fuller jaw (RC heads; user: "too round circle")
  builder:    {w: 1.0, h: 0.98, jaw: 0.03, sq: 2.3, sk: 0.01, lean: 0.01, tilt: 0.0},
  neighbour:  {w: 1.08, h: 0.95, jaw: 0.05, sq: 2.1, sk: -0.02, lean: -0.02, tilt: 0.05},
  villager:   {w: 1.0, h: 0.96, jaw: 0.02, sq: 2.2, sk: 0.0, lean: 0.01, tilt: 0.0},
  villkid:    {w: 1.0, h: 0.97, jaw: 0.0, sq: 2.1, sk: 0.0, lean: 0.0, tilt: 0.0},
  elder:      {w: 0.98, h: 0.98, jaw: 0.03, sq: 2.3, sk: 0.02, lean: 0.03, tilt: 0.0},
  officer:    {w: 1.02, h: 1.04, jaw: 0.06, sq: 2.4, sk: 0.0, lean: -0.03, tilt: -0.04},
  charmer:    {w: 0.94, h: 1.0, jaw: -0.02, sq: 2.0, sk: 0.03, lean: 0.04, tilt: 0.03},
  farmer:     {w: 0.96, h: 1.02, jaw: 0.04, sq: 2.2, sk: -0.03, lean: 0.02, tilt: 0.06},
  sackman:    {w: 1.0, h: 0.98, jaw: 0.02, sq: 2.2, sk: 0.01, lean: 0.0, tilt: 0.0},
  sackman2:   {w: 1.06, h: 0.96, jaw: 0.05, sq: 2.1, sk: -0.02, lean: 0.0, tilt: 0.02},
  sackboy:    {w: 1.0, h: 0.97, jaw: 0.0, sq: 2.1, sk: 0.0, lean: 0.0, tilt: 0.0},
  delhiwoman: {w: 0.96, h: 1.0, jaw: -0.02, sq: 2.0, sk: 0.0, lean: 0.0, tilt: 0.0},
  flykid:     {w: 1.0, h: 0.97, jaw: 0.0, sq: 2.1, sk: 0.0, lean: 0.0, tilt: 0.0},
  poynton_eng:{w: 1.04, h: 0.97, jaw: 0.06, sq: 2.3, sk: 0.02, lean: 0.015, tilt: 0.0},
  uk_chief:   {w: 1.04, h: 0.98, jaw: 0.12, sq: 2.4, sk: 0.0, lean: 0.0, tilt: 0.0},
  uk_mum:     {w: 1.01, h: 0.97, jaw: -0.02, sq: 2.1, sk: -0.02, lean: -0.01, tilt: 0.14},
  uk_nan:     {w: 1.02, h: 0.96, jaw: 0.12, sq: 2.08, sk: -0.02, lean: 0.02, tilt: -0.08},
  uk_commuter:{w: 1.03, h: 0.98, jaw: 0.08, sq: 2.32, sk: -0.02, lean: -0.015, tilt: 0.12},
  uk_crew1:   {w: 1.06, h: 0.97, jaw: 0.13, sq: 2.45, sk: 0.02, lean: 0.0, tilt: -0.06},
  uk_crew2:   {w: 1.05, h: 0.97, jaw: 0.12, sq: 2.4, sk: 0.02, lean: 0.015, tilt: 0.08},
  uk_cyclist: {w: 1.04, h: 0.96, jaw: 0.04, sq: 2.25, sk: 0.03, lean: -0.018, tilt: 0.0},
  uk_driver:  {w: 1.01, h: 0.99, jaw: 0.0, sq: 2.18, sk: 0.02, lean: 0.012, tilt: 0.0},
  uk_kid:     {w: 1.02, h: 0.97, jaw: 0.02, sq: 2.04, sk: 0.02, lean: 0.0, tilt: -0.15},
  uk_grocer:  {w: 1.01, h: 0.98, jaw: 0.02, sq: 2.12, sk: 0.02, lean: 0.01, tilt: 0.0},
  air_mgr:    {w: 0.94, h: 1.03, jaw: -0.03, sq: 2.1, sk: 0.02, lean: -0.02, tilt: 0.0},
  tx_boss:    {w: 1.08, h: 0.96, jaw: 0.14, sq: 2.5, sk: -0.02, lean: 0.03, tilt: -0.05},
  air_hand1:  {w: 1.05, h: 0.97, jaw: 0.1, sq: 2.35, sk: 0.02, lean: 0.0, tilt: 0.08},
  air_hand2:  {w: 1.03, h: 0.98, jaw: 0.08, sq: 2.3, sk: -0.02, lean: 0.01, tilt: 0.0},
  air_flyer:  {w: 1.06, h: 0.97, jaw: 0.12, sq: 2.4, sk: 0.02, lean: 0.02, tilt: -0.04},
  air_mom:    {w: 1.0, h: 1.0, jaw: 0.0, sq: 2.2, sk: -0.02, lean: 0.01, tilt: 0.04},
  air_kid:    {w: 1.02, h: 0.98, jaw: -0.02, sq: 2.1, sk: 0.0, lean: 0.0, tilt: 0.0},
  air_walker: {w: 1.02, h: 0.99, jaw: 0.06, sq: 2.3, sk: -0.02, lean: -0.01, tilt: 0.06},
  air_student: {w: 1.03, h: 0.96, jaw: 0.0, sq: 2.2, sk: 0.03, lean: 0.015, tilt: 0.0},
  air_gran:   {w: 1.0, h: 0.98, jaw: 0.04, sq: 2.2, sk: -0.02, lean: 0.03, tilt: -0.05},
  air_packer: {w: 0.98, h: 1.02, jaw: -0.02, sq: 2.15, sk: 0.02, lean: 0.0, tilt: 0.03},
  air_intern: {w: 0.97, h: 1.02, jaw: -0.03, sq: 2.1, sk: 0.02, lean: 0.01, tilt: 0.0},
  air_exec:   {w: 1.0, h: 1.01, jaw: 0.02, sq: 2.25, sk: -0.01, lean: -0.01, tilt: 0.0},
  vg_mayor: {w: 1.22, h: 0.88, jaw: 0.16, sq: 2.1, sk: -0.02, lean: -0.01, tilt: 0.04},
  vg_neigh: {w: 0.84, h: 1.14, jaw: -0.14, sq: 2.7, sk: 0.05, lean: -0.03, tilt: 0.06},
  vg_eng: {w: 1.1, h: 0.98, jaw: 0.14, sq: 3.0, sk: 0.0, lean: 0.015, tilt: 0.0},
  vg_nonna: {w: 0.88, h: 1.1, jaw: -0.16, sq: 2.0, sk: 0.0, lean: 0.03, tilt: 0.02},
  vg_kid: {w: 1.1, h: 1.0, jaw: 0.02, sq: 2.0, sk: 0.0, lean: 0.0, tilt: 0.0},
  vg_baker: {w: 1.3, h: 0.92, jaw: 0.22, sq: 2.0, sk: 0.0, lean: -0.01, tilt: 0.02},
  vg_girl: {w: 0.95, h: 1.04, jaw: -0.08, sq: 2.0, sk: 0.0, lean: 0.0, tilt: 0.0},
  vg_work: {w: 1.12, h: 1.1, jaw: 0.2, sq: 3.2, sk: 0.02, lean: 0.0, tilt: 0.0},
  lk_filmer: {w: 1.0, h: 1.0, jaw: 0.02, sq: 2.15, sk: 0.0, lean: 0.0, tilt: 0.0},
  lk_usher: {w: 1.02, h: 0.97, jaw: 0, sq: 2.1, sk: 0.0, lean: 0.0, tilt: 0.0},
  lk_proj: {w: 1.1, h: 0.95, jaw: 0.1, sq: 2.25, sk: 0.0, lean: 0.0, tilt: 0.0},
  lk_tech: {w: 1.0, h: 0.99, jaw: 0, sq: 2.05, sk: 0.0, lean: 0.0, tilt: 0.0},
  lk_boss: {w: 1.02, h: 1.02, jaw: 0.1, sq: 2.35, sk: 0.0, lean: 0.0, tilt: 0.0},
  lk_aud1: {w: 1.06, h: 0.96, jaw: 0.02, sq: 2.1, sk: 0.0, lean: 0.0, tilt: 0.0},
  lk_aud2: {w: 1.0, h: 0.98, jaw: 0.05, sq: 2.1, sk: 0.0, lean: 0.0, tilt: 0.0},
  lk_aud3: {w: 1.05, h: 0.97, jaw: 0.05, sq: 2.2, sk: 0.0, lean: 0.0, tilt: 0.0},
  lk_aud4: {w: 1.0, h: 1.0, jaw: 0.0, sq: 2.1, sk: 0.0, lean: 0.0, tilt: 0.0},
  lk_ch1: {w: 0.98, h: 1.03, jaw: 0.02, sq: 2.2, sk: 0.0, lean: 0.0, tilt: 0.0},
  lk_ch2: {w: 1.03, h: 0.97, jaw: 0, sq: 2.1, sk: 0.0, lean: 0.0, tilt: 0.0},
  lk_ch3: {w: 1.0, h: 1.0, jaw: -0.02, sq: 2.1, sk: 0.0, lean: 0.0, tilt: 0.0},
  lk_ch4: {w: 1.08, h: 0.97, jaw: 0.1, sq: 2.3, sk: 0.0, lean: 0.0, tilt: 0.0},
  lk_ch5: {w: 0.97, h: 1.03, jaw: 0, sq: 2.2, sk: 0.0, lean: 0.0, tilt: 0.0},
  lk_solo: {w: 1.06, h: 0.98, jaw: 0.04, sq: 2.1, sk: 0.0, lean: 0.0, tilt: 0.0},
  lk_cond: {w: 0.98, h: 1.0, jaw: 0, sq: 2.1, sk: 0.0, lean: 0.0, tilt: 0.0},
  ls_ran: {w: 1.0, h: 1.02, jaw: 0.02, sq: 2.3, sk: 0.0, lean: 0.0, tilt: 0.0},
  ls_hero: {w: 1.0, h: 1.02, jaw: 0.06, sq: 2.3, sk: 0.0, lean: 0.0, tilt: 0.0},
  ls_v1: {w: 0.98, h: 1.02, jaw: 0.04, sq: 2.3, sk: 0.0, lean: 0.0, tilt: 0.0},
  ls_v2: {w: 1.08, h: 0.98, jaw: 0.1, sq: 2.3, sk: 0.0, lean: 0.0, tilt: 0.0},
  ls_v3: {w: 1.04, h: 0.97, jaw: 0.02, sq: 2.3, sk: 0.0, lean: 0.0, tilt: 0.0},
  ls_v4: {w: 1.0, h: 1.0, jaw: -0.02, sq: 2.3, sk: 0.0, lean: 0.0, tilt: 0.0},
  ls_cap1: {w: 1.08, h: 0.98, jaw: 0.08, sq: 2.3, sk: 0.0, lean: 0.0, tilt: 0.0},
  ls_cap2: {w: 1.0, h: 1.0, jaw: -0.02, sq: 2.3, sk: 0.0, lean: 0.0, tilt: 0.0},
  ls_cap3: {w: 0.98, h: 1.05, jaw: 0.06, sq: 2.3, sk: 0.0, lean: 0.0, tilt: 0.0},
  ls_boat: {w: 1.08, h: 0.97, jaw: 0.06, sq: 2.3, sk: 0.0, lean: 0.0, tilt: 0.0},
  ls_doom: {w: 1.0, h: 1.06, jaw: 0.1, sq: 2.3, sk: 0.0, lean: 0.0, tilt: 0.0},
  dm_steve: {w: 1.0, h: 1.02, jaw: 0.12, sq: 2.4, sk: 0.0, lean: 0.0, tilt: 0.0},
  dm_judge: {w: 1.0, h: 1.02, jaw: 0.12, sq: 2.4, sk: 0.0, lean: 0.0, tilt: 0.0},
  dm_doom: {w: 1.0, h: 1.06, jaw: 0.1, sq: 2.4, sk: 0.0, lean: 0.0, tilt: 0.0},
  dm_thor: {w: 1.06, h: 1.0, jaw: 0.12, sq: 2.4, sk: 0.0, lean: 0.0, tilt: 0.0},
  dm_peggy: {w: 1.0, h: 0.99, jaw: -0.02, sq: 2.1, sk: 0.0, lean: 0.0, tilt: 0.0},
  dm_honest: {w: 1.08, h: 0.96, jaw: 0.05, sq: 2.15, sk: 0.0, lean: 0.0, tilt: 0.0},
  dm_jur1: {w: 1.02, h: 0.98, jaw: 0.02, sq: 2.1, sk: 0.0, lean: 0.0, tilt: 0.0},
  dm_jur2: {w: 1.08, h: 0.97, jaw: 0.1, sq: 2.3, sk: 0.0, lean: 0.0, tilt: 0.0},
  dm_jur3: {w: 0.98, h: 1.02, jaw: 0, sq: 2.15, sk: 0.0, lean: 0.0, tilt: 0.0},
  dm_jur4: {w: 1.0, h: 1.0, jaw: 0, sq: 2.1, sk: 0.0, lean: 0.0, tilt: 0.0},
  sc_charlie: {w: 1.2, h: 0.9, jaw: 0.16, sq: 2.2, sk: -0.02, lean: 0.01, tilt: 0.06},
  sc_insp:    {w: 0.84, h: 1.14, jaw: -0.14, sq: 2.7, sk: 0.05, lean: -0.03, tilt: -0.08},
  sc_usher:   {w: 1.04, h: 0.98, jaw: 0.02, sq: 2.1, sk: 0.02, lean: 0.01, tilt: 0.1},
  sc_fan1:    {w: 1.14, h: 0.94, jaw: 0.14, sq: 2.4, sk: -0.02, lean: 0.0, tilt: -0.1},
  sc_fan2:    {w: 0.94, h: 1.02, jaw: -0.06, sq: 2.05, sk: -0.02, lean: 0.015, tilt: 0.12},
  sc_batter:  {w: 1.06, h: 0.98, jaw: 0.12, sq: 2.5, sk: 0.02, lean: -0.01, tilt: -0.06},
  sc_cop:     {w: 1.18, h: 0.94, jaw: 0.2, sq: 2.8, sk: 0.0, lean: 0.0, tilt: 0.04},
  sc_judge:   {w: 1.08, h: 1.04, jaw: 0.18, sq: 2.6, sk: -0.01, lean: 0.02, tilt: 0.0},
  jr_emperor: {w: 1.14, h: 0.96, jaw: 0.2, sq: 2.4, sk: 0.0, lean: 0.01, tilt: 0.03},
  jr_inventor: {w: 0.9, h: 1.08, jaw: -0.1, sq: 2.6, sk: 0.03, lean: -0.02, tilt: -0.05},
  jr_court1: {w: 1.0, h: 1.0, jaw: 0.08, sq: 2.5, sk: 0.0, lean: 0.0, tilt: 0.04},
  jr_court2: {w: 1.0, h: 0.98, jaw: -0.04, sq: 2.3, sk: 0.0, lean: 0.0, tilt: -0.03},
  jr_guard1: {w: 1.12, h: 0.94, jaw: 0.18, sq: 2.2, sk: 0.0, lean: 0.0, tilt: 0.0},
  jr_court3: {w: 1.1, h: 0.97, jaw: 0.1, sq: 2.4, sk: 0.0, lean: 0.0, tilt: 0.02},
  jr_court4: {w: 1.0, h: 1.0, jaw: -0.05, sq: 2.3, sk: 0.0, lean: 0.0, tilt: -0.04},
  jr_guard2: {w: 0.92, h: 1.06, jaw: 0.0, sq: 2.5, sk: 0.02, lean: 0.0, tilt: 0.02},
};
type Pt = [number, number];
/** filled brush stroke along a quadratic curve p0-c-p1 with width w0 -> wm (middle) -> w1 (pointed or blunt ends) */
function brush(g: G, p0: Pt, c: Pt, p1: Pt, w0: number, wm: number, w1: number, col = INK) {
  const N = 18, L: Pt[] = [], R: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), d = t * t;
    const x = a * p0[0] + b * c[0] + d * p1[0], y = a * p0[1] + b * c[1] + d * p1[1];
    const tx = 2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]), ty = 2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1]), n = Math.hypot(tx, ty) || 1;
    const tp = t < 0.42 ? t / 0.42 * 0.5 : 0.5 + (t - 0.42) / 0.58 * 0.5;   // LINEWEIGHT: peak at 42 % (heavier start), long taper to the tip
    const w = (tp < 0.5 ? w0 + (wm - w0) * Math.sin(Math.PI * tp) : w1 + (wm - w1) * Math.sin(Math.PI * tp)) / 2;
    L.push([x - (ty / n) * w, y + (tx / n) * w]); R.push([x + (ty / n) * w, y - (tx / n) * w]);
  }
  g.beginPath(); g.moveTo(...L[0]); for (const p of L.slice(1)) g.lineTo(...p); for (const p of R.reverse()) g.lineTo(...p); g.closePath(); g.fillStyle = col; g.fill();
  if (w0 > 0.004) { g.beginPath(); g.arc(p0[0], p0[1], w0 / 2, 0, 7); g.fill(); }
  if (w1 > 0.004) { g.beginPath(); g.arc(p1[0], p1[1], w1 / 2, 0, 7); g.fill(); }
}
/** brush-weight outline: the ink shape shifted down/back, painted UNDER the fill -> heavier lower edge, lighter top edge */
function inkUnder(g: G, path: () => void, k = 1) { g.save(); g.translate(INK_DX * k * 0.5, INK_DY * k * 0.5); rawInk++; g.beginPath(); path(); g.lineWidth = OUT * 0.6; g.strokeStyle = INK; g.stroke(); rawInk--; g.fillStyle = INK; g.fill(); g.restore(); }
function lineP2(g: G, x0: number, y0: number, x1: number, y1: number, w = 0.005) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = w; g.strokeStyle = INK; g.stroke(); }
function poly(g: G, pts: Pt[]) { g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.closePath(); }
/** head silhouette: superellipse with jaw widening, shear and (side view) a forward chin */
function headPts(who: Who, view: View, rx: number, ry: number): Pt[] {
  const S = SHAPES[who], out: Pt[] = [], n = S.sq, N = 72, sk = view === 'back' ? -S.sk : S.sk;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    let x = Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y = Math.sign(s) * Math.pow(Math.abs(s), 2 / n);   // y down: +1 = chin
    x *= rx * S.w * (1 + S.jaw * y); y *= ry * S.h;
    x += sk * rx * (y / ry);
    if (view === 'side') x += 0.07 * rx * Math.max(0, y / ry) * Math.max(0, c) - 0.03 * rx * Math.max(0, -y / ry);   // chin forward, skull back
    out.push([x, y]);
  }
  return out;
}
/** body silhouette ("sack"): elliptical shoulders (us), profile through the widest point, rounded or sharp hem corners (ub) */
type Sack = {t: number; m: number; my: number; b: number; us: number; ub: number; hem: number; lean: number; fr: number; bk: number};
function sackPts(top: number, bot: number, S: Sack): Pt[] {
  const N = 48, h = bot - top, side = (sgn: number): Pt[] => {
    const pts: Pt[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N; let w: number;
      if (u < S.my) { const k = u / S.my; w = S.t + (S.m - S.t) * Math.sin(k * Math.PI / 2); }
      else { const k = (u - S.my) / (1 - S.my); w = S.m + (S.b - S.m) * (1 - Math.cos(k * Math.PI / 2)); }
      const rs = Math.min(S.us * h, w), rb = Math.min(S.ub * h, w);                            // circular corner radii
      if (u < S.us) w -= rs * (1 - Math.sqrt(Math.max(0, 1 - Math.pow(1 - u / S.us, 2))));     // shoulder rounding
      if (u > 1 - S.ub) w -= rb * (1 - Math.sqrt(Math.max(0, 1 - Math.pow((u - 1 + S.ub) / S.ub, 2))));   // hem corner rounding
      w = Math.max(0, w);
      const bump = Math.sin(Math.PI * Math.min(1, u / 0.95)) ** 1.5;
      w *= sgn > 0 ? 1 + S.fr * bump : 1 - S.bk * bump;                                       // front belly / flatter back
      pts.push([sgn * w + S.lean * (1 - u), top + u * h]);
    }
    return pts;
  };
  const R = side(1), Lf = side(-1).reverse(), hem: Pt[] = [];
  for (let i = 1; i < 8; i++) { const x = R[N][0] + (Lf[0][0] - R[N][0]) * (i / 8); hem.push([x, bot + S.hem * Math.sin(Math.PI * i / 8)]); }
  return [...R, ...hem, ...Lf];
}


// ---------- LINEWEIGHT: variable-width ink (see SHAPE_GUIDE "Line weight") ----------
// Every Canvas2D stroke() on a part texture is intercepted: the current path (recorded by patched path methods) is re-drawn as a filled
// ribbon whose width varies along the path. Closed outlines: heavy on the lower/left (shadow) side, thin on the upper/right (light) side,
// slow hand-drawn wobble, offset slightly outward. Open thin lines: tapered to points at both ends, belly toward the start.
let rawInk = 0;                                   // >0: strokes are used as geometry (limb sticks, ink grow) -> pass through untouched
const LIGHT: Pt = [0.5, -0.866];                  // direction TOWARDS the light (screen, y down): upper right
type SubP = {pts: Pt[]; closed: boolean};
const hash = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
function resample(pts: Pt[], closed: boolean, step: number): Pt[] {
  const out: Pt[] = [], n = pts.length, m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a = pts[i], b = pts[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(L / step));
    for (let j = 0; j < k; j++) out.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]);
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
function inkRibbon(g: G, sp: SubP, lw: number) {
  let pts = sp.pts.filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-6);
  const closed = sp.closed && pts.length > 2; if (pts.length < 2) return;
  pts = resample(pts, closed, 0.0022); const n = pts.length; if (n < 3) return;
  // arc length, tangents (window +-2), orientation
  const s: number[] = [0]; for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = s[n - 1] + (closed ? Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) : 0);
  const idx = (i: number) => closed ? (i + n * 4) % n : Math.min(n - 1, Math.max(0, i));
  let area = 0; if (closed) for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sgn = closed ? (area > 0 ? 1 : -1) : 1, ph = hash(pts[0][0], pts[0][1]) * 6.283;
  const str = Math.min(1, Math.max(0.3, (lw - 0.003) / 0.009));     // thin interior lines vary less than silhouettes
  const Lh: Pt[] = [], Rh: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[idx(i - 2)], b = pts[idx(i + 2)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const nx = ty * sgn, ny = -tx * sgn;                                // outward (closed) / left (open)
    let w: number, off = 0;
    if (closed) {
      const facing = nx * LIGHT[0] + ny * LIGHT[1];                     // +1 = faces the light
      let f = 1 - 0.46 * facing + (ny > 0.75 ? 0.12 : 0);               // 0.54 (lit top-right) .. 1.58 (shadow bottom-left)
      f = 1 + (f - 1) * str;
      const u = s[i];
      f *= 1 + 0.09 * Math.sin(6.283 * u / 0.31 + ph) + 0.05 * Math.sin(6.283 * u / 0.117 + 2 * ph);
      const a2 = pts[idx(i - 5)], b2 = pts[idx(i + 5)], c1x = pts[i][0] - a2[0], c1y = pts[i][1] - a2[1], c2x = b2[0] - pts[i][0], c2y = b2[1] - pts[i][1];
      const turn = Math.abs(Math.atan2(c1x * c2y - c1y * c2x, c1x * c2x + c1y * c2y)); f *= 1 - 0.14 * Math.min(1, turn / 1.2);   // sharp corners slim down
      w = lw * 1.08 * Math.max(0.52, f); off = 0.14 * w;
    } else {
      const u = s[i] / (tot || 1), up = u < 0.4 ? u / 0.4 * 0.5 : 0.5 + (u - 0.4) / 0.6 * 0.5;
      w = lw * (0.22 + 1.0 * Math.pow(Math.sin(Math.PI * up), 0.75));  // pointed ends, belly near the start
    }
    Lh.push([pts[i][0] + nx * (off + w / 2), pts[i][1] + ny * (off + w / 2)]); Rh.push([pts[i][0] + nx * (off - w / 2), pts[i][1] + ny * (off - w / 2)]);
  }
  g.beginPath();
  if (closed) { g.moveTo(...Lh[0]); for (const p of Lh) g.lineTo(...p); g.closePath(); g.moveTo(...Rh[n - 1]); for (let i = n - 1; i >= 0; i--) g.lineTo(...Rh[i]); g.closePath(); }
  else { g.moveTo(...Lh[0]); for (const p of Lh) g.lineTo(...p); for (let i = n - 1; i >= 0; i--) g.lineTo(...Rh[i]); g.closePath(); }
  g.fillStyle = g.strokeStyle as string; g.fill('nonzero');
}
function installInk(g: any) {
  let subs: SubP[] = [], cur: SubP | null = null;
  const wrap = (name: string, fn: (...a: any[]) => void) => { const o = g[name].bind(g); g[name] = (...a: any[]) => { if (!rawInk) fn(...a); return o(...a); }; };
  const last = (): Pt => cur && cur.pts.length ? cur.pts[cur.pts.length - 1] : [0, 0];
  const add = (x: number, y: number) => { if (!cur) { cur = {pts: [], closed: false}; subs.push(cur); } cur.pts.push([x, y]); };
  wrap('beginPath', () => { subs = []; cur = null; });
  wrap('moveTo', (x, y) => { cur = {pts: [[x, y]], closed: false}; subs.push(cur); });
  wrap('lineTo', (x, y) => add(x, y));
  wrap('quadraticCurveTo', (cx, cy, x, y) => { const p = last(); for (let i = 1; i <= 14; i++) { const t = i / 14, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), d = t * t; add(a * p[0] + b * cx + d * x, a * p[1] + b * cy + d * y); } });
  wrap('bezierCurveTo', (c1x, c1y, c2x, c2y, x, y) => { const p = last(); for (let i = 1; i <= 18; i++) { const t = i / 18, u = 1 - t; add(u * u * u * p[0] + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x, u * u * u * p[1] + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y); } });
  const arcs = (x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw: boolean) => {
    let d = a1 - a0; if (!ccw && d < 0) d = d % (2 * Math.PI) + 2 * Math.PI; if (ccw && d > 0) d = d % (2 * Math.PI) - 2 * Math.PI; if (Math.abs(d) > 2 * Math.PI) d = Math.sign(d) * 2 * Math.PI;
    const N = Math.max(8, Math.ceil(Math.abs(d) * 14)), cr = Math.cos(rot), sr = Math.sin(rot);
    const full = Math.abs(Math.abs(d) - 2 * Math.PI) < 1e-3;
    for (let i = 0; i <= N - (full ? 1 : 0); i++) { const a = a0 + d * i / N, px = Math.cos(a) * rx, py = Math.sin(a) * ry; add(x + px * cr - py * sr, y + px * sr + py * cr); }
    if (full && cur) cur.closed = true;
  };
  wrap('arc', (x, y, r, a0, a1, ccw) => arcs(x, y, r, r, 0, a0, a1, !!ccw));
  wrap('ellipse', (x, y, rx, ry, rot, a0, a1, ccw) => arcs(x, y, rx, ry, rot, a0, a1, !!ccw));
  wrap('rect', (x, y, w, h) => { cur = {pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], closed: true}; subs.push(cur); cur = null; });
  wrap('closePath', () => { if (cur) { cur.closed = true; cur = null; } });
  const orig = g.stroke.bind(g);
  g.stroke = () => {
    if (rawInk || !subs.length || g.getLineDash().length) return orig();
    const lw = g.lineWidth as number; const keep = g.fillStyle;
    const open = subs.filter((q) => !q.closed && q.pts.length > 1), thick = lw > 0.0095;
    if (open.length && thick && open.length === subs.length) return orig();       // thick open lines are geometry (straps, belts, handles)
    const snap = subs.slice(); rawInk++;
    for (const q of snap) { if (q.pts.length < 2) continue; if (!q.closed && thick) { g.beginPath(); g.moveTo(...q.pts[0]); for (const p of q.pts.slice(1)) g.lineTo(...p); g.lineWidth = lw; orig(); } else inkRibbon(g, q, lw); }
    rawInk--; g.fillStyle = keep; g.lineWidth = lw; subs = snap;
  };
}

// ---------- texture cache ----------
type G = CanvasRenderingContext2D;
export type PartTex = {key: string; tex: THREE.Texture; w: number; h: number; ax: number; ay: number};
const cache = new Map<string, PartTex>();

/** painted look: soft brush strokes (light and dark, along the cloth or around the head), a warm rim light on the lit edge and canvas grain,
 *  laid only onto pixels the part already has (source-atop), so outlines and silhouettes stay put */
function paintOver(c: HTMLCanvasElement, kind: 'vert' | 'round') {
  const g = c.getContext('2d')!, W = c.width, H = c.height; let r = 7 + W; const rn = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const base = document.createElement('canvas'); base.width = W; base.height = H; base.getContext('2d')!.drawImage(c, 0, 0);   // alpha mask: soft-light would also paint the empty pixels
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.lineCap = 'round';
  // 1) form shading in hue-keeping soft-light: warm light from the upper left, cool indigo core shadow on the right and below
  g.globalCompositeOperation = 'soft-light';
  const gl = g.createRadialGradient(W * 0.3, H * 0.22, 0, W * 0.3, H * 0.22, Math.max(W, H) * 0.75); gl.addColorStop(0, 'rgba(255,214,150,.75)'); gl.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);
  const gs = g.createLinearGradient(W * 0.45, 0, W, H * 0.4); gs.addColorStop(0, 'rgba(60,40,140,0)'); gs.addColorStop(1, 'rgba(60,40,140,.8)'); g.fillStyle = gs; g.fillRect(0, 0, W, H);
  // 2) visible brush strokes: warm and cool, soft-light so the base colour decides the hue; a few opaque dry-brush streaks on top
  const n = Math.round(W * H / (kind === 'round' ? 2400 : 700));
  for (let i = 0; i < n; i++) {
    const x = rn() * W, y = rn() * H, len = (kind === 'vert' ? 30 + rn() * 90 : 16 + rn() * 40), wd = 4 + rn() * 9, lit = rn() < 0.5;
    g.globalCompositeOperation = 'soft-light'; g.strokeStyle = lit ? `rgba(255,225,170,${0.22 + rn() * 0.3})` : `rgba(70,40,120,${0.2 + rn() * 0.3})`; g.lineWidth = wd;
    g.beginPath();
    if (kind === 'vert') { g.moveTo(x, y); g.quadraticCurveTo(x + (rn() - 0.5) * 12, y + len / 2, x + (rn() - 0.5) * 8, y + len); }
    else { const a = Math.atan2(y - H / 2, x - W / 2) + Math.PI / 2; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); }
    g.stroke();
  }
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < n / 5; i++) { const x = rn() * W, y = rn() * H, len = 20 + rn() * 50; g.strokeStyle = rn() < 0.5 ? 'rgba(255,240,205,.07)' : 'rgba(30,10,40,.07)'; g.lineWidth = 1 + rn() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rn() - 0.5) * 4, y + (kind === 'vert' ? len : (rn() - 0.5) * len)); g.stroke(); }
  g.globalCompositeOperation = 'soft-light';
  for (let i = 0; i < n * 2; i++) { g.fillStyle = rn() < 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.12)'; g.fillRect(rn() * W, rn() * H, 2, 2); }
  g.globalCompositeOperation = 'destination-in'; g.drawImage(base, 0, 0);
  g.restore();
}
function mk(key: string, w: number, h: number, ax: number, ay: number, ppm: number, draw: (g: G) => void): PartTex {
  const hit = cache.get(key); if (hit) return hit;
  const c = document.createElement('canvas'); c.width = Math.ceil(w * ppm); c.height = Math.ceil(h * ppm);
  const g = c.getContext('2d')!; g.lineJoin = 'round'; g.lineCap = 'round'; installInk(g);
  g.translate(ax * ppm, ay * ppm); g.scale(ppm, ppm); draw(g);
  if (/^(body|skirt|head):jr_|^sleeve:/.test(key)) paintOver(c, key.startsWith('head') ? 'round' : 'vert');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const p = {key, tex: t, w, h, ax, ay}; cache.set(key, p); return p;
}
const inkS = (g: G, w = OUT, col = INK) => { g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
const fillInk = (g: G, col: string, w = OUT) => { g.fillStyle = col; g.fill(); inkS(g, w); };
const SHADE = '#cfc3d6';                     // multiply colour of the single cel band (cool lilac, like the set's toon ramp)
/** single cel band: multiply the crescent that is inside `path` but outside `path` shifted by (dx, dy) */
function celBand(g: G, path: () => void, dx: number, dy: number, col = SHADE) {
  g.save(); g.beginPath(); path(); g.clip();
  g.globalCompositeOperation = 'multiply'; g.beginPath(); path(); g.translate(dx, dy); path(); g.translate(-dx, -dy);
  g.fillStyle = col; g.fill('evenodd'); g.restore();
}
const ell = (g: G, x: number, y: number, rx: number, ry: number, rot = 0) => g.ellipse(x, y, Math.max(rx, 1e-4), Math.max(ry, 1e-4), rot, 0, Math.PI * 2);
let rs = 1; const rnd = () => ((rs = (rs * 16807) % 2147483647) / 2147483647);

// ---------- primitive shapes (limbs, hands, feet): ink layer = same shapes grown by the outline width ----------
/** c circle, k stick, e ellipse, t TAPERED stick [x0,y0,x1,y1,w0,w1] (round caps), p polygon (round joins) */
type Prim = {c?: [number, number, number]; k?: [number, number, number, number, number]; e?: [number, number, number, number, number]; t?: [number, number, number, number, number, number]; p?: Pt[]};
function prims(g: G, ps: Prim[], col: string, grow: number) {
  rawInk++; try { primsRaw(g, ps, col, grow); } finally { rawInk--; }
}
function primsRaw(g: G, ps: Prim[], col: string, grow: number) {
  g.fillStyle = col; g.strokeStyle = col;
  for (const p of ps) {
    g.beginPath();
    if (p.c) { g.arc(p.c[0], p.c[1], p.c[2] + grow, 0, Math.PI * 2); g.fill(); }
    if (p.k) { g.moveTo(p.k[0], p.k[1]); g.lineTo(p.k[2], p.k[3]); g.lineWidth = p.k[4] + 2 * grow; g.stroke(); }
    if (p.e) { ell(g, p.e[0], p.e[1], p.e[2] + grow, p.e[3] + grow, p.e[4]); g.fill(); }
    if (p.t) { const [x0, y0, x1, y1, w0, w1] = p.t, d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d, ny = (x1 - x0) / d, a = w0 / 2 + grow, b = w1 / 2 + grow;
      g.moveTo(x0 + nx * a, y0 + ny * a); g.lineTo(x1 + nx * b, y1 + ny * b); g.lineTo(x1 - nx * b, y1 - ny * b); g.lineTo(x0 - nx * a, y0 - ny * a); g.closePath(); g.fill();
      g.beginPath(); g.arc(x0, y0, a, 0, 7); g.fill(); g.beginPath(); g.arc(x1, y1, b, 0, 7); g.fill(); }
    if (p.p) { poly(g, p.p); g.fill(); if (grow > 0) { g.lineWidth = 2 * grow; g.lineJoin = 'round'; g.stroke(); } }
  }
}
function primTex(key: string, ps: Prim[], col: string, inkW: number, box: [number, number, number, number], ppm = 900) {
  const [x0, y0, x1, y1] = box, pad = inkW * 1.7 + 0.012;
  return {
    ink: mk(key + ':ink', x1 - x0 + 2 * pad, y1 - y0 + 2 * pad, -x0 + pad, -y0 + pad, ppm, (g) => { prims(g, ps, INK, inkW * 0.58); g.save(); g.translate(-inkW * 0.38, inkW * 0.6); prims(g, ps, INK, inkW * 0.6); g.restore(); }),   // LINEWEIGHT: upper-right 0.58 inkW, lower-left ~1.1 inkW

    fill: mk(key + ':fill', x1 - x0 + 2 * pad, y1 - y0 + 2 * pad, -x0 + pad, -y0 + pad, ppm, (g) => prims(g, ps, col, 0)),
  };
}
export type InkFill = ReturnType<typeof primTex>;

/** a limb segment hanging DOWN from its pivot (length len). kinds: arm / leg / bigU (strong upper arm) / bigF */
// SHAPE: limbs taper toward the extremity (thigh 32->28 mm, shin 28->23, upper arm 27->23, forearm 23->19); widths match at the joints
const LIMB_W: Record<string, [number, number]> = {leg: [0.032, 0.028], shin: [0.028, 0.023], arm: [0.027, 0.023], fore: [0.023, 0.019], bigU: [0.095, 0.08], bigF: [0.082, 0.062]};
export function limbTex(kind: 'arm' | 'fore' | 'leg' | 'shin' | 'bigU' | 'bigF', len: number, skin = '#f2d6bd'): InkFill {
  const [w, w1] = LIMB_W[kind];
  const col = kind === 'bigU' || kind === 'bigF' ? skin : LIMB;
  const ps: Prim[] = [{t: [0, 0, 0, len, w, w1]}];
  if (kind === 'bigU') ps.push({e: [0.012, len * 0.45, 0.058, 0.08, 0]});   // biceps bulge
  const t = primTex(`limb:${kind}:${len.toFixed(3)}:${col}`, ps, col, LIMB_INK, [-w, -w / 2, w + 0.06, len + w / 2]);
  if (kind === 'bigU') { // rolled cream sleeve over the shoulder end (drawn into the fill layer)
    const k2 = `limb:bigU:${len.toFixed(3)}:${col}:sleeve`;
    const f = t.fill; t.fill = mk(k2, f.w, f.h, f.ax, f.ay, 900, (g) => {
      prims(g, ps, col, 0);
      g.save(); g.beginPath(); g.rect(-0.08, -0.07, 0.17, 0.13); g.clip(); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, len); g.lineWidth = w + 0.004; g.strokeStyle = '#ece0c6'; g.stroke();
      g.beginPath(); g.moveTo(-w / 2 - 0.004, 0.055); g.quadraticCurveTo(0, 0.07, w / 2 + 0.004, 0.055); g.lineWidth = 0.008; g.strokeStyle = INK; g.stroke(); g.restore();
    });
  }
  return t;
}

/** court-dress sleeve: a wide tapered sleeve in the robe colour with a trim cuff (hands peek out of the end) */
export function sleeveTex(kind: 'arm' | 'fore', len: number, col: string, trim: string): InkFill {
  // flared court sleeve: the upper arm is a soft cone, the forearm a bell that opens to a wide cuff
  const w = kind === 'arm' ? 0.066 : 0.07, w1 = kind === 'arm' ? 0.074 : 0.095, hw = w1 * 1.0;
  const ps: Prim[] = [{p: [[-w / 2, 0], [w / 2, 0], [w1 * 0.55, len * 0.55], [hw, len + 0.012], [hw * 0.4, len + 0.03], [-hw * 0.4, len + 0.03], [-hw, len + 0.012], [-w1 * 0.55, len * 0.55]]}];
  const t = primTex(`sleeve2:${kind}:${len.toFixed(3)}:${col}`, ps, col, LIMB_INK, [-hw - 0.02, -0.02, hw + 0.02, len + 0.06]);
  const f = t.fill;
  t.fill = mk(`sleeve2:${kind}:${len.toFixed(3)}:${col}:${trim}`, f.w, f.h, f.ax, f.ay, 900, (g) => {
    prims(g, ps, col, 0);
    g.save(); g.beginPath(); g.rect(-hw - 0.02, 0, (hw + 0.02) * 2, len + 0.06); g.clip();
    const gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,10,30,.2)'); g.fillStyle = gr; g.fillRect(-hw, 0, hw * 2, len + 0.04);
    g.strokeStyle = 'rgba(30,14,30,.3)'; g.lineWidth = 0.004; for (const x of [-0.45, 0.1, 0.5]) { g.beginPath(); g.moveTo(x * w, 0.02); g.quadraticCurveTo(x * w1 * 0.9, len * 0.6, x * hw * 1.7, len); g.stroke(); }   // fabric folds fanning to the cuff
    if (kind === 'fore') { g.beginPath(); g.moveTo(-hw, len - 0.02); g.lineTo(hw, len - 0.02); g.lineTo(hw * 0.4, len + 0.03); g.lineTo(-hw * 0.4, len + 0.03); g.closePath(); g.fillStyle = trim; g.fill(); g.fillStyle = '#e8c050'; g.fillRect(-hw, len - 0.024, hw * 2, 0.006); }
    g.restore();
  });
  return t;
}
/** long court robe skirt: hangs from the hips to the floor (scaled in rig to the hip height), hem border with diamonds */
export function skirtTex(who: Who, view: View): PartTex {
  const L = LOOKS[who], {wt, wb} = bodyDims(L, view), H = 0.42, tr = L.trim ?? L.accent, wTop = wb * 0.98, wBot = wb * 1.12 * (view === 'side' ? 1.05 : 1);
  return mk(`skirt:${who}:${view}`, wBot + 0.12, H + 0.06, (wBot + 0.12) / 2, 0.04, 900, (g) => {
    const P = () => { g.moveTo(-wTop / 2, -0.03); g.lineTo(wTop / 2, -0.03); g.lineTo(wBot / 2, H); g.lineTo(-wBot / 2, H); g.closePath(); };
    inkUnder(g, P); g.beginPath(); P(); g.fillStyle = L.main; g.fill();
    g.save(); g.beginPath(); P(); g.clip();
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,.0)'); gr.addColorStop(1, 'rgba(20,10,30,.26)'); g.fillStyle = gr; g.fillRect(-0.5, -0.03, 1, H + 0.03);
    for (const x of [-0.3, -0.12, 0.12, 0.3]) { g.beginPath(); g.moveTo(x * wTop, 0); g.lineTo(x * wBot * 1.1, H); g.lineWidth = 0.004; g.strokeStyle = 'rgba(36,23,38,.25)'; g.stroke(); }
    g.fillStyle = tr; g.fillRect(-0.5, H - 0.075, 1, 0.075); g.beginPath(); g.moveTo(-0.5, H - 0.075); g.lineTo(0.5, H - 0.075); g.lineWidth = 0.006; g.strokeStyle = INK; g.stroke();
    if (view !== 'back') for (let x = -0.3; x <= 0.3; x += 0.055) { g.beginPath(); g.moveTo(x, H - 0.055); g.lineTo(x + 0.014, H - 0.0375); g.lineTo(x, H - 0.02); g.lineTo(x - 0.014, H - 0.0375); g.closePath(); g.fillStyle = '#e8c050'; g.fill(); }
    g.restore(); g.beginPath(); P(); inkS(g);
  });
}

export type HandK = 'fist' | 'open' | 'point' | 'thumb';
export function handTex(kind: HandK, big = false, skin = '#f2d6bd', skinned = false): InkFill {
  const r = big ? 0.048 : skinned ? 0.036 : 0.03, col = big || skinned ? skin : LIMB;
  const ps: Prim[] = [];
  if (skinned && kind !== 'point') { ps.push({e: [0, 0.012, r * 1.05, r * 1.25, 0]}, {e: [-r * 0.78, -0.006, r * 0.3, r * 0.5, 0.5]}, {e: [-r * 0.28, -0.026, r * 0.3, r * 0.5, 0.1]}, {e: [r * 0.28, -0.026, r * 0.3, r * 0.5, -0.1]}, {e: [r * 0.78, -0.006, r * 0.3, r * 0.5, -0.5]});
    if (kind === 'open') ps.push({e: [r * 1.0, 0.03, r * 0.3, r * 0.6, -0.9]}); }
  else if (kind === 'fist') ps.push({c: [0, 0.008, r]});
  if (kind === 'open' && !skinned) ps.push({e: [0, 0.018, r * 1.05, r * 1.3, 0]}, {e: [r * 0.95, 0.0, r * 0.38, r * 0.62, -0.7]});
  if (kind === 'point') ps.push({c: [0, 0.006, r]}, {k: [0, 0.01, 0, r + 0.05, r * 0.5]});
  if (kind === 'thumb') ps.push({c: [0, 0.008, r * 1.05]}, {k: [0, 0, 0, r + 0.035, r * 0.75]});
  return primTex(`hand:${kind}:${big}:${col}:${skinned}`, ps, col, big ? 0.011 : LIMB_INK, [-r * 1.6, -r * 1.4, r * 1.6, r * 1.6 + 0.06]);
}
/** shoe at the ankle; side view points to +x. SHAPE: a wedge - square heel, tapered toe that tips up (was an ellipse) */
export function footTex(view: View, col: string, small = false): InkFill {
  const k = small ? 0.8 : 1;
  const ps: Prim[] = view === 'side'
    ? [{p: [[-0.03 * k, -0.002], [0.025 * k, -0.006], [0.07 * k, 0.004], [0.098 * k, 0.012 * k], [0.09 * k, 0.03 * k], [-0.026 * k, 0.03 * k], [-0.034 * k, 0.02 * k]]}, {t: [0, -0.01, 0, 0.006, 0.025, 0.025]}]
    : [{p: [[-0.024 * k, -0.002], [0.024 * k, -0.002], [0.044 * k, 0.026 * k], [0.03 * k, 0.034 * k], [-0.03 * k, 0.034 * k], [-0.044 * k, 0.026 * k]]}, {t: [0, -0.01, 0, 0.006, 0.025, 0.025]}];
  return primTex(`foot2:${view}:${col}:${k}`, ps, col, LIMB_INK, [-0.08, -0.03, 0.11, 0.05]);
}

// ---------- body (anchor = hips) ----------
function bean(g: G, wt: number, wb: number, top: number, bot: number, bulge = 1.05) {
  const h = bot - top, rt = Math.min(wt / 2, h * 0.36), rb = Math.min(wb / 2, h * 0.2);
  const mx = (Math.max(wt, wb) / 2) * bulge, my = top + h * 0.55;
  g.moveTo(0, top);
  g.bezierCurveTo(wt * 0.36, top, wt / 2, top + rt * 0.3, wt / 2, top + rt);
  g.bezierCurveTo(mx, my - h * 0.15, mx, my + h * 0.12, wb / 2, bot - rb);
  g.bezierCurveTo(wb / 2, bot - rb * 0.2, wb * 0.32, bot, 0, bot);
  g.bezierCurveTo(-wb * 0.32, bot, -wb / 2, bot - rb * 0.2, -wb / 2, bot - rb);
  g.bezierCurveTo(-mx, my + h * 0.12, -mx, my - h * 0.15, -wt / 2, top + rt);
  g.bezierCurveTo(-wt / 2, top + rt * 0.3, -wt * 0.36, top, 0, top);
  g.closePath();
}
export function bodyDims(L: Look, view: View) {
  const wd = (L.wide ?? 1) * 0.84, dress = L.outfit === 'dress' || L.outfit === 'robe';   // FACES: bodies 16 % narrower -> head ~1.15-1.25x body width
  return view === 'side' ? {wt: 0.27 * wd, wb: (dress ? 0.42 : 0.31) * wd} : {wt: 0.36 * wd, wb: (dress ? 0.52 : 0.41) * wd};
}
/** SHAPE: one silhouette family per outfit (see SHAPE_GUIDE): suit = trapezoid sack with firm shoulders and squared hem corners,
 *  dress = A-line (narrow rounded shoulders, flared sharp-cornered hem), overalls = broad barrel, vest = long capsule, kid = round pod.
 *  Side view: belly bulges forward, back is flatter. Front view: a small per-character lean (asymmetry). */
export function sackFor(who: Who, view: View): Sack {
  const L = LOOKS[who], {wt, wb} = bodyDims(L, view), side = view === 'side', ln = view === 'front' ? SHAPES[who].lean : view === 'back' ? -SHAPES[who].lean : 0.012;
  const fr = side ? 0.1 : 0, bk = side ? 0.07 : 0;
  if (L.hanfu && (L.outfit === 'robe' || L.outfit === 'dress')) {   // court dress: broad sloped shoulders, taper to the waist (the skirt part carries the flare)
    const sh = L.outfit === 'robe' ? 1.3 : 1.15;
    return {t: wt / 2 * sh, m: wb / 2 * 0.92, my: 0.5, b: wb / 2 * 0.98, us: 0.38, ub: 0.05, hem: 0.01, lean: ln, fr: side ? 0.08 : 0, bk: side ? 0.05 : 0};
  }
  if (L.rc) { const w = 0.165 * (L.wide ?? 1) * (side ? 0.88 : 1); return LONG.includes(L.rc.fit) ? {t: w * 0.86, m: w * 1.3, my: 0.96, b: w * 1.32, us: 0.18, ub: 0.03, hem: 0.014, lean: ln, fr, bk} : {t: w * 0.9, m: w * 1.06, my: 0.62, b: w, us: 0.24, ub: 0.2, hem: 0.006, lean: ln, fr, bk}; }
  switch (L.outfit) {
    case 'suit': return {t: wt / 2, m: wb / 2 * 1.04, my: 0.6, b: wb / 2 * 0.95, us: 0.2, ub: 0.07, hem: 0.006, lean: ln, fr, bk};
    case 'robe': return {t: wt / 2 * 0.96, m: wb / 2 * 1.0, my: 0.9, b: wb / 2 * 0.98, us: 0.2, ub: 0.04, hem: 0.012, lean: ln, fr: side ? 0.08 : 0, bk: side ? 0.05 : 0};
    case 'dress': return {t: wt / 2 * 0.88, m: wb / 2 * 0.98, my: 0.97, b: wb / 2, us: 0.24, ub: 0.03, hem: 0.016, lean: ln, fr: side ? 0.06 : 0, bk: side ? 0.05 : 0};
    case 'overalls': return {t: wt / 2 * 1.04, m: wb / 2 * 1.05, my: 0.45, b: wb / 2 * 0.9, us: 0.17, ub: 0.14, hem: 0.004, lean: ln, fr: side ? 0.12 : 0, bk};
    case 'vest': return {t: wt / 2 * 0.98, m: wb / 2 * 1.02, my: 0.58, b: wb / 2 * 0.9, us: 0.26, ub: 0.16, hem: 0.004, lean: ln, fr, bk};
    default: return {t: wt / 2, m: wb / 2 * 1.06, my: 0.55, b: wb / 2 * 0.88, us: 0.32, ub: 0.2, hem: 0.0, lean: ln, fr, bk};
  }
}
export function bodyTex(who: Who, view: View): PartTex {
  const L = LOOKS[who], {wt, wb} = bodyDims(L, view), top = -SK.TOP, bot = LONG.includes(L.rc?.fit ?? '') ? 0.47 : SK.BOT, W = Math.max(wt, wb) * 1.3 + 0.1;
  const pts = sackPts(top, bot, sackFor(who, view));
  return mk(`body:${who}:${view}`, W, SK.TOP + bot + 0.1, W / 2, SK.TOP + 0.04, 900, (g) => {
    const P = () => poly(g, pts);
    if (L.rc) { inkUnder(g, P); rcBody(g, L.rc, L, view, P, top, bot, Math.max(...pts.map((q) => q[0])), INK, OUT); return; }
    inkUnder(g, P);
    const side = view === 'side', back = view === 'back', fx = side ? 1 : 0; // fx: details shift to the front edge in side view
    g.beginPath(); P(); g.fillStyle = L.main; g.fill();
    g.save(); g.beginPath(); P(); g.clip();
    const thin = 0.0075;
    const lineP = (pts: [number, number][], w = thin, col = INK) => { g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
    const band = (y0: number, y1: number, col: string) => { g.fillStyle = col; g.fillRect(-0.5, y0, 1, y1 - y0); lineP([[-0.5, y0], [0.5, y0]]); };
    if (L.outfit === 'suit') {
      if (L.stripes) { for (let x = -0.32; x <= 0.32; x += 0.04) lineP([[x, top], [x, bot]], 0.004, L.stripes); }
      band(bot - 0.085, bot + 0.1, L.pants!);
      if (!side && !back) lineP([[0, bot - 0.08], [0, bot]], 0.005, 'rgba(36,23,38,.5)');
      if (L.apron) { // grocer's apron over the suit
        if (back) { lineP([[-0.3, -0.2], [0.3, -0.2]], 0.02, '#efe4cc'); lineP([[-0.04, -0.2], [-0.07, -0.12]], 0.014, '#efe4cc'); lineP([[0.04, -0.2], [0.07, -0.12]], 0.014, '#efe4cc'); }
        else {
          g.beginPath(); if (side) { g.moveTo(-0.02, -0.22); g.lineTo(0.3, -0.22); g.lineTo(0.3, bot + 0.02); g.lineTo(0.0, bot + 0.02); g.closePath(); }
          else { g.moveTo(-0.15, -0.22); g.lineTo(0.15, -0.22); g.lineTo(0.17, bot - 0.005); g.quadraticCurveTo(0, bot + 0.01, -0.17, bot - 0.005); g.closePath(); }
          g.fillStyle = '#efe4cc'; g.fill(); g.lineWidth = thin; g.strokeStyle = INK; g.stroke();
          lineP([[-0.3, -0.225], [0.3, -0.225]], 0.014, '#efe4cc'); lineP([[-0.3, -0.232], [0.3, -0.232]], 0.004); lineP([[-0.3, -0.216], [0.3, -0.216]], 0.004);
          if (!side) { g.beginPath(); g.rect(-0.07, -0.15, 0.14, 0.07); g.lineWidth = 0.005; g.strokeStyle = 'rgba(36,23,38,.6)'; g.stroke(); }
        }
      }
      if (back) { lineP([[0, top + 0.06], [0, bot - 0.09]], 0.005, 'rgba(36,23,38,.45)'); g.beginPath(); g.ellipse(0, top + 0.01, 0.07, 0.035, 0, 0, Math.PI); g.fillStyle = L.second; g.fill(); }
      else {
        const cx = fx * 0.085, vw = side ? 0.04 : 0.078;
        g.beginPath(); g.moveTo(cx - vw, top + 0.015); g.lineTo(cx + (side ? 0.01 : 0), top + 0.2); g.lineTo(cx + vw + (side ? 0.06 : 0), top + 0.015); g.closePath(); fillInk(g, L.second, thin);
        // tie
        const tx = cx + (side ? 0.035 : 0);
        g.beginPath(); g.moveTo(tx - 0.02, top + 0.035); g.lineTo(tx + 0.02, top + 0.035); g.lineTo(tx + 0.013, top + 0.062); g.lineTo(tx - 0.013, top + 0.062); g.closePath(); fillInk(g, L.accent, 0.006);
        g.beginPath(); g.moveTo(tx - 0.013, top + 0.062); g.lineTo(tx - 0.027, top + 0.19); g.lineTo(tx, top + 0.225); g.lineTo(tx + 0.027, top + 0.19); g.lineTo(tx + 0.013, top + 0.062); g.closePath(); fillInk(g, L.accent, 0.006);
        lineP([[tx - 0.018, top + 0.12], [tx + 0.022, top + 0.1]], 0.006, 'rgba(255,255,255,.35)');
        // lapels + opening + buttons
        lineP([[cx - vw, top + 0.015], [cx - 0.02, top + 0.22]], thin); if (!side) lineP([[cx + vw, top + 0.015], [cx + 0.02, top + 0.22]], thin);
        if (!side) { lineP([[0, top + 0.21], [0, L.apron ? -0.22 : bot - 0.085]], 0.005, 'rgba(36,23,38,.55)'); for (const y of [top + 0.27, top + 0.36]) { g.beginPath(); g.arc(0.012, y, 0.011, 0, 7); fillInk(g, '#d9c9a8', 0.004); } }
        else for (const y of [top + 0.27, top + 0.36]) { g.beginPath(); g.arc(0.115, y, 0.01, 0, 7); fillInk(g, '#d9c9a8', 0.004); }
        if (!side && !L.badge) { g.beginPath(); g.moveTo(-0.13, top + 0.16); g.lineTo(-0.095, top + 0.13); g.lineTo(-0.08, top + 0.16); g.closePath(); fillInk(g, '#f4ead6', 0.004); lineP([[-0.14, top + 0.163], [-0.07, top + 0.163]], 0.005); }
      }
      if (L.hivis) {
        for (const hy of [-0.05, 0.04]) { g.fillStyle = '#e8eff5'; g.fillRect(-0.5, hy, 1, 0.035); lineP([[-0.5, hy], [0.5, hy]], 0.005); lineP([[-0.5, hy + 0.035], [0.5, hy + 0.035]], 0.005); }
      }
      if (L.watchChain && !back) {
        g.beginPath(); g.moveTo(fx * 0.04 - 0.08, -0.17); g.quadraticCurveTo(fx * 0.06, -0.1, fx * 0.08 + 0.08, -0.17);
        g.lineWidth = 0.008; g.strokeStyle = '#e8b838'; g.stroke();
      }
      if (L.badge && !back) {
        const bx = side ? 0.095 : -0.075, byp = top + 0.18;
        g.beginPath(); g.arc(bx, byp, 0.028, 0, 7); fillInk(g, '#e8b828', 0.005);
        for (const y of [top + 0.27, top + 0.36]) { g.beginPath(); g.arc(side ? 0.115 : 0.055, y, 0.011, 0, 7); fillInk(g, '#e8b828', 0.004); if (!side) { g.beginPath(); g.arc(-0.055, y, 0.011, 0, 7); fillInk(g, '#e8b828', 0.004); } }
      }
    } else if (L.outfit === 'vest') {
      // cream shirt, vest or baseball jersey, bow tie, trousers
      g.fillStyle = L.jersey ? L.main : L.second; g.fillRect(-0.5, top - 0.1, 1, 0.8);
      band(-0.075, bot + 0.1, L.pants!);
      if (L.jersey) {
        if (L.stripes) { for (let x = -0.32; x <= 0.32; x += 0.042) lineP([[x, top], [x, bot + 0.05]], 0.006, L.stripes); }
        lineP([[-0.5, -0.06], [0.5, -0.06]], 0.022, L.second);
        if (!back) {
          const cx = side ? 0.09 : 0;
          g.beginPath(); g.moveTo(cx - 0.08, top + 0.015); g.lineTo(cx, top + 0.14); g.lineTo(cx + 0.08, top + 0.015); g.lineWidth = 0.014; g.strokeStyle = L.second; g.stroke();
          lineP([[cx, top + 0.14], [cx, -0.06]], 0.006, L.second);
          if (!side) { g.fillStyle = L.second; g.font = 'bold 0.14px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('B', -0.065, top + 0.19); }
        }
      } else {
        const V = () => {
          if (back) { g.rect(-0.5, top + 0.06, 1, -0.075 - top - 0.06); }
          else if (side) { g.moveTo(-0.5, top + 0.06); g.lineTo(0.06, top + 0.05); g.lineTo(0.13, top + 0.2); g.lineTo(0.5, top + 0.2); g.lineTo(0.5, -0.075); g.lineTo(-0.5, -0.075); g.closePath(); }
          else { g.moveTo(-0.5, top + 0.06); g.lineTo(-0.07, top + 0.04); g.lineTo(0, top + 0.21); g.lineTo(0.07, top + 0.04); g.lineTo(0.5, top + 0.06); g.lineTo(0.5, -0.07); g.lineTo(0.05, -0.07); g.lineTo(0, -0.04); g.lineTo(-0.05, -0.07); g.lineTo(-0.5, -0.07); g.closePath(); }
        };
        g.beginPath(); V(); g.fillStyle = L.main; g.fill();
        g.save(); g.beginPath(); V(); g.clip();
        if (L.stripes) { for (let x = -0.32; x < 0.32; x += 0.036) lineP([[x, top], [x, 0]], 0.012, L.stripes); }
        else { for (let x = -0.3; x < 0.3; x += 0.022) lineP([[x, top], [x, 0]], 0.003, 'rgba(36,23,38,.12)'); }
        g.restore();
        g.beginPath(); V(); inkS(g, thin);
        if (!back) {
          const bx = side ? 0.115 : 0;
          if (!side) for (const y of [top + 0.26, top + 0.33, top + 0.4]) { g.beginPath(); g.arc(0, y, 0.009, 0, 7); fillInk(g, '#f4ead6', 0.004); }
          g.beginPath(); g.moveTo(bx, top + 0.045); g.lineTo(bx - 0.05, top + 0.02); g.lineTo(bx - 0.05, top + 0.075); g.closePath(); fillInk(g, L.accent, 0.006);
          g.beginPath(); g.moveTo(bx, top + 0.045); g.lineTo(bx + 0.05, top + 0.02); g.lineTo(bx + 0.05, top + 0.075); g.closePath(); fillInk(g, L.accent, 0.006);
          g.beginPath(); g.arc(bx, top + 0.047, 0.013, 0, 7); fillInk(g, L.accent, 0.005);
        }
        lineP([[-0.5, -0.06], [0.5, -0.06]], 0.016, '#5a3a24'); g.fillStyle = '#e8c060'; if (!back) g.fillRect((side ? 0.1 : 0) - 0.014, -0.069, 0.028, 0.018);
      }
      if (L.hivis) {
        g.fillStyle = '#eef3f8'; g.fillRect(-0.5, -0.02, 1, 0.035); lineP([[-0.5, -0.02], [0.5, -0.02]], 0.005); lineP([[-0.5, 0.015], [0.5, 0.015]], 0.005);
      }
    } else if (L.outfit === 'overalls') {
      // collar of the work shirt
      if (!back) { g.beginPath(); const cx = side ? 0.09 : 0; g.moveTo(cx - 0.08, top + 0.01); g.lineTo(cx - 0.01, top + 0.07); g.lineTo(cx - 0.05, top + 0.09); g.closePath(); fillInk(g, '#f6eedc', 0.006);
        g.beginPath(); g.moveTo(cx + 0.08, top + 0.01); g.lineTo(cx + 0.01, top + 0.07); g.lineTo(cx + 0.05, top + 0.09); g.closePath(); fillInk(g, '#f6eedc', 0.006);
        for (const y of [top + 0.1, top + 0.15]) { g.beginPath(); g.arc(cx, y, 0.008, 0, 7); fillInk(g, '#fff', 0.004); } }
      // plaid hint
      for (let x = -0.3; x < 0.3; x += 0.06) lineP([[x, top], [x, 0]], 0.006, 'rgba(208,83,47,.22)');
      for (let y = top; y < 0; y += 0.06) lineP([[-0.3, y], [0.3, y]], 0.006, 'rgba(208,83,47,.22)');
      band(-0.17, bot + 0.1, L.second);
      const strap = (x0: number, y0: number, x1: number, y1: number) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = 0.05; g.strokeStyle = INK; g.stroke(); g.lineWidth = 0.035; g.strokeStyle = L.second; g.stroke(); };
      if (back) { strap(-0.13, top + 0.02, 0.08, -0.17); strap(0.13, top + 0.02, -0.08, -0.17); }
      else {
        const bx = side ? 0.06 : 0, bw = side ? 0.1 : 0.12;
        strap(bx - bw + 0.02, top + 0.19, side ? -0.06 : -0.14, top + 0.0); if (!side) strap(bx + bw - 0.02, top + 0.19, 0.14, top + 0.0);
        g.beginPath(); g.rect(bx - bw, top + 0.17, bw * 2 + (side ? 0.2 : 0), -0.16 - top - 0.17); fillInk(g, L.second, thin);
        g.beginPath(); g.rect(bx - 0.055, top + 0.23, 0.11, 0.08); g.setLineDash([0.008, 0.007]); g.lineWidth = 0.004; g.strokeStyle = '#e8c060'; g.stroke(); g.setLineDash([]);
        for (const x of side ? [bx - bw + 0.02] : [bx - bw + 0.02, bx + bw - 0.02]) { g.beginPath(); g.arc(x, top + 0.19, 0.014, 0, 7); fillInk(g, L.accent, 0.005); }
        if (!side) lineP([[0, -0.1], [0, bot]], 0.005, 'rgba(36,23,38,.45)');
      }
      if (L.hivis) {
        for (const hy of [top + 0.12, -0.04]) { g.fillStyle = '#edf3f8'; g.fillRect(-0.5, hy, 1, 0.035); lineP([[-0.5, hy], [0.5, hy]], 0.005); lineP([[-0.5, hy + 0.035], [0.5, hy + 0.035]], 0.005); }
      }
    } else if (L.outfit === 'dress') {
      if (L.dots) { g.fillStyle = L.dots; let r = 0; for (let y = top + 0.03; y < bot; y += 0.055, r++) for (let x = -0.33 + (r % 2) * 0.0325; x < 0.34; x += 0.065) { g.beginPath(); g.arc(x, y, 0.0085, 0, 7); g.fill(); } }
      // belt
      g.fillStyle = L.accent; g.fillRect(-0.5, -0.215, 1, 0.032); lineP([[-0.5, -0.215], [0.5, -0.215]], 0.006); lineP([[-0.5, -0.183], [0.5, -0.183]], 0.006);
      if (!back) { g.beginPath(); g.rect((side ? 0.1 : 0) - 0.022, -0.222, 0.044, 0.046); fillInk(g, '#f2e3c0', 0.005); }
      else { g.beginPath(); g.ellipse(-0.035, -0.2, 0.035, 0.02, 0.3, 0, 7); fillInk(g, L.accent, 0.005); g.beginPath(); g.ellipse(0.035, -0.2, 0.035, 0.02, -0.3, 0, 7); fillInk(g, L.accent, 0.005); }
      // skirt pleats + hem
      for (const x of [-0.12, -0.04, 0.04, 0.12]) lineP([[x * 0.8, -0.16], [x * 1.25, bot - 0.02]], 0.004, 'rgba(36,23,38,.28)');
      g.beginPath(); for (let x = -0.3; x <= 0.3; x += 0.03) g.lineTo(x, bot - 0.04 + Math.sin(x * 100) * 0.006); g.lineWidth = 0.005; g.strokeStyle = 'rgba(36,23,38,.4)'; g.stroke();
      // collar
      if (!back) {
        const cx = side ? 0.08 : 0;
        const petal = (s: number) => { g.beginPath(); g.moveTo(cx, top + 0.03); g.quadraticCurveTo(cx + s * 0.1, top + 0.0, cx + s * 0.11, top + 0.055); g.quadraticCurveTo(cx + s * 0.07, top + 0.11, cx, top + 0.06); g.closePath(); fillInk(g, L.second, 0.0065);
          if (L.lace) { for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(cx + s * (0.02 + k * 0.026), top + 0.085 - k * 0.006, 0.011, 0, Math.PI); g.lineWidth = 0.004; g.strokeStyle = INK; g.stroke(); } } };
        if (!side) petal(-1); petal(1);
        if (L.lace) { g.beginPath(); g.ellipse(cx + (side ? 0.03 : 0), top + 0.11, 0.022, 0.028, 0, 0, 7); fillInk(g, L.accent, 0.005); g.beginPath(); g.ellipse(cx + (side ? 0.03 : 0), top + 0.11, 0.011, 0.015, 0, 0, 7); g.fillStyle = '#fff6e0'; g.fill(); }
        else for (const y of [top + 0.13, top + 0.19, top + 0.25]) { g.beginPath(); g.arc(cx + (side ? 0.04 : 0), y, 0.009, 0, 7); fillInk(g, L.second, 0.004); }
      } else { g.beginPath(); g.ellipse(0, top + 0.02, 0.09, 0.04, 0, 0, Math.PI); fillInk(g, L.second, 0.006); }
    } else if (L.outfit === 'robe') {
      // long tunic: optional vertical stripes, a V neck in the undershirt colour, a wrapped sash with a hanging tail, a hem band
      if (L.stripes) { g.fillStyle = L.stripes; for (let x = -0.33; x < 0.34; x += 0.07) g.fillRect(x, top - 0.1, 0.022, 0.9); }
      lineP([[-0.5, bot - 0.05], [0.5, bot - 0.05]], 0.012, 'rgba(36,23,38,.35)');
      for (const x of [-0.1, 0.0, 0.1]) lineP([[x * 0.8, -0.14], [x * 1.3, bot - 0.06]], 0.004, 'rgba(36,23,38,.22)');
      g.fillStyle = L.accent; g.fillRect(-0.5, -0.2, 1, 0.05); lineP([[-0.5, -0.2], [0.5, -0.2]], 0.006); lineP([[-0.5, -0.15], [0.5, -0.15]], 0.006);
      if (!back) { const sx = side ? 0.06 : -0.06; g.beginPath(); g.moveTo(sx - 0.02, -0.16); g.lineTo(sx + 0.03, -0.16); g.lineTo(sx + 0.045, -0.03); g.lineTo(sx - 0.005, -0.045); g.closePath(); fillInk(g, L.accent, 0.005);
        const cx = side ? 0.08 : 0;
        if (L.jabot) {
          g.beginPath(); g.moveTo(cx - 0.06, top + 0.01); g.lineTo(cx - 0.045, top + 0.17); g.lineTo(cx, top + 0.19); g.lineTo(cx + 0.045, top + 0.17); g.lineTo(cx + 0.06, top + 0.01); g.closePath(); fillInk(g, L.second, thin);
          lineP([[cx, top + 0.03], [cx, top + 0.18]], 0.005, 'rgba(36,23,38,.45)');
        } else {
          g.beginPath(); g.moveTo(cx - 0.07, top + 0.01); g.lineTo(cx, top + 0.15); g.lineTo(cx + 0.07, top + 0.01); g.closePath(); fillInk(g, L.second, thin);
        }
      }
      else { g.beginPath(); g.ellipse(0, top + 0.02, 0.08, 0.035, 0, 0, Math.PI); fillInk(g, L.second, 0.006); }
    } else if (L.outfit === 'kid') {
      // striped shirt, shorts, suspenders
      for (let y = top + 0.04; y < -0.1; y += 0.07) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-0.5, y, 1, 0.025); }
      band(-0.12, bot + 0.1, L.second);
      const sus = (x0: number, x1: number) => { g.beginPath(); g.moveTo(x0, top); g.lineTo(x1, -0.12); g.lineWidth = 0.032; g.strokeStyle = INK; g.stroke(); g.lineWidth = 0.02; g.strokeStyle = L.accent; g.stroke(); };
      if (back) { sus(-0.12, 0.08); sus(0.12, -0.08); }
      else if (side) sus(0.0, 0.07);
      else { sus(-0.1, -0.085); sus(0.1, 0.085); for (const x of [-0.085, 0.085]) { g.beginPath(); g.arc(x, -0.12, 0.012, 0, 7); fillInk(g, '#f2e3c0', 0.004); } }
    }

    if (L.hanfu && !back) {
      // period court dress: shaded volume, crossed collar bands, patterned hem border, optional chest roundel
      const cx = side ? 0.08 : 0, tr = L.trim ?? L.accent, gold = '#e8c050';
      const gr = g.createLinearGradient(0, -0.1, 0, bot); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,10,30,.24)'); g.fillStyle = gr; g.fillRect(-0.5, -0.1, 1, 0.7);
      { const h = g.createLinearGradient(-0.3, 0, 0.3, 0); h.addColorStop(0, 'rgba(255,240,200,.16)'); h.addColorStop(0.35, 'rgba(255,255,255,0)'); h.addColorStop(0.75, 'rgba(20,10,30,.12)'); h.addColorStop(1, 'rgba(20,10,30,.3)'); g.fillStyle = h; g.fillRect(-0.5, -0.1, 1, 0.7);   // cylinder shading: lit left, shaded right
        g.lineWidth = 0.0045; g.strokeStyle = 'rgba(30,14,30,.3)'; for (const [x0, x1, bx] of [[-0.12, -0.2, -0.05], [0.08, 0.14, 0.03], [-0.02, -0.04, 0.05]] as number[][]) { g.beginPath(); g.moveTo(x0, top + 0.2); g.quadraticCurveTo(bx, (top + bot) / 2, x1, bot - 0.08); g.stroke(); }
        g.lineWidth = 0.011; g.strokeStyle = 'rgba(255,245,210,.14)'; g.beginPath(); g.moveTo(-0.17, top + 0.12); g.quadraticCurveTo(-0.2, (top + bot) / 2, -0.24, bot - 0.1); g.stroke(); }
      g.fillStyle = tr; g.fillRect(-0.5, bot - 0.075, 1, 0.075); lineP([[-0.5, bot - 0.075], [0.5, bot - 0.075]], 0.006);
      for (let x = -0.34; x <= 0.34; x += 0.055) { g.beginPath(); g.moveTo(x, bot - 0.055); g.lineTo(x + 0.014, bot - 0.0375); g.lineTo(x, bot - 0.02); g.lineTo(x - 0.014, bot - 0.0375); g.closePath(); g.fillStyle = gold; g.fill(); }
      { g.beginPath(); g.moveTo(cx - 0.045, top - 0.04); g.lineTo(cx + 0.045, top - 0.04); g.lineTo(cx + 0.06, top + 0.03); g.lineTo(cx - 0.06, top + 0.03); g.closePath(); fillInk(g, L.skin, 0.005); }   // neck
      const lap = (sg: number) => { g.beginPath(); g.moveTo(cx - sg * 0.09, top - 0.005); g.lineTo(cx - sg * 0.04, top - 0.005); g.lineTo(cx + sg * 0.085, -0.17); g.lineTo(cx + sg * 0.03, -0.17); g.closePath(); fillInk(g, tr, 0.006); lineP([[cx - sg * 0.065, top], [cx + sg * 0.06, -0.165]], 0.003, gold); };
      lap(1); if (!side) lap(-1);
      if (L.roundel && !side) { g.beginPath(); g.arc(cx, top + 0.29, 0.058, 0, 7); fillInk(g, gold, 0.005); g.beginPath(); g.arc(cx, top + 0.29, 0.034, 0, 7); fillInk(g, L.second, 0.004); g.beginPath(); g.arc(cx, top + 0.29, 0.013, 0, 7); g.fillStyle = gold; g.fill(); }
    }
    if (L.armor && !back) {
      // scale cuirass over the tabard: silver plate rows, leather belt with a gold buckle, gold collar edge
      g.beginPath(); g.rect(-0.5, top + 0.035, 1, -0.13 - top - 0.035); g.fillStyle = '#b4bccb'; g.fill();
      for (let r = 0, y = top + 0.07; y < -0.115; y += 0.042, r++) for (let x = -0.4 + (r % 2) * 0.03; x < 0.4; x += 0.06) { g.beginPath(); g.arc(x, y, 0.03, 0.15, Math.PI - 0.15); g.lineWidth = 0.0045; g.strokeStyle = 'rgba(36,23,38,.5)'; g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-0.5, top + 0.035, 0.5, 0.03);
      g.fillStyle = '#5a3a22'; g.fillRect(-0.5, -0.145, 1, 0.04); lineP([[-0.5, -0.145], [0.5, -0.145]], 0.005); lineP([[-0.5, -0.105], [0.5, -0.105]], 0.005);
      g.beginPath(); g.rect(-0.03, -0.152, 0.06, 0.054); fillInk(g, '#e8c050', 0.004);
      lineP([[-0.5, top + 0.035], [0.5, top + 0.035]], 0.014, L.accent);
    }
    g.restore();
    celBand(g, P, 0.035, -0.02);
    g.beginPath(); P(); inkS(g);
  });
}

// ---------- head (anchor = head centre); hair painted into the head texture ----------
function hairFront(g: G, L: Look, rx: number, ry: number) {
  const st = L.hairStyle, col = L.hair;
  g.beginPath(); hairFront2(g, L, rx, ry); g.fillStyle = col; g.fill();
  const P = () => hairFront2(g, L, rx, ry);
  celBand(g, P, 0.03, 0.02, '#c9bccc'); g.beginPath(); P(); inkS(g);
  // strands
  g.lineWidth = 0.0055; g.strokeStyle = 'rgba(36,23,38,.55)';
  const SC = 'rgba(36,23,38,.55)';   // SHAPE: strands are tapered brush strokes that follow the swoop
  if (st === 'part' || st === 'slick' || st === 'kid') { brush(g, [-rx * 0.26, -ry * 0.86], [rx * 0.25, -ry * 0.82], [rx * 0.62, -ry * 0.48], 0.002, 0.009, 0.001, SC); brush(g, [-rx * 0.05, -ry * 1.0], [rx * 0.5, -ry * 0.92], [rx * 0.86, -ry * 0.55], 0.002, 0.007, 0.001, SC); }
  if (st === 'slick') { g.beginPath(); g.moveTo(-rx * 0.5, -ry * 0.85); g.quadraticCurveTo(0, -ry * 1.05, rx * 0.5, -ry * 0.88); g.lineWidth = 0.012; g.strokeStyle = 'rgba(255,255,255,.35)'; g.stroke(); }
  if (st === 'bob' || st === 'wave' || st === 'bun') { brush(g, [rx * 0.22, -ry * 0.82], [-rx * 0.35, -ry * 0.75], [-rx * 0.85, -ry * 0.2], 0.002, 0.008, 0.001, SC); brush(g, [rx * 0.32, -ry * 0.8], [rx * 0.8, -ry * 0.7], [rx * 0.98, -ry * 0.15], 0.002, 0.007, 0.001, SC); }
  if (st === 'wave') { g.lineWidth = 0.007; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * rx * 1.05, -ry * 0.1); g.quadraticCurveTo(s * rx * 0.92, ry * 0.05, s * rx * 1.08, ry * 0.2); g.quadraticCurveTo(s * rx * 1.2, ry * 0.32, s * rx * 1.0, ry * 0.45); g.stroke(); } }
  if (st === 'kid') { for (const [x, a] of [[-0.3, -0.5], [0.0, 0], [0.32, 0.5]]) { g.save(); g.translate(rx * x, -ry * 1.04); g.rotate(a); g.beginPath(); g.moveTo(-0.025, 0.02); g.lineTo(0.0, -0.05); g.lineTo(0.025, 0.02); g.closePath(); fillInk(g, col, 0.009); g.restore(); } }
}
// path-only twin of hairFront (for the cel band + outline)
function hairFront2(g: G, L: Look, rx: number, ry: number) {
  const st = L.hairStyle;
  if (st === 'bob' || st === 'wave') {
    g.moveTo(-rx * 1.14, ry * 0.5); g.quadraticCurveTo(-rx * 1.24, -ry * 0.2, -rx * 1.06, -ry * 0.25);
    g.ellipse(0, -ry * 0.1, rx * 1.08, ry * 1.02, 0, Math.PI * 1.03, Math.PI * 1.97);
    g.quadraticCurveTo(rx * 1.24, -ry * 0.2, rx * 1.14, ry * 0.5); g.lineTo(rx * 1.24, ry * 0.66); g.quadraticCurveTo(rx * 0.98, ry * 0.6, rx * 0.8, ry * 0.46);
    g.quadraticCurveTo(rx * 0.84, -ry * 0.05, rx * 0.6, -ry * 0.48); g.lineTo(rx * 0.28, -ry * 0.74);   // SHAPE: side part notch + swept bang
    g.quadraticCurveTo(-rx * 0.1, -ry * 0.36, -rx * 0.68, -ry * 0.28); g.quadraticCurveTo(-rx * 0.86, -ry * 0.05, -rx * 0.8, ry * 0.46);
    g.quadraticCurveTo(-rx * 0.98, ry * 0.6, -rx * 1.24, ry * 0.66); g.lineTo(-rx * 1.14, ry * 0.5);
  } else if (st === 'bun') {
    g.moveTo(-rx * 1.0, -ry * 0.02); g.ellipse(0, -ry * 0.06, rx * 1.04, ry * 1.0, 0, Math.PI * 1.0, Math.PI * 2.0);
    g.quadraticCurveTo(rx * 0.95, -ry * 0.5, rx * 0.45, -ry * 0.55); g.quadraticCurveTo(rx * 0.12, -ry * 0.6, 0, -ry * 0.78);
    g.quadraticCurveTo(-rx * 0.12, -ry * 0.6, -rx * 0.45, -ry * 0.55); g.quadraticCurveTo(-rx * 0.95, -ry * 0.5, -rx * 1.0, -ry * 0.02);
  } else {
    // SHAPE: off-centre parting (x = -0.3 rx) with a sharp notch, a fringe that swoops to a pointed lock at the right temple,
    // a short pointed lock left of the part and pointed sideburns (was a symmetric rounded scallop)
    // FACES: under a hat the sides stop high (short pointed sideburn) -> no "wig / ear-muff" flaps below the brim
    const hi = st === 'slick' ? 0.08 : L.hat ? 0.24 : 0, k = st === 'kid' ? 1.06 : 1.03;
    g.moveTo(-rx * 1.0, ry * (0.06 - hi)); g.lineTo(-rx * k, -ry * 0.08); g.ellipse(0, -ry * 0.08, rx * k, ry * k, 0, Math.PI * 1.0, Math.PI * 2.0);
    g.lineTo(rx * 0.99, ry * (0.04 - hi)); g.quadraticCurveTo(rx * 0.9, -ry * (0.2 + hi), rx * 0.8, -ry * (0.36 + hi));
    g.quadraticCurveTo(rx * 0.35, -ry * (0.34 + hi), -rx * 0.14, -ry * (0.6 + hi));
    g.lineTo(-rx * 0.3, -ry * (0.76 + hi));
    g.quadraticCurveTo(-rx * 0.4, -ry * (0.6 + hi), -rx * 0.52, -ry * (0.47 + hi));
    g.quadraticCurveTo(-rx * 0.66, -ry * (0.62 + hi), -rx * 0.84, -ry * (0.5 + hi));
    g.quadraticCurveTo(-rx * 0.92, -ry * (0.25 + hi), -rx * 1.0, ry * (0.06 - hi));
  }
  g.closePath();
}
/** side view: hair covers top + back (face points +x); back view: hair covers everything but the nape */
function hairSideBack(g: G, L: Look, rx: number, ry: number, view: View) {
  const P = () => {
    if (view === 'back') {
      if (L.hairStyle === 'bob' || L.hairStyle === 'wave') { g.moveTo(-rx * 1.14, ry * 0.5); g.ellipse(0, -ry * 0.08, rx * 1.12, ry * 1.04, 0, Math.PI * 0.85, Math.PI * 2.15); g.lineTo(rx * 0.5, ry * 0.42); g.lineTo(0, ry * 0.56); g.lineTo(-rx * 0.5, ry * 0.42); g.closePath(); }
      else { // FACES: RC back of head = white ball under a dark hair CAP: lower edge at ear height with a pointed nape, crown whorl
        const lo = L.hat ? 0.36 : 0.4;   // rounded hairline below the equator, short point at the nape (no up-notch -> no "mask")
        g.moveTo(-rx * 1.0, ry * lo); g.ellipse(0, -ry * 0.04, rx * 1.04, ry * 1.0, 0, Math.PI * 0.97, Math.PI * 2.03);
        g.quadraticCurveTo(rx * 0.6, ry * (lo + 0.24), rx * 0.12, ry * (lo + 0.3)); g.lineTo(0, ry * (lo + 0.38)); g.lineTo(-rx * 0.12, ry * (lo + 0.3));
        g.quadraticCurveTo(-rx * 0.6, ry * (lo + 0.24), -rx * 1.0, ry * lo); }
    } else {
      const long = L.hairStyle === 'bob' || L.hairStyle === 'wave';
      g.moveTo(rx * 0.55, -ry * 0.82);
      g.quadraticCurveTo(rx * 0.1, -ry * 0.45, -rx * 0.12, -ry * 0.2);
      g.quadraticCurveTo(-rx * 0.3, long ? ry * 0.3 : ry * 0.05, long ? -rx * 0.3 : -rx * 0.45, long ? ry * 0.7 : ry * 0.6);
      if (long) g.quadraticCurveTo(-rx * 1.1, ry * 0.75, -rx * 1.07, 0);
      else { g.lineTo(-rx * 0.86, ry * 0.56); g.quadraticCurveTo(-rx * 1.02, ry * 0.3, -rx * 1.07, 0); }   // SHAPE: pointed nape
      g.ellipse(0, -ry * 0.04, rx * 1.07, ry * 1.04, 0, Math.PI, Math.PI * 1.72);
      g.lineTo(rx * 0.9, -ry * 0.6); g.quadraticCurveTo(rx * 0.7, -ry * 0.72, rx * 0.55, -ry * 0.82);   // SHAPE: forelock tip
    }
    g.closePath();
  };
  g.beginPath(); P(); g.fillStyle = L.hair; g.fill(); celBand(g, P, 0.03, 0.02, '#c9bccc'); g.beginPath(); P(); inkS(g);
  g.lineWidth = 0.0055; g.strokeStyle = 'rgba(36,23,38,.5)';
  if (view === 'back') { brush(g, [rx * 0.05, -ry * 0.75], [-rx * 0.2, -ry * 0.55], [-rx * 0.1, -ry * 0.3], 0.002, 0.008, 0.001, 'rgba(255,255,255,.22)'); return; }   // FACES: parting/whorl highlight
  g.beginPath(); g.moveTo(-rx * 0.2, -ry * 0.8); g.quadraticCurveTo(-rx * 0.7, -ry * 0.6, -rx * 0.8, -ry * 0.1); g.stroke();
}
export function headTex(who: Who, view: View, flush?: string): PartTex {
  const L = LOOKS[who], k = L.headK ?? 1, rx = SK.RX * k, ry = SK.RY * k;
  const big = !!L.rc?.hat;   // room for brims and plumes
  return mk(`head:${who}:${view}:${flush ?? ''}`, rx * (big ? 3.8 : 2.8), ry * (big ? 3.7 : 3.0), rx * (big ? 1.9 : 1.4), ry * (big ? 2.3 : 1.6), 1150, (g) => {
    if (L.rc) { const h = headPts(who, view, rx, ry); rcHead(g, {...L.rc, flush}, L, view, rx, ry, () => poly(g, h), INK, OUT, FACE); return; }
    // hair behind the head (bun, bob volume)
    if (L.hairStyle === 'bun') { const bx = view === 'side' ? -rx * 0.75 : 0, by = view === 'side' ? -ry * 0.75 : -ry * 1.02; g.beginPath(); g.arc(bx, by, 0.075 * k, 0, 7); fillInk(g, L.hair);
      g.beginPath(); g.arc(bx, by, 0.045 * k, 0.5, 2.6); g.lineWidth = 0.005; g.strokeStyle = 'rgba(36,23,38,.5)'; g.stroke(); }
    const hp = headPts(who, view, rx, ry), P = () => poly(g, hp);
    inkUnder(g, P);
    g.beginPath(); P(); g.fillStyle = FACE; g.fill();   // FACES: near-white ball for everybody
    g.save(); g.beginPath(); P(); g.clip(); { const sh = g.createRadialGradient(-rx * 0.35, -ry * 0.3, rx * 0.2, 0, 0, rx * 1.25); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.7, 'rgba(210,170,150,.10)'); sh.addColorStop(1, 'rgba(150,110,120,.30)'); g.fillStyle = sh; g.fillRect(-rx * 1.5, -ry * 1.5, rx * 3, ry * 3);
      if (L.hat) { const hs = g.createLinearGradient(0, -ry * 0.55, 0, -ry * 0.2); hs.addColorStop(0, 'rgba(60,30,40,.32)'); hs.addColorStop(1, 'rgba(60,30,40,0)'); g.fillStyle = hs; g.fillRect(-rx * 1.5, -ry * 0.6, rx * 3, ry * 0.5); } g.restore(); }
    celBand(g, P, 0.03, -0.035, '#ebe7ee');               // FACES: barely-there cel band (RC faces stay white)
    g.beginPath(); P(); inkS(g);
    if (view === 'front') hairFront(g, L, rx, ry);
    else hairSideBack(g, L, rx, ry, view);
    if (view === 'side') { g.beginPath(); ell(g, -rx * 0.18, ry * 0.12, 0.03 * k, 0.042 * k); fillInk(g, L.skin, 0.009); g.beginPath(); g.arc(-rx * 0.18, ry * 0.12, 0.016 * k, -1.2, 1.2); g.lineWidth = 0.005; g.stroke(); }
    if (view === 'back' && L.hairStyle !== 'bob' && L.hairStyle !== 'wave') for (const sx of [-1, 1]) { g.beginPath(); ell(g, sx * rx * 1.0, ry * 0.12, 0.028 * k, 0.04 * k); fillInk(g, FACE, 0.009); }   // FACES: ears = "back of the head" cue
    if (view === 'back') { g.beginPath(); g.moveTo(-0.05, ry * 0.86); g.quadraticCurveTo(0, ry * 0.68, 0.05, ry * 0.75); g.lineWidth = 0.005; g.strokeStyle = 'rgba(36,23,38,.4)'; g.stroke(); }
  });
}
/** hats: anchor = head centre (same frame as the head texture) */
export function hatTex(who: Who, view: View): PartTex | null {
  const L = LOOKS[who]; if (!L.hat) return null;
  const k = L.headK ?? 1, rx = SK.RX * k, ry = SK.RY * k, col = L.hatCol!, band = L.hatBand ?? INK, by0 = -ry * 0.58;
  const sd = view === 'side' ? 1 : 0;
  // SHAPE: hats sit askew (front: per-character tilt; side: brim snapped down at the front), brims are lenses with pointed,
  // up-turned tips (was flat ellipses), crowns are tapered with a pinch (was rounded domes)
  const tilt = view === 'side' ? (L.hat === 'cloche' ? 0.04 : 0.07) : view === 'back' ? -SHAPES[who].tilt : SHAPES[who].tilt;
  return mk(`hat:${who}:${view}`, rx * 3.2, ry * 2.6, rx * 1.6, ry * 1.85, 1100, (g) => {
    const by = L.hat === 'cloche' ? by0 - 0.025 : L.hat === 'cap' ? by0 + 0.01 : by0;
    g.translate(0, by); g.rotate(tilt); g.translate(0, -by);
    /** brim lens: pointed tips lifted by `up`; half = front (lower) half only */
    const lens = (cx: number, hw: number, th: number, up: number, half: boolean) => {
      g.beginPath(); g.moveTo(cx - hw, by - up);
      if (!half) g.quadraticCurveTo(cx, by - th * 1.9, cx + hw, by - up); else g.quadraticCurveTo(cx, by + th * 0.1, cx + hw, by - up);
      g.quadraticCurveTo(cx, by + th * 2.1, cx - hw, by - up); g.closePath(); fillInk(g, col);
    };
    if (L.hat === 'fedora') {
      lens(sd * 0.03, rx * 1.42, 0.036, 0.03, false);
      const C = () => { g.moveTo(-rx * 0.78, by); g.lineTo(-rx * 0.68, by - 0.15); g.quadraticCurveTo(-rx * 0.56, by - 0.205, -rx * 0.22, by - 0.19); g.lineTo(-rx * 0.02, by - 0.155);
        g.lineTo(rx * 0.2, by - 0.195); g.quadraticCurveTo(rx * 0.58, by - 0.205, rx * 0.7, by - 0.15); g.lineTo(rx * 0.8, by); g.closePath(); };
      inkUnder(g, C, 0.6);
      g.beginPath(); C(); g.fillStyle = col; g.fill(); celBand(g, C, 0.04, 0.0, '#c8bccf');
      g.save(); g.beginPath(); C(); g.clip(); g.fillStyle = band; g.beginPath(); g.moveTo(-rx, by - 0.05); g.lineTo(rx, by - 0.058); g.lineTo(rx, by - 0.008); g.lineTo(-rx, by - 0.008); g.closePath(); g.fill(); g.restore();
      g.beginPath(); C(); inkS(g);
      brush(g, [-rx * 0.12, by - 0.17], [-rx * 0.06, by - 0.13], [-rx * 0.02, by - 0.11], 0.002, 0.007, 0.001);
      lens(sd * 0.03, rx * 1.42, 0.036, 0.03, true);
    } else if (L.hat === 'cowboy') {
      // 08 Texas boss: cattleman crown with a centre crease and side pinches, wide brim curled up at both tips
      lens(sd * 0.03, rx * 1.55, 0.04, 0.085, false);
      const C = () => { g.moveTo(-rx * 0.8, by); g.lineTo(-rx * 0.74, by - 0.2); g.quadraticCurveTo(-rx * 0.6, by - 0.265, -rx * 0.26, by - 0.25); g.lineTo(0, by - 0.215);
        g.lineTo(rx * 0.26, by - 0.25); g.quadraticCurveTo(rx * 0.6, by - 0.265, rx * 0.74, by - 0.2); g.lineTo(rx * 0.82, by); g.closePath(); };
      inkUnder(g, C, 0.6);
      g.beginPath(); C(); g.fillStyle = col; g.fill(); celBand(g, C, 0.04, 0.0, '#c8bccf');
      g.save(); g.beginPath(); C(); g.clip(); g.fillStyle = band; g.beginPath(); g.moveTo(-rx, by - 0.055); g.lineTo(rx, by - 0.06); g.lineTo(rx, by - 0.01); g.lineTo(-rx, by - 0.01); g.closePath(); g.fill(); g.restore();
      g.beginPath(); C(); inkS(g);
      brush(g, [0, by - 0.21], [-rx * 0.03, by - 0.16], [-rx * 0.01, by - 0.1], 0.002, 0.007, 0.001);
      lens(sd * 0.03, rx * 1.55, 0.04, 0.085, true);
    } else if (L.hat === 'boater') {
      lens(sd * 0.02, rx * 1.34, 0.032, 0.012, false);
      const C = () => { g.moveTo(-rx * 0.74, by); g.lineTo(-rx * 0.66, by - 0.125); g.lineTo(rx * 0.66, by - 0.125); g.lineTo(rx * 0.74, by); g.closePath(); };
      inkUnder(g, C, 0.6);
      g.beginPath(); C(); g.fillStyle = col; g.fill(); g.save(); g.beginPath(); C(); g.clip(); g.fillStyle = band; g.fillRect(-rx, by - 0.062, rx * 2, 0.042);
      g.lineWidth = 0.004; g.strokeStyle = 'rgba(122,59,34,.45)'; for (let x = -rx * 0.7; x < rx * 0.7; x += 0.02) { g.beginPath(); g.moveTo(x, by - 0.125); g.lineTo(x + 0.01, by - 0.062); g.stroke(); } g.restore();
      g.beginPath(); C(); inkS(g); g.beginPath(); ell(g, 0, by - 0.125, rx * 0.66, 0.026); fillInk(g, col);
      lens(sd * 0.02, rx * 1.34, 0.032, 0.012, true);
    } else if (L.hat === 'cloche') {
      // bell pulled down on one side (asymmetric hem dipping toward the flower)
      const C = () => { g.moveTo(-rx * 1.12, by + 0.05); g.bezierCurveTo(-rx * 1.2, by - 0.24, rx * 1.14, by - 0.22, rx * 1.14, by + 0.09); g.lineTo(rx * 1.22, by + 0.13);
        g.quadraticCurveTo(rx * 0.3, by + 0.02, -rx * 1.0, by + 0.09); g.lineTo(-rx * 1.12, by + 0.05); g.closePath(); };
      inkUnder(g, C, 0.6);
      g.beginPath(); C(); g.fillStyle = col; g.fill(); celBand(g, C, 0.04, 0.02, '#c8bccf');
      g.save(); g.beginPath(); C(); g.clip(); g.beginPath(); g.moveTo(-rx * 1.2, by + 0.01); g.quadraticCurveTo(0, by - 0.06, rx * 1.2, by + 0.05); g.lineWidth = 0.035; g.strokeStyle = band; g.stroke(); g.restore();
      g.beginPath(); C(); inkS(g);
      const fx = sd ? -rx * 0.45 : rx * 0.62; // flower
      for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.beginPath(); g.arc(fx + Math.cos(a) * 0.022, by - 0.04 + Math.sin(a) * 0.022, 0.019, 0, 7); fillInk(g, '#f2e3c0', 0.005); }
      g.beginPath(); g.arc(fx, by - 0.04, 0.014, 0, 7); fillInk(g, '#f2b234', 0.005);
    } else if (L.hat === 'pith') {
      // 06: colonial pith helmet: a tall rounded dome, a ribbed band, and a wide brim that dips at front and back
      const D = () => { g.moveTo(-rx * 0.98, by - 0.02); g.bezierCurveTo(-rx * 1.06, by - 0.3, rx * 1.06, by - 0.3, rx * 0.98, by - 0.02); g.closePath(); };
      const R = () => { g.moveTo(-rx * 1.5, by + 0.035); g.quadraticCurveTo(0, by - 0.06, rx * 1.5, by + 0.035); g.quadraticCurveTo(0, by + 0.01, -rx * 1.5, by + 0.035); g.closePath(); };
      inkUnder(g, D, 0.6); inkUnder(g, R, 0.6);
      g.beginPath(); D(); g.fillStyle = col; g.fill(); celBand(g, D, 0.04, 0.02, '#c8bccf');
      g.save(); g.beginPath(); D(); g.clip(); g.fillStyle = band; g.fillRect(-rx * 1.1, by - 0.065, rx * 2.2, 0.04); g.restore();
      g.beginPath(); D(); inkS(g);
      g.beginPath(); g.arc(0, by - 0.255, 0.014, 0, 7); fillInk(g, band, 0.005);
      g.beginPath(); R(); fillInk(g, col);
    } else if (L.hat === 'turban') {
      // 06: a tall wound turban: wider than the head, a peaked crown, crossing folds and a fan of cloth at the front
      const C = () => { g.moveTo(-rx * 1.18, by + 0.06); g.bezierCurveTo(-rx * 1.42, by - 0.3, -rx * 0.2, by - 0.36, 0, by - 0.31); g.bezierCurveTo(rx * 0.25, by - 0.36, rx * 1.42, by - 0.3, rx * 1.2, by + 0.07); g.quadraticCurveTo(0, by - 0.01, -rx * 1.18, by + 0.06); g.closePath(); };
      inkUnder(g, C, 0.6);
      g.beginPath(); C(); g.fillStyle = col; g.fill(); celBand(g, C, 0.04, 0.02, '#c8bccf');
      g.save(); g.beginPath(); C(); g.clip(); g.lineWidth = 0.008; g.strokeStyle = band;
      for (const k of [-0.2, -0.13, -0.06, 0.01]) { g.beginPath(); g.moveTo(-rx * 1.3, by + k + 0.06); g.quadraticCurveTo(0, by + k - 0.08, rx * 1.3, by + k - 0.04); g.stroke(); }
      for (const k of [-0.16, -0.06]) { g.beginPath(); g.moveTo(rx * 1.3, by + k + 0.06); g.quadraticCurveTo(0, by + k - 0.06, -rx * 1.3, by + k - 0.05); g.stroke(); }
      g.restore(); g.beginPath(); C(); inkS(g);
      const fx = sd ? rx * 0.55 : 0; g.beginPath(); g.moveTo(fx, by - 0.04); g.lineTo(fx - 0.045, by - 0.16); g.quadraticCurveTo(fx, by - 0.19, fx + 0.045, by - 0.16); g.closePath(); fillInk(g, band, 0.005);
    } else if (L.hat === 'mortar') {
      // scholar/court cap: dark skull-cap, a flat gold-edged board on top, bead tassels hanging off the corner
      const gold = '#e8c050';
      const Cb = () => { g.moveTo(-rx * 0.98, by + 0.05); g.lineTo(-rx * 0.88, by - 0.065); g.quadraticCurveTo(0, by - 0.11, rx * 0.88, by - 0.065); g.lineTo(rx * 0.98, by + 0.05); g.quadraticCurveTo(0, by - 0.005, -rx * 0.98, by + 0.05); g.closePath(); };
      inkUnder(g, Cb, 0.6); g.beginPath(); Cb(); g.fillStyle = col; g.fill(); celBand(g, Cb, 0.04, 0.02, '#c8bccf');
      g.beginPath(); Cb(); inkS(g);
      g.fillStyle = gold; g.fillRect(-rx * 0.92, by - 0.035, rx * 1.84, 0.022);
      const Bd = () => { g.moveTo(-rx * 1.3, by - 0.1); g.lineTo(-rx * 1.15, by - 0.17); g.lineTo(rx * 1.15, by - 0.17); g.lineTo(rx * 1.3, by - 0.1); g.closePath(); };
      inkUnder(g, Bd, 0.6); g.beginPath(); Bd(); g.fillStyle = col; g.fill(); g.beginPath(); Bd(); inkS(g);
      g.fillStyle = gold; g.fillRect(-rx * 1.3, by - 0.105, rx * 2.6, 0.02); lineP2(g, -rx * 1.3, by - 0.105, rx * 1.3, by - 0.105);
      const cols = ['#d8402c', '#3a9a6a', '#3a6ac8', '#fff0c0'];
      for (const sx of sd ? [0.9] : [-1.18, 1.18]) for (let i = 0; i < 3; i++) { const x = rx * sx + (i - 1) * 0.022; g.beginPath(); g.moveTo(x, by - 0.1); g.lineTo(x, by + 0.02 + i * 0.012); g.lineWidth = 0.004; g.strokeStyle = INK; g.stroke();
        for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(x, by - 0.06 + j * 0.032 + i * 0.004, 0.0105, 0, 7); fillInk(g, cols[(i + j) % 4], 0.0035); } }
    } else if (L.hat === 'helm') {
      // metal helmet: dome with a centre ridge, rim band and a red plume ball on a short stalk
      const Cd = () => { g.moveTo(-rx * 1.04, by + 0.045); g.bezierCurveTo(-rx * 1.12, by - 0.3, rx * 1.12, by - 0.3, rx * 1.04, by + 0.045); g.quadraticCurveTo(0, by + 0.075, -rx * 1.04, by + 0.045); g.closePath(); };
      inkUnder(g, Cd, 0.6); g.beginPath(); Cd(); g.fillStyle = col; g.fill(); celBand(g, Cd, 0.05, 0.02, '#8a90a2');
      g.save(); g.beginPath(); Cd(); g.clip(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(-rx * 0.4, by - 0.13, 0.05, 0.028, -0.6, 0, 7); g.fill(); g.restore();
      g.beginPath(); Cd(); inkS(g);
      g.fillStyle = band; g.fillRect(-rx * 1.04, by - 0.02, rx * 2.08, 0.03); lineP2(g, -rx * 1.04, by - 0.02, rx * 1.04, by - 0.02); lineP2(g, -rx * 1.04, by + 0.01, rx * 1.04, by + 0.01);
      g.beginPath(); g.moveTo(0, by - 0.02); g.lineTo(0, by - 0.215); g.lineWidth = 0.008; g.strokeStyle = band; g.stroke();
      g.beginPath(); g.arc(0, by - 0.245, 0.034, 0, 7); fillInk(g, '#c8283a', 0.005);
    } else if (L.hat === 'wrap') {
      // head-wrap: a soft bulging dome a little wider than the head, sitting low on the brow, with diagonal wrap folds and a tucked end
      const C = () => { g.moveTo(-rx * 1.1, by + 0.06); g.bezierCurveTo(-rx * 1.3, by - 0.22, rx * 1.28, by - 0.24, rx * 1.12, by + 0.07); g.quadraticCurveTo(0, by + 0.0, -rx * 1.1, by + 0.06); g.closePath(); };
      inkUnder(g, C, 0.6);
      g.beginPath(); C(); g.fillStyle = col; g.fill(); celBand(g, C, 0.04, 0.02, '#c8bccf');
      g.save(); g.beginPath(); C(); g.clip(); g.lineWidth = 0.007; g.strokeStyle = band;
      for (const k of [-0.1, -0.04, 0.02, 0.08]) { g.beginPath(); g.moveTo(-rx * 1.2, by + k + 0.06); g.quadraticCurveTo(0, by + k - 0.07, rx * 1.2, by + k - 0.02); g.stroke(); }
      g.restore(); g.beginPath(); C(); inkS(g);
      g.beginPath(); g.ellipse(sd ? -rx * 0.6 : rx * 0.55, by - 0.06, 0.03, 0.022, 0.5, 0, 7); fillInk(g, col, 0.005);
    } else if (L.hat === 'cap') {
      // crown puffs forward over a pointed peak (side) / a shield-shaped peak (front)
      const C = sd ? () => { g.moveTo(-rx * 1.06, by + 0.02); g.bezierCurveTo(-rx * 1.2, by - 0.2, rx * 1.0, by - 0.23, rx * 1.22, by - 0.01); g.quadraticCurveTo(0, by + 0.05, -rx * 1.06, by + 0.02); g.closePath(); }
        : () => { g.moveTo(-rx * 1.08, by + 0.02); g.bezierCurveTo(-rx * 1.24, by - 0.17, rx * 1.1, by - 0.21, rx * 1.14, by - 0.0); g.quadraticCurveTo(0, by + 0.05, -rx * 1.08, by + 0.02); g.closePath(); };
      inkUnder(g, C, 0.6);
      g.beginPath(); C(); g.fillStyle = col; g.fill(); celBand(g, C, 0.04, 0.02, '#c8bccf');
      g.save(); g.beginPath(); C(); g.clip(); g.lineWidth = 0.004; g.strokeStyle = 'rgba(36,23,38,.35)';
      for (const a of [-0.6, -0.2, 0.2, 0.6]) { g.beginPath(); g.moveTo(sd * rx * 0.1, by - 0.13); g.lineTo(a * rx * 1.4, by + 0.03); g.stroke(); } g.restore();
      g.beginPath(); C(); inkS(g);
      g.beginPath(); g.arc(sd * rx * 0.1, by - 0.13, 0.016, 0, 7); fillInk(g, col, 0.006);
      g.beginPath();
      if (sd) { g.moveTo(rx * 0.2, by + 0.015); g.lineTo(rx * 1.5, by + 0.07); g.quadraticCurveTo(rx * 1.0, by + 0.075, rx * 0.25, by + 0.05); g.closePath(); }
      else { g.moveTo(-rx * 0.8, by + 0.02); g.quadraticCurveTo(0, by - 0.005, rx * 0.8, by + 0.02); g.lineTo(rx * 0.66, by + 0.06); g.quadraticCurveTo(0, by + 0.09, -rx * 0.66, by + 0.06); g.closePath(); }
      fillInk(g, col);
    } else if (L.hat === 'hardhat') {
      // road-crew safety helmet: dome shell, center crest rib, jutting front visor
      const C = () => { g.moveTo(-rx * 1.12, by + 0.02); g.bezierCurveTo(-rx * 1.14, by - 0.26, rx * 1.14, by - 0.26, rx * 1.12, by + 0.02); g.closePath(); };
      inkUnder(g, C, 0.6); g.beginPath(); C(); g.fillStyle = col; g.fill(); celBand(g, C, 0.04, 0.02, '#c8bccf'); g.beginPath(); C(); inkS(g);
      // raised crest ridge
      g.beginPath(); g.moveTo(-rx * 0.2, by - 0.22); g.quadraticCurveTo(0, by - 0.27, rx * 0.2, by - 0.22); g.lineTo(rx * 0.22, by - 0.03); g.lineTo(-rx * 0.22, by - 0.03); g.closePath(); fillInk(g, band, 0.006);
      // flared visor brim
      g.beginPath();
      if (sd) { g.moveTo(-rx * 1.16, by + 0.01); g.lineTo(rx * 1.48, by + 0.03); g.quadraticCurveTo(rx * 1.1, by + 0.065, -rx * 1.14, by + 0.04); }
      else { g.moveTo(-rx * 1.24, by + 0.02); g.quadraticCurveTo(0, by - 0.015, rx * 1.24, by + 0.02); g.quadraticCurveTo(0, by + 0.065, -rx * 1.24, by + 0.02); }
      g.closePath(); fillInk(g, col);
    } else if (L.hat === 'beanie') {
      // knit wool beanie with ribbed fold-over cuff and pom-pom on top
      g.beginPath(); g.arc(sd * -rx * 0.08, by - 0.22, 0.048, 0, 7); fillInk(g, band, 0.008);
      const C = () => { g.moveTo(-rx * 1.06, by + 0.03); g.bezierCurveTo(-rx * 1.12, by - 0.25, rx * 1.12, by - 0.25, rx * 1.06, by + 0.03); g.closePath(); };
      inkUnder(g, C, 0.6); g.beginPath(); C(); g.fillStyle = col; g.fill(); celBand(g, C, 0.04, 0.02, '#c8bccf');
      g.save(); g.beginPath(); C(); g.clip(); g.lineWidth = 0.005; g.strokeStyle = 'rgba(36,23,38,.32)';
      for (const a of [-0.65, -0.3, 0.0, 0.3, 0.65]) { g.beginPath(); g.moveTo(0, by - 0.2); g.quadraticCurveTo(a * rx * 0.9, by - 0.1, a * rx * 1.1, by + 0.03); g.stroke(); } g.restore();
      g.beginPath(); C(); inkS(g);
      // ribbed folded cuff
      g.beginPath(); g.roundRect(-rx * 1.1, by - 0.03, rx * 2.2, 0.07, 0.025); fillInk(g, col, 0.008);
      for (let kx = -rx * 0.9; kx <= rx * 0.9; kx += rx * 0.22) { g.beginPath(); g.moveTo(kx, by - 0.03); g.lineTo(kx, by + 0.04); g.lineWidth = 0.004; g.strokeStyle = INK; g.stroke(); }
    } else if (L.hat === 'bowler') {
      lens(sd * 0.02, rx * 1.32, 0.034, 0.045, false);
      const C = () => { g.moveTo(-rx * 0.88, by); g.bezierCurveTo(-rx * 0.9, by - 0.23, rx * 0.9, by - 0.23, rx * 0.88, by); g.closePath(); };
      inkUnder(g, C, 0.6); g.beginPath(); C(); g.fillStyle = col; g.fill(); celBand(g, C, 0.04, 0.0, '#c8bccf');
      g.save(); g.beginPath(); C(); g.clip(); g.fillStyle = band; g.fillRect(-rx, by - 0.048, rx * 2, 0.038); g.restore();
      g.beginPath(); C(); inkS(g);
      lens(sd * 0.02, rx * 1.32, 0.034, 0.045, true);
    } else if (L.hat === 'tophat') {
      lens(sd * 0.02, rx * 1.36, 0.032, 0.022, false);
      const C = () => { g.moveTo(-rx * 0.72, by); g.lineTo(-rx * 0.8, by - 0.34); g.lineTo(rx * 0.8, by - 0.34); g.lineTo(rx * 0.72, by); g.closePath(); };
      inkUnder(g, C, 0.6); g.beginPath(); C(); g.fillStyle = col; g.fill(); celBand(g, C, 0.04, 0.0, '#c8bccf');
      g.save(); g.beginPath(); C(); g.clip(); g.fillStyle = band; g.fillRect(-rx, by - 0.06, rx * 2, 0.048); g.restore();
      g.beginPath(); C(); inkS(g); g.beginPath(); ell(g, 0, by - 0.34, rx * 0.8, 0.026); fillInk(g, col);
      lens(sd * 0.02, rx * 1.36, 0.032, 0.022, true);
    } else if (L.hat === 'cophelmet') {
      const C = () => { g.moveTo(-rx * 1.02, by + 0.02); g.bezierCurveTo(-rx * 1.06, by - 0.31, rx * 1.06, by - 0.31, rx * 1.02, by + 0.02); g.closePath(); };
      inkUnder(g, C, 0.6); g.beginPath(); C(); g.fillStyle = col; g.fill(); celBand(g, C, 0.04, 0.02, '#c8bccf'); g.beginPath(); C(); inkS(g);
      g.beginPath(); g.arc(0, by - 0.25, 0.026, 0, 7); fillInk(g, col, 0.006);
      // brass police shield on front
      if (view !== 'back') { const bx = sd ? rx * 0.55 : 0; g.beginPath(); g.moveTo(bx, by - 0.16); g.lineTo(bx + 0.05, by - 0.11); g.lineTo(bx, by - 0.04); g.lineTo(bx - 0.05, by - 0.11); g.closePath(); fillInk(g, band, 0.005); }
      lens(sd * 0.03, rx * 1.24, 0.028, 0.0, true);
    } else if (L.hat === 'ballcap') {
      // 1904 flat-top pillbox baseball cap with two horizontal stripes + curved visor
      const C = () => { g.moveTo(-rx * 0.96, by + 0.01); g.lineTo(-rx * 0.92, by - 0.16); g.quadraticCurveTo(0, by - 0.2, rx * 0.92, by - 0.16); g.lineTo(rx * 0.96, by + 0.01); g.closePath(); };
      inkUnder(g, C, 0.6); g.beginPath(); C(); g.fillStyle = col; g.fill(); celBand(g, C, 0.04, 0.02, '#c8bccf');
      g.save(); g.beginPath(); C(); g.clip(); g.fillStyle = band; g.fillRect(-rx, by - 0.075, rx * 2, 0.028); g.fillRect(-rx, by - 0.135, rx * 2, 0.02); g.restore();
      g.beginPath(); C(); inkS(g);
      g.beginPath();
      if (sd) { g.moveTo(rx * 0.2, by + 0.01); g.lineTo(rx * 1.48, by + 0.06); g.quadraticCurveTo(rx * 1.0, by + 0.07, rx * 0.25, by + 0.045); g.closePath(); }
      else { g.moveTo(-rx * 0.85, by + 0.015); g.quadraticCurveTo(0, by - 0.005, rx * 0.85, by + 0.015); g.lineTo(rx * 0.68, by + 0.055); g.quadraticCurveTo(0, by + 0.085, -rx * 0.68, by + 0.055); g.closePath(); }
      fillInk(g, band);
    }
  });
}

// ---------- face layers (shared by everybody; anchor = their own centre) ----------
export type Expr = 'neutral' | 'happy' | 'fake' | 'sad' | 'smirk' | 'worried' | 'surprised' | 'closed' | 'wink' | 'angry' | 'smug' | 'tired' | 'proud'
  | 'rage' | 'grin' | 'shock' | 'laugh' | 'cry' | 'furious' | 'asleep';   // FACES: peak-only expressions (teeth grid / big open mouth) - the defaults are small asymmetric mouths
type EyeK = 'dot' | 'happy' | 'wide' | 'half' | 'closed' | 'wink' | 'tired' | 'blink' | 'lid';
type BrowK = 'flat' | 'up' | 'high' | 'worried' | 'angry' | 'smirk';
export type MouthK = 'line' | 'smile' | 'grin' | 'teeth' | 'frown' | 'smirk' | 'o' | 'wavy' | 'pant' | 'grit' | 'laugh' | 'wail' | 'snore';
// FACES: RC default = lidded deadpan eye + thick angled brow + small (10-15 % HW) asymmetric mouth; teeth grids only for rage / fake / grin
export const EXPR: Record<Expr, {e: EyeK; b: BrowK; m: MouthK}> = {
  neutral: {e: 'lid', b: 'flat', m: 'line'}, happy: {e: 'happy', b: 'up', m: 'smile'}, fake: {e: 'wide', b: 'high', m: 'teeth'},
  sad: {e: 'dot', b: 'worried', m: 'frown'}, smirk: {e: 'half', b: 'smirk', m: 'smirk'}, worried: {e: 'wide', b: 'worried', m: 'wavy'},
  surprised: {e: 'wide', b: 'high', m: 'o'}, closed: {e: 'closed', b: 'flat', m: 'smile'}, wink: {e: 'wink', b: 'smirk', m: 'smirk'},
  angry: {e: 'lid', b: 'angry', m: 'frown'}, smug: {e: 'half', b: 'smirk', m: 'smile'}, tired: {e: 'tired', b: 'worried', m: 'pant'}, proud: {e: 'lid', b: 'up', m: 'smirk'},
  laugh: {e: 'happy', b: 'up', m: 'laugh'}, cry: {e: 'closed', b: 'worried', m: 'wail'}, furious: {e: 'half', b: 'angry', m: 'frown'}, asleep: {e: 'closed', b: 'flat', m: 'snore'},
  rage: {e: 'dot', b: 'angry', m: 'grit'}, grin: {e: 'wide', b: 'up', m: 'grin'}, shock: {e: 'wide', b: 'high', m: 'teeth'},
};
export type Vis = 'M' | 'A' | 'E' | 'O';
const EX = 0.075;   // eye half spacing
/** q = pupil offset step (-2..2, toward the gaze target) for eyes that have whites; black-oval eyes move as a whole (rig) */
/** painted eye: almond white, dark iris with a catch-light, heavy upper lid line, soft lash tick; `open` = visible fraction (1 wide ... 0.4 deadpan) */
function richEye(g: G, x: number, s: number, px: number, open: number, big: number) {
  const rx = 0.031 * big, ry = 0.027 * big, top = -ry + 2 * ry * (1 - open);
  g.save(); g.beginPath(); g.rect(x - 0.06, top, 0.12, 0.12); g.clip();
  g.beginPath(); ell(g, x, 0, rx, ry); fillInk(g, '#fbf6ee', 0.0045);
  g.beginPath(); g.arc(x + px, 0.002, ry * 0.78, 0, 7); g.fillStyle = '#4a2c1c'; g.fill();
  g.beginPath(); g.arc(x + px, 0.002, ry * 0.42, 0, 7); g.fillStyle = INK; g.fill();
  g.beginPath(); g.arc(x + px - 0.006, -0.006, 0.0052 * big, 0, 7); g.fillStyle = '#fff'; g.fill();
  g.beginPath(); g.arc(x + px + 0.005, 0.009, 0.0026 * big, 0, 7); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill();
  g.restore();
  brush(g, [x - s * 0.034 * big, top + 0.004], [x, top - 0.002], [x + s * 0.034 * big, top + 0.006 - s * 0.003], 0.006, 0.011, 0.004);   // upper lid
  brush(g, [x + s * 0.03 * big, top + 0.006], [x + s * 0.04 * big, top - 0.004], [x + s * 0.046 * big, top - 0.012], 0.003, 0.005, 0.001);   // outer lash tick
}
export function eyesTex(k: EyeK, q = 0, rich = false): PartTex {
  q = Math.max(-2, Math.min(2, Math.round(q))); const px = q * 0.0085;
  return mk(`eyes:${k}:${q}${rich ? ':r' : ''}`, 0.32, 0.16, 0.16, 0.08, 1300, (g) => {
    for (const s of [-1, 1]) {
      const x = s * EX; let kk = k;
      if (k === 'wink') kk = s > 0 ? 'happy' : 'dot';
      g.beginPath();
      if (rich && (kk === 'dot' || kk === 'wide' || kk === 'lid' || kk === 'half' || kk === 'tired')) { richEye(g, x, s, px, kk === 'wide' ? 1 : kk === 'dot' ? 0.82 : kk === 'lid' ? 0.58 : 0.5, kk === 'wide' ? 1.18 : 1); if (kk === 'tired') { g.beginPath(); g.arc(x, 0.03, 0.026, Math.PI * 0.2, Math.PI * 0.8); g.lineWidth = 0.004; g.strokeStyle = 'rgba(120,70,80,.5)'; g.stroke(); } continue; }
      if (kk === 'dot') { ell(g, x, 0, 0.019, 0.027); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(x - 0.006, -0.01, 0.0055, 0, 7); g.fillStyle = '#fff'; g.fill(); }
      else if (kk === 'wide' && RC) { ell(g, x, 0, 0.062, 0.064); fillInk(g, '#fff', 0.0135); g.beginPath(); g.arc(x + px * 1.8, 0.002, 0.018, 0, 7); g.fillStyle = INK; g.fill(); }
      else if (kk === 'wide') { ell(g, x, 0, 0.034, 0.038); fillInk(g, '#fff', 0.008); g.beginPath(); g.arc(x + px, 0.004, 0.014, 0, 7); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(x + px - 0.004, -0.001, 0.004, 0, 7); g.fillStyle = '#fff'; g.fill(); }
      else if (kk === 'lid') { // FACES: RC deadpan - tall black oval, flat upper lid cutting across the top third, lid bar tilts down toward the nose
        g.save(); g.beginPath(); g.moveTo(x - 0.05, -0.006 + s * 0.002); g.lineTo(x + 0.05, -0.006 - s * 0.002); g.lineTo(x + 0.05, 0.06); g.lineTo(x - 0.05, 0.06); g.closePath(); g.clip();
        g.beginPath(); ell(g, x, 0.004, 0.0205, 0.03); g.fillStyle = INK; g.fill(); g.restore();
        brush(g, [x - s * 0.031, -0.0075 - 0.0005], [x, -0.0075], [x + s * 0.031, -0.0055], 0.009, 0.0095, 0.004); }
      else if (kk === 'happy') brush(g, [x - 0.026, 0.0075], [x, -0.0315], [x + 0.026, 0.0075], 0.004, 0.013, 0.004);   // SHAPE: tapered arcs
      else if (kk === 'closed') brush(g, [x - 0.0224, -0.003], [x, 0.027], [x + 0.0224, -0.003], 0.004, 0.012, 0.004);
      else if (kk === 'blink') { g.moveTo(x - 0.022, 0.004); g.quadraticCurveTo(x, 0.01, x + 0.022, 0.004); g.lineWidth = 0.01; g.strokeStyle = INK; g.stroke(); }
      else if (kk === 'half' || kk === 'tired') {
        g.ellipse(x, 0, 0.02, 0.026, 0, 0, Math.PI); g.closePath(); g.fillStyle = INK; g.fill();
        g.beginPath(); g.moveTo(x - 0.03, -0.001); g.lineTo(x + 0.03, -0.001); g.lineWidth = 0.009; g.strokeStyle = INK; g.stroke();
        if (kk === 'tired') { g.beginPath(); g.arc(x, 0.012, 0.026, Math.PI * 0.2, Math.PI * 0.8); g.lineWidth = 0.004; g.strokeStyle = 'rgba(36,23,38,.6)'; g.stroke(); }
      }
    }
  });
}
/** SHAPE: brows are wedges - thick blunt inner end (24 mm), tapering to a point outside (was a uniform 15 mm stroke) */
export function browsTex(k: BrowK, rich = false, hair = INK): PartTex {
  return mk(`brows3:${k}${rich ? ':r' + hair : ''}`, 0.36, 0.15, 0.18, 0.075, 1300, (g) => {
    for (const s of [-1, 1]) {
      // FACES: RC brows are blunt dark slabs 4-6 % HW thick, ~23 % HW long, close to the eyes, always tilted
      const i = s * 0.022, o = s * 0.134, W0 = rich ? 0.02 : 0.029, WM = rich ? 0.018 : 0.026, W1 = rich ? 0.005 : 0.011;
      const b = (y0: number, cy: number, y1: number, w0 = W0) => { const r = rich ? -0.007 : 0; brush(g, [i, y0], [(i + o) / 2, cy + r], [o, y1], rich ? Math.min(w0, 0.021) : w0, WM, W1, rich ? hair : INK);   // painted brows: slimmer, arched, in the hair colour
        if (rich) brush(g, [i + s * 0.012, y0 - 0.004], [(i + o) / 2, cy + r - 0.005], [o - s * 0.02, y1 - 0.002], 0.003, 0.004, 0.001, 'rgba(255,255,255,.22)'); };
      if (k === 'flat') b(0.01, -0.004, -0.004);
      else if (k === 'up') b(0.002, -0.026, -0.002);
      else if (k === 'high') b(-0.016, -0.044, -0.018);
      else if (k === 'worried') b(-0.024, -0.008, 0.012);
      else if (k === 'angry') b(0.022, 0.002, -0.014, 0.028);
      else if (k === 'smirk') { if (s > 0) b(-0.012, -0.042, -0.014); else b(0.012, 0.008, 0.004); }
    }
  });
}
export function mouthTex(m: MouthK, v: Vis, rich = false): PartTex {
  return mk(`mouth2:${m}:${v}${rich ? ':r' : ''}`, 0.28, 0.2, 0.14, 0.08, 1300, (g) => {
    const L = 0.0095; g.strokeStyle = INK; g.lineWidth = L;
    const openD = (w: number, h: number, teeth = true) => { // open "D" mouth with tongue + top teeth
      const P = () => { g.moveTo(-w, -0.012); g.quadraticCurveTo(0, -0.022, w, -0.012); g.quadraticCurveTo(w * 0.95, h, 0, h); g.quadraticCurveTo(-w * 0.95, h, -w, -0.012); g.closePath(); };
      g.beginPath(); P(); g.fillStyle = '#6a1e2a'; g.fill();
      g.save(); g.beginPath(); P(); g.clip(); g.beginPath(); ell(g, 0, h, w * 0.65, h * 0.5); g.fillStyle = '#e8737a'; g.fill();
      if (teeth) { g.fillStyle = '#fff'; g.fillRect(-w, -0.03, w * 2, 0.026); }
      g.restore(); g.beginPath(); P(); inkS(g, L);
    };
    const teethBox = (w: number, h: number, gap: number) => { // rounded box of teeth (reference "grin")
      const P = () => { const r = Math.min(h / 2, 0.02); g.moveTo(-w + r, -h / 2); g.lineTo(w - r, -h / 2); g.quadraticCurveTo(w, -h / 2, w, -h / 2 + r); g.lineTo(w, h / 2 - r); g.quadraticCurveTo(w, h / 2, w - r, h / 2); g.lineTo(-w + r, h / 2); g.quadraticCurveTo(-w, h / 2, -w, h / 2 - r); g.lineTo(-w, -h / 2 + r); g.quadraticCurveTo(-w, -h / 2, -w + r, -h / 2); g.closePath(); };
      g.beginPath(); P(); g.fillStyle = gap > 0 ? '#6a1e2a' : '#fff'; g.fill();
      g.save(); g.beginPath(); P(); g.clip(); g.fillStyle = '#fff';
      if (gap > 0) { g.fillRect(-w, -h / 2, w * 2, (h - gap) / 2); g.fillRect(-w, gap / 2, w * 2, (h - gap) / 2); }
      g.lineWidth = 0.005; g.strokeStyle = INK; const n = Math.round(w / 0.019);
      for (let i = -n + 1; i < n; i++) { g.beginPath(); g.moveTo(i * (w / n), -h / 2); g.lineTo(i * (w / n), h / 2); g.stroke(); }
      g.beginPath(); g.moveTo(-w, gap > 0 ? -gap / 2 : 0); g.lineTo(w, gap > 0 ? -gap / 2 : 0); if (gap > 0) { g.moveTo(-w, gap / 2); g.lineTo(w, gap / 2); } g.stroke();
      g.restore(); g.beginPath(); P(); inkS(g, L);
    };
    const talkOpen = v !== 'M';
    if (m === 'teeth' || m === 'grit') {
      const w = m === 'teeth' ? 0.06 : 0.048;   // FACES: peak-only (rage / fake / shock)
      teethBox(w, v === 'A' ? 0.06 : v === 'O' ? 0.055 : 0.042, v === 'A' ? 0.022 : v === 'O' ? 0.016 : v === 'E' ? 0.008 : 0);
      if (m === 'teeth') { g.beginPath(); g.moveTo(-w - 0.012, -0.016); g.quadraticCurveTo(-w - 0.004, -0.004, -w, 0.0); g.moveTo(w + 0.012, -0.016); g.quadraticCurveTo(w + 0.004, -0.004, w, 0.0); g.lineWidth = 0.007; g.stroke(); }
      return;
    }
    if (talkOpen) {
      // FACES: talking shapes stay small (A ~14 % HW); only 'grin' opens wide
      if (v === 'A') openD(m === 'grin' ? 0.058 : 0.036, m === 'grin' ? 0.065 : 0.045, m === 'grin');
      else if (v === 'E') openD(m === 'grin' ? 0.06 : 0.038, 0.026, m === 'grin');
      else { g.beginPath(); ell(g, 0.003, 0.01, 0.019, 0.025); g.fillStyle = '#6a1e2a'; g.fill(); inkS(g, L); }
      return;
    }
    if (rich && (m === 'line' || m === 'smile' || m === 'smirk' || m === 'frown')) {   // painted lips: a rose lower lip with a catch-light, dimple ticks at the corners
      const dy = m === 'frown' ? 0.004 : 0.016; g.beginPath(); ell(g, 0.004, dy, 0.019, 0.0085); g.fillStyle = 'rgba(214,112,118,.75)'; g.fill();
      g.beginPath(); ell(g, 0.0, dy - 0.0015, 0.008, 0.0022); g.fillStyle = 'rgba(255,235,230,.7)'; g.fill();
      g.lineWidth = 0.0035; g.strokeStyle = 'rgba(120,60,70,.55)'; const up = m === 'frown' ? 1 : -1;
      g.beginPath(); g.moveTo(-0.034, 0.0 + up * 0.004); g.quadraticCurveTo(-0.039, -0.006 * up, -0.036, -0.012 * up); g.moveTo(0.04, -0.004 + up * 0.004); g.quadraticCurveTo(0.045, -0.01 * up, 0.042, -0.016 * up); g.stroke(); }
    g.beginPath();
    // FACES: RC mouths are SMALL (10-15 % HW = 50-75 mm) and asymmetric - one corner higher / off-centre
    if (m === 'line') brush(g, [-0.024, 0.005], [0.004, 0.008], [0.03, -0.005], 0.004, 0.0105, 0.005);
    else if (m === 'smile') brush(g, [-0.03, -0.002], [0.0, 0.024], [0.036, -0.016], 0.004, 0.0115, 0.005);
    else if (m === 'grin') openD(0.058, 0.065);
    else if (m === 'laugh') openD(0.046, 0.058);
    else if (m === 'wail') { g.moveTo(-0.032, 0.03); g.quadraticCurveTo(-0.03, -0.012, 0.002, -0.012); g.quadraticCurveTo(0.034, -0.012, 0.034, 0.03); g.quadraticCurveTo(0, 0.012, -0.032, 0.03); g.closePath(); g.fillStyle = '#6a1e2a'; g.fill(); inkS(g, L); }
    else if (m === 'snore') { ell(g, 0.004, 0.01, 0.012, 0.014); g.fillStyle = '#6a1e2a'; g.fill(); inkS(g, L); }
    else if (m === 'frown') brush(g, [-0.03, 0.01], [-0.004, -0.012], [0.028, 0.018], 0.005, 0.011, 0.004);
    else if (m === 'smirk') { brush(g, [-0.026, 0.008], [0.008, 0.014], [0.036, -0.012], 0.004, 0.0105, 0.006); g.beginPath(); g.moveTo(0.032, -0.02); g.quadraticCurveTo(0.043, -0.011, 0.038, -0.003); g.lineWidth = 0.0055; g.stroke(); }
    else if (m === 'o') { ell(g, 0.004, 0.008, 0.016, 0.021); g.fillStyle = '#6a1e2a'; g.fill(); inkS(g, L); }
    else if (m === 'wavy') { g.moveTo(-0.03, 0.006); for (let i = 1; i <= 5; i++) g.lineTo(-0.03 + i * 0.0125, (i % 2 ? -0.005 : 0.005) - i * 0.0015); g.lineWidth = 0.0075; g.stroke(); }
    else if (m === 'pant') { ell(g, 0, 0.012, 0.03, 0.026); g.fillStyle = '#6a1e2a'; g.fill(); g.save(); g.clip(); g.beginPath(); ell(g, 0, 0.034, 0.02, 0.014); g.fillStyle = '#e8737a'; g.fill(); g.restore(); g.beginPath(); ell(g, 0, 0.012, 0.03, 0.026); inkS(g, L); }
  });
}
/** 13: glowing eyes (and mouth bars) of a masked character, used in place of eyes, brows and mouth */
export function maskEyesTex(who: Who, k: 'thin' | 'mid' | 'wide', q: number, mouth: boolean): PartTex { const K = LOOKS[who].headK ?? 1; q = Math.max(-2, Math.min(2, Math.round(q))); return mk(`eyes:mask:${who}:${k}:${q}:${mouth ? 1 : 0}`, 0.44, 0.42, 0.22, 0.16, 1200, (g) => (LOOKS[who].rc!.mask === 'horn' ? rcHornEyes : rcMaskEyes)(g, k, q, mouth, SK.RX * K, SK.RY * K)); }
export function capeTex(who: Who): PartTex { const L = LOOKS[who], hw = 0.165 * (L.wide ?? 1); return mk(`cape:${who}`, hw * 4.4, 1.05, hw * 2.2, 0.55, 700, (g) => rcCape(g, L.rc!.cape!, -SK.TOP + 0.05, 0.42, hw, INK, OUT, !!L.rc!.mask)); }
/** per-character face accessories that move with the face: glasses, mustache, blush (anchor = head centre) */
export function accTex(who: Who): PartTex {
  const L = LOOKS[who];
  return mk(`acc2:${who}`, L.rc?.beard ? 0.6 : 0.44, L.rc?.beard ? 0.52 : 0.42, L.rc?.beard ? 0.3 : 0.22, 0.16, 1200, (g) => {
    if (L.rc) { rcAcc(g, L.rc, L, INK, EX); return; }
    if (L.goatee) { // thin court beard: a pointed goatee under the mouth + long drooping moustache whiskers
      const bc = L.hair, P = () => { g.moveTo(-0.05, 0.1); g.quadraticCurveTo(-0.045, 0.2, 0, 0.29); g.quadraticCurveTo(0.045, 0.2, 0.05, 0.1); g.quadraticCurveTo(0, 0.13, -0.05, 0.1); g.closePath(); };
      g.beginPath(); P(); fillInk(g, bc, 0.006);
      for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(sg * 0.008, 0.05); g.bezierCurveTo(sg * 0.05, 0.035, sg * 0.1, 0.06, sg * 0.11, 0.17); g.bezierCurveTo(sg * 0.085, 0.09, sg * 0.04, 0.075, sg * 0.008, 0.07); g.closePath(); fillInk(g, bc, 0.005); } }
    else if (L.beard) { const P = () => { g.moveTo(-0.16, 0.02); g.quadraticCurveTo(-0.15, 0.2, 0, 0.215); g.quadraticCurveTo(0.15, 0.2, 0.16, 0.02); g.quadraticCurveTo(0.13, 0.13, 0.07, 0.15); g.quadraticCurveTo(0, 0.17, -0.07, 0.15); g.quadraticCurveTo(-0.13, 0.13, -0.16, 0.02); g.closePath(); };
      const bc = L.hair === '#e4e0e6' ? '#e4e0e6' : '#6a4630';   // 05 v3: a brown chin band below the open mouth (a near-black beard merged with the mouth into one black crescent)
      g.beginPath(); P(); fillInk(g, bc, 0.007);
      g.beginPath(); g.moveTo(0, 0.045); g.bezierCurveTo(-0.02, 0.03, -0.065, 0.03, -0.07, 0.065); g.quadraticCurveTo(-0.035, 0.062, 0, 0.07); g.quadraticCurveTo(0.035, 0.062, 0.07, 0.065); g.bezierCurveTo(0.065, 0.03, 0.02, 0.03, 0, 0.045); g.closePath(); fillInk(g, bc, 0.007); }
    g.fillStyle = 'rgba(232,110,100,.14)'; for (const s of [-1, 1]) { g.beginPath(); ell(g, s * 0.128, 0.058, 0.03, 0.018); g.fill(); }
    if (L.mustache) { const P = () => { g.moveTo(0, 0.045); g.bezierCurveTo(-0.02, 0.03, -0.065, 0.03, -0.07, 0.065); g.quadraticCurveTo(-0.035, 0.062, 0, 0.07); g.quadraticCurveTo(0.035, 0.062, 0.07, 0.065); g.bezierCurveTo(0.065, 0.03, 0.02, 0.03, 0, 0.045); g.closePath(); };
      g.beginPath(); P(); fillInk(g, L.hair === '#dedbe4' ? '#bfbac6' : L.hair, 0.007); }
    if (L.nose) { g.beginPath(); const nc = L.nose === 'button' ? '#f0a898' : L.skin;
      if (L.nose === 'round') ell(g, 0, 0.05, 0.034, 0.03); else if (L.nose === 'long') ell(g, 0.004, 0.058, 0.02, 0.05); else if (L.nose === 'button') ell(g, 0, 0.05, 0.018, 0.016);
      else { g.moveTo(-0.004, 0.0); g.quadraticCurveTo(0.042, 0.05, 0.016, 0.085); g.quadraticCurveTo(0, 0.07, -0.016, 0.082); g.quadraticCurveTo(-0.01, 0.04, -0.004, 0.0); g.closePath(); }
      fillInk(g, nc, 0.007); }
    if (L.freckles) { g.fillStyle = 'rgba(150,80,40,.75)'; for (const s of [-1, 1]) for (const [dx, dy] of [[0.1, 0.045], [0.135, 0.06], [0.115, 0.075], [0.09, 0.07]]) { g.beginPath(); g.arc(s * dx, dy, 0.0065, 0, 7); g.fill(); } }
    if (L.bags) { g.strokeStyle = 'rgba(36,23,38,.6)'; g.lineWidth = 0.005; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * EX, 0.03, 0.03, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); } }
    if (L.bucks) { g.beginPath(); g.rect(-0.026, 0.1, 0.052, 0.04); fillInk(g, '#fff', 0.006); g.beginPath(); g.moveTo(0, 0.1); g.lineTo(0, 0.14); g.lineWidth = 0.004; g.strokeStyle = INK; g.stroke(); }
    if (L.glasses) { for (const s of [-1, 1]) { g.beginPath(); g.arc(s * EX, 0.006, 0.043, 0, 7); g.lineWidth = 0.0075; g.strokeStyle = INK; g.stroke(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill(); }
      g.beginPath(); g.moveTo(-EX + 0.043, 0.001); g.quadraticCurveTo(0, -0.011, EX - 0.043, 0.001); g.lineWidth = 0.0065; g.stroke(); }
    if (L.bigGlasses) { for (const s of [-1, 1]) { g.beginPath(); g.arc(s * EX, 0.004, 0.062, 0, 7); g.lineWidth = 0.012; g.strokeStyle = INK; g.stroke(); g.fillStyle = 'rgba(255,255,255,.18)'; g.fill(); } g.beginPath(); g.moveTo(-EX + 0.062, 0); g.lineTo(EX - 0.062, 0); g.lineWidth = 0.011; g.stroke(); }
    if (L.shades) { for (const s of [-1, 1]) { g.beginPath(); g.roundRect(s * EX - 0.052, -0.04, 0.104, 0.075, 0.02); g.fillStyle = INK; g.fill(); g.beginPath(); g.moveTo(s * EX - 0.03, -0.028); g.lineTo(s * EX - 0.006, -0.028); g.lineWidth = 0.006; g.strokeStyle = 'rgba(255,255,255,.55)'; g.stroke(); } g.beginPath(); g.moveTo(-EX + 0.052, -0.02); g.lineTo(EX - 0.052, -0.02); g.lineWidth = 0.011; g.strokeStyle = INK; g.stroke(); }
  });
}
// ---------- props ----------
/** wicker basket hanging from the hand (anchor = top of the handle) */
export function basketTex(): PartTex {
  return mk('basket', 0.4, 0.36, 0.2, 0.03, 900, (g) => {
    g.beginPath(); g.arc(0, 0.13, 0.12, Math.PI * 1.05, Math.PI * 1.95); g.lineWidth = 0.026; g.strokeStyle = INK; g.stroke(); g.lineWidth = 0.012; g.strokeStyle = '#a8703a'; g.stroke();
    for (const [x, y, r, c] of [[-0.07, 0.115, 0.045, '#e8483a'], [0.05, 0.1, 0.05, '#f2b234'], [-0.01, 0.1, 0.04, '#7aa04a'], [0.1, 0.12, 0.035, '#d0532f']] as [number, number, number, string][]) { g.beginPath(); g.arc(x, y, r, 0, 7); fillInk(g, c, 0.008); }
    g.beginPath(); g.moveTo(-0.07, 0.07); g.lineTo(-0.06, 0.045); g.lineWidth = 0.008; g.strokeStyle = INK; g.stroke();
    const P = () => { g.moveTo(-0.16, 0.13); g.lineTo(0.16, 0.13); g.lineTo(0.13, 0.3); g.quadraticCurveTo(0, 0.315, -0.13, 0.3); g.closePath(); };
    g.beginPath(); P(); g.fillStyle = '#c8914a'; g.fill();
    g.save(); g.beginPath(); P(); g.clip(); g.lineWidth = 0.006; g.strokeStyle = 'rgba(36,23,38,.45)';
    for (let y = 0.15; y < 0.31; y += 0.03) { g.beginPath(); for (let x = -0.16; x <= 0.16; x += 0.02) g.lineTo(x, y + Math.sin(x * 160) * 0.006); g.stroke(); }
    for (let x = -0.15; x < 0.16; x += 0.04) { g.beginPath(); g.moveTo(x, 0.13); g.lineTo(x * 0.85, 0.31); g.stroke(); } g.restore();
    celBand(g, P, 0.03, -0.01);
    g.beginPath(); P(); inkS(g, 0.01);
    g.beginPath(); g.rect(-0.17, 0.12, 0.34, 0.03); fillInk(g, '#a8703a', 0.008);
  });
}
/** small signs of a feeling, drawn around the head: tear, stream, steam puff, Z, burst line, vein */
export function markTex(k: 'tear' | 'stream' | 'puff' | 'zed' | 'line' | 'gold' | 'vein' | 'mobile'): PartTex {
  return mk('mark:' + k, 0.2, 0.24, 0.1, 0.1, 900, (g) => {
    if (k === 'tear') { g.beginPath(); g.moveTo(0, -0.034); g.bezierCurveTo(0.034, 0.004, 0.026, 0.034, 0, 0.034); g.bezierCurveTo(-0.026, 0.034, -0.034, 0.004, 0, -0.034); g.closePath(); fillInk(g, '#8fd2f4', 0.006); g.beginPath(); ell(g, -0.008, 0.012, 0.005, 0.009); g.fillStyle = '#fff'; g.fill(); }
    if (k === 'stream') { g.beginPath(); g.moveTo(-0.017, -0.06); g.quadraticCurveTo(-0.03, 0.03, -0.024, 0.1); g.quadraticCurveTo(0, 0.128, 0.024, 0.1); g.quadraticCurveTo(0.03, 0.03, 0.017, -0.06); g.closePath(); fillInk(g, '#8fd2f4', 0.006); g.beginPath(); g.moveTo(-0.006, -0.04); g.quadraticCurveTo(-0.014, 0.03, -0.01, 0.09); g.lineWidth = 0.007; g.strokeStyle = '#e8f8ff'; g.stroke(); }
    if (k === 'puff') { const B: [number, number, number][] = [[-0.036, 0.012, 0.03], [0.034, 0.01, 0.032], [0, -0.022, 0.038], [0.004, 0.026, 0.03]]; g.fillStyle = INK; for (const [x, y, r] of B) { g.beginPath(); g.arc(x, y, r + 0.007, 0, 7); g.fill(); } g.fillStyle = '#fbf7f2'; for (const [x, y, r] of B) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.beginPath(); g.arc(0.01, -0.014, 0.018, 2.6, 5.4); g.lineWidth = 0.006; g.strokeStyle = '#c9bccc'; g.stroke(); }
    if (k === 'zed') { for (const [w, c] of [[0.036, INK], [0.02, '#ffffff']] as [number, string][]) { g.beginPath(); g.moveTo(-0.04, -0.044); g.lineTo(0.04, -0.044); g.lineTo(-0.04, 0.044); g.lineTo(0.04, 0.044); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } }
    if (k === 'line' || k === 'gold') for (const [w, c] of [[0.024, INK], [0.012, k === 'gold' ? '#ffd23a' : '#ffffff']] as [number, string][]) { g.beginPath(); g.moveTo(0, -0.034); g.lineTo(0, 0.034); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
    if (k === 'mobile') { g.beginPath(); g.roundRect(-0.034, -0.082, 0.068, 0.164, 0.014); fillInk(g, '#2b3350', 0.009); g.beginPath(); g.roundRect(-0.023, -0.066, 0.046, 0.12, 0.006); g.fillStyle = '#8fe0ff'; g.fill(); g.beginPath(); g.arc(0, 0.067, 0.006, 0, 7); g.fillStyle = '#dfe6f4'; g.fill(); }
    if (k === 'vein') for (const [w, c] of [[0.02, INK], [0.011, '#e2382e']] as [number, string][]) for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); g.beginPath(); g.moveTo(0.012, 0.042); g.quadraticCurveTo(0.012, 0.012, 0.042, 0.012); g.lineWidth = w; g.strokeStyle = c; g.stroke(); g.restore(); }
  });
}
/** a thing in the hand; the grip is at the origin, y points down */
export type Tool = 'hammer' | 'spade' | 'saw' | 'broom' | 'pencil' | 'notebook' | 'box' | 'cup';
export function toolTex(k: Tool): PartTex {
  return mk('tool:' + k, 0.8, 1.0, 0.4, 0.4, 700, (g) => { const W = '#b07a44', M = '#a9b0bd', box = (x: number, y: number, w: number, h: number, c: string, r = 0.008) => { g.beginPath(); g.roundRect(x, y, w, h, r); fillInk(g, c, 0.009); }, shade = (x: number, y: number, w: number, h: number) => { g.fillStyle = 'rgba(40,20,40,.22)'; g.fillRect(x, y, w, h); };
    if (k === 'hammer') { box(-0.015, -0.22, 0.03, 0.27, W); box(-0.075, -0.28, 0.13, 0.075, M, 0.014); shade(-0.07, -0.23, 0.12, 0.02); g.beginPath(); g.moveTo(0.055, -0.275); g.lineTo(0.1, -0.25); g.lineTo(0.055, -0.215); g.closePath(); fillInk(g, M, 0.008); }
    if (k === 'spade') { box(-0.014, -0.2, 0.028, 0.56, W); box(-0.05, -0.225, 0.1, 0.028, '#8a5a30'); g.beginPath(); g.moveTo(-0.075, 0.33); g.lineTo(0.075, 0.33); g.lineTo(0.07, 0.46); g.quadraticCurveTo(0, 0.56, -0.07, 0.46); g.closePath(); fillInk(g, M, 0.01); shade(-0.004, 0.34, 0.008, 0.16); }
    if (k === 'broom') { box(-0.013, -0.24, 0.026, 0.6, W); g.beginPath(); g.moveTo(-0.045, 0.34); g.lineTo(0.045, 0.34); g.lineTo(0.12, 0.54); g.lineTo(-0.12, 0.54); g.closePath(); fillInk(g, '#dcb45c', 0.01); g.lineWidth = 0.005; g.strokeStyle = 'rgba(70,40,20,.6)'; for (let i = -3; i < 4; i++) { g.beginPath(); g.moveTo(i * 0.011, 0.37); g.lineTo(i * 0.031, 0.53); g.stroke(); } box(-0.05, 0.345, 0.1, 0.022, '#a8402e'); }
    if (k === 'saw') { g.beginPath(); g.moveTo(0.04, -0.045); g.lineTo(0.37, -0.02); g.lineTo(0.37, 0.02); for (let i = 0; i < 11; i++) { g.lineTo(0.355 - i * 0.03, 0.055); g.lineTo(0.34 - i * 0.03, 0.03); } g.closePath(); fillInk(g, '#c3cad6', 0.008); g.beginPath(); g.roundRect(-0.05, -0.06, 0.1, 0.12, 0.03); g.roundRect(-0.02, -0.03, 0.04, 0.06, 0.015); g.fillStyle = W; g.fill('evenodd'); inkS(g, 0.009); }
    if (k === 'pencil') { g.save(); g.rotate(0.5); box(-0.009, -0.11, 0.018, 0.13, '#f0b63a', 0.004); g.restore(); }
    if (k === 'notebook') { box(-0.115, -0.08, 0.23, 0.15, '#7a3a30'); box(-0.103, -0.072, 0.1, 0.13, '#f6efdc', 0.004); box(0.003, -0.072, 0.1, 0.13, '#f6efdc', 0.004); g.fillStyle = '#8a8090'; for (let i = 0; i < 5; i++) { g.fillRect(-0.09, -0.05 + i * 0.022, 0.07, 0.005); if (i < 3) g.fillRect(0.016, -0.05 + i * 0.022, 0.07, 0.005); } }
    if (k === 'box') { box(-0.18, -0.13, 0.36, 0.25, '#b9834c'); for (const y of [-0.045, 0.04]) shade(-0.175, y, 0.35, 0.007); box(-0.18, -0.13, 0.045, 0.25, '#9a6838'); box(0.135, -0.13, 0.045, 0.25, '#9a6838'); }
    if (k === 'cup') { g.beginPath(); g.arc(0.05, -0.01, 0.024, 0, 7); inkS(g, 0.012); box(-0.04, -0.05, 0.085, 0.085, '#f4efe4', 0.016); shade(-0.036, 0.012, 0.077, 0.012); }
  });
}
export function sweatTex(): PartTex {
  return mk('sweat', 0.07, 0.1, 0.035, 0.02, 900, (g) => {
    g.beginPath(); g.moveTo(0, -0.008); g.quadraticCurveTo(0.03, 0.035, 0.018, 0.055); g.quadraticCurveTo(0, 0.07, -0.018, 0.055); g.quadraticCurveTo(-0.03, 0.035, 0, -0.008); g.closePath(); fillInk(g, '#9fd8f0', 0.007);
    g.beginPath(); ell(g, -0.007, 0.042, 0.005, 0.009); g.fillStyle = '#fff'; g.fill();
  });
}
