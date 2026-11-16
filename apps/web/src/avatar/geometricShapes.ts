import { REFERENCE_AVATARS } from './avatarVariants';

export interface ShapeDef {
  viewBox: string;
  d: string;
  outline: string;
  eyes: string;
  pupils?: string;
  pupilColor?: 'body';
}

export const GEOMETRIC_SHAPES: Record<string, ShapeDef> = REFERENCE_AVATARS;

export const LEGACY_SHAPE_MAP: Record<string, string> = {
  orb: 'hexa', blob: 'flurry', egg: 'wisp', cloud: 'flurry', circle: 'hexa',
  pebble: 'cairn', bean: 'hexa', squircle: 'hexa', square: 'hexa', pentagon: 'stella',
  rounded: 'hexa', oval: 'hexa', hex: 'hexa', arch: 'wisp', dome: 'wisp', house: 'gem',
  shield: 'gem', semicircle: 'wisp', flower: 'bloom', clover: 'bloom', cube: 'hexa',
  prism: 'gem', gem: 'gem', crystal: 'gem', spark: 'rime', sparkle: 'rime', star: 'stella',
  cross: 'rime', tablet: 'hexa', capsule: 'hexa', cylinder: 'cairn', teardrop: 'sprig',
  leaf: 'sprig', wedge: 'gem', heart: 'bloom', triangle: 'gem', trapezoid: 'gem',
  parallelogram: 'gem', ring: 'bloom', hourglass: 'gem', diamond: 'gem', octagon: 'rime',
  kite: 'gem',
};
