import { REFERENCE_AVATARS } from './avatarVariants';

/** A traced Frostlings silhouette. Coordinates are in the 144x144 source space. */
export interface ShapeDef {
  viewBox: string;
  /** Body silhouette (evenodd), painted with the bot palette colour. */
  outline: string;
  /** Body followed by eyes, kept for compatibility with shape consumers. */
  d: string;
  /** White eye path (evenodd). */
  eyes: string;
  /** Dark pupil path when present. */
  pupils?: string;
}

export const GEOMETRIC_SHAPES: Record<string, ShapeDef> = REFERENCE_AVATARS;

/** Maps legacy shape ids onto the ten Frostlings so saved bots keep a face. */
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
