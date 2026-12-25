import type { ReactElement } from 'react';
import { TOOLS_BG } from './Bg';
import { TOOLS_IMM } from './Imm';
import { TOOLS_TYP } from './Typ';
import { TOOLS_ABID } from './Abid';
import { TOOLS_COMP } from './Comp';
import { TOOLS_USE } from './Use';
import { TOOLS_BLEED } from './Bleed';
import { TOOLS_RXA } from './Rxa';
import { TOOLS_RXD } from './Rxd';
import { TOOLS_NEO } from './Neo';
import { TOOLS_HDFN } from './Hdfn';
import { TOOLS_SPEC } from './Spec';
import { TOOLS_APH } from './Aph';
import { TOOLS_DON } from './Don';

/** Every interactive tool, by the key topics use. */
export const TOOLS: Record<string, () => ReactElement> = {
  ...TOOLS_BG, ...TOOLS_IMM, ...TOOLS_TYP, ...TOOLS_ABID, ...TOOLS_COMP, ...TOOLS_USE, ...TOOLS_BLEED, ...TOOLS_RXA, ...TOOLS_RXD, ...TOOLS_NEO, ...TOOLS_HDFN, ...TOOLS_SPEC, ...TOOLS_APH, ...TOOLS_DON,
};
