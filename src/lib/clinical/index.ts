import type { SelfTest } from './types';
import { TESTS as bg } from './bg';
import { TESTS as imm } from './imm';
import { TESTS as typ } from './typ';
import { TESTS as abid } from './abid';
import { TESTS as comp } from './comp';
import { TESTS as use } from './use';
import { TESTS as bleed } from './bleed';
import { TESTS as rxa } from './rxa';
import { TESTS as rxd } from './rxd';
import { TESTS as neo } from './neo';
import { TESTS as hdfn } from './hdfn';
import { TESTS as spec } from './spec';
import { TESTS as aph } from './aph';
import { TESTS as don } from './don';

export type { SelfTest };
/** Hand-worked numbers every formula must reproduce; run by scripts/check-content.ts before each build. */
export const SELF_TESTS: SelfTest[] = [...bg, ...imm, ...typ, ...abid, ...comp, ...use, ...bleed, ...rxa, ...rxd, ...neo, ...hdfn, ...spec, ...aph, ...don];
