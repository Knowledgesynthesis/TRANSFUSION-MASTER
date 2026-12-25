import type { Domain } from './types';
import { DOMAIN as bg } from './domains/bg';
import { DOMAIN as imm } from './domains/imm';
import { DOMAIN as typ } from './domains/typ';
import { DOMAIN as abid } from './domains/abid';
import { DOMAIN as comp } from './domains/comp';
import { DOMAIN as use } from './domains/use';
import { DOMAIN as bleed } from './domains/bleed';
import { DOMAIN as rxa } from './domains/rxa';
import { DOMAIN as rxd } from './domains/rxd';
import { DOMAIN as neo } from './domains/neo';
import { DOMAIN as hdfn } from './domains/hdfn';
import { DOMAIN as spec } from './domains/spec';
import { DOMAIN as aph } from './domains/aph';
import { DOMAIN as don } from './domains/don';

export const DOMAINS: Domain[] = [bg, imm, typ, abid, comp, use, bleed, rxa, rxd, neo, hdfn, spec, aph, don];
export const ALL_SOURCES = DOMAINS.flatMap((d) => d.sources);
export const ALL_NOT_CONFIRMED = DOMAINS.flatMap((d) => d.notConfirmed);
