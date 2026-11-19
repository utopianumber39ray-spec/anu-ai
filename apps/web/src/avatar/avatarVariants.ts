import type { ShapeDef } from './geometricShapes';
import {
  FROSTLING_AVATARS,
  FROSTLING_EXPRESSIONS,
  FROSTLING_SHAPES,
  FROSTLING_VIEWBOX,
  type FrostlingFace,
} from './frostlings.gen';

// The active character set is the Frostlings pack traced from the user-supplied
// reference sheet. The 90 faces live in frostlings.gen.ts, generated from the
// vendored SVG files under public/assets/avatars/frostlings.

export type AvatarCharacter = (typeof FROSTLING_SHAPES)[number];
export type AvatarExpression = (typeof FROSTLING_EXPRESSIONS)[number];
export type AvatarFace = FrostlingFace;

export const AVATAR_EXPRESSION_NAMES = FROSTLING_EXPRESSIONS;

/** The expression each character wears in the reference lineup. */
export const DEFAULT_AVATAR_EXPRESSIONS: Record<AvatarCharacter, AvatarExpression> = {
  hexa: 'deadpan',
  flurry: 'fierce',
  sprig: 'starry',
  stella: 'curious',
  wisp: 'curious',
  rime: 'fierce',
  cairn: 'gentle',
  bloom: 'gentle',
  gem: 'curious',
  lynx: 'deadpan',
};

export const AVATAR_EXPRESSIONS = FROSTLING_AVATARS;

export function getAvatarFace(character: string, expression?: AvatarExpression): AvatarFace {
  const name = (FROSTLING_SHAPES as readonly string[]).includes(character) ? character as AvatarCharacter : 'hexa';
  const selected = expression && (FROSTLING_EXPRESSIONS as readonly string[]).includes(expression)
    ? expression
    : DEFAULT_AVATAR_EXPRESSIONS[name];
  return FROSTLING_AVATARS[name][selected];
}

/** Shape descriptors derived from each character's lineup expression. */
export const REFERENCE_AVATARS = Object.fromEntries(
  FROSTLING_SHAPES.map(name => {
    const face = FROSTLING_AVATARS[name][DEFAULT_AVATAR_EXPRESSIONS[name]];
    const def: ShapeDef = {
      viewBox: FROSTLING_VIEWBOX,
      outline: face.body,
      d: `${face.body}${face.eyes}`,
      eyes: face.eyes,
      ...(face.pupils ? { pupils: face.pupils } : {}),
    };
    return [name, def];
  }),
) as Record<AvatarCharacter, ShapeDef>;

/** Kept as an inactive alternative; it uses the same traced Frostlings bodies. */
export const GROK_EYES_AVATARS = REFERENCE_AVATARS;
