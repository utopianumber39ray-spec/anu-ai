import type { CSSProperties } from 'react';
import type { AvatarColor, AvatarShape, Bot } from '@shared/types';
import { palette } from '../lib/colors';
import { Icon } from '../components/Icon';
import { GEOMETRIC_SHAPES, LEGACY_SHAPE_MAP, type ShapeDef } from './geometricShapes';
import {
  DEFAULT_AVATAR_EXPRESSIONS,
  getAvatarFace,
  type AvatarCharacter,
  type AvatarExpression,
} from './avatarVariants';
import '../styles/avatar.css';

export function shapeDef(shape: AvatarShape | string): ShapeDef {
  return GEOMETRIC_SHAPES[shape] ?? GEOMETRIC_SHAPES[LEGACY_SHAPE_MAP[shape]] ?? GEOMETRIC_SHAPES.hexa;
}

export const PICKER_SHAPES: AvatarShape[] = ['hexa', 'flurry', 'sprig', 'stella', 'wisp', 'rime', 'cairn', 'bloom', 'gem', 'lynx'];

export const SHAPE_LABELS: Record<string, string> = {
  hexa: 'هيكسا', flurry: 'فلوري', sprig: 'سبريغ', stella: 'ستيلا', wisp: 'ويسب',
  rime: 'رايم', cairn: 'كيرن', bloom: 'بلوم', gem: 'جيم', lynx: 'لينكس',
};

interface Props {
  shape: AvatarShape | string;
  color: AvatarColor | string;
  /** Slot size in px. The drawing overflows the slot by the design's 1.533x ratio. */
  size: number;
  star?: boolean;
  /** Selected-shape ring (white gap + gray outline following the silhouette). */
  ring?: boolean;
  className?: string;
  title?: string;
  speaking?: boolean;
  reacting?: boolean;
  expression?: AvatarExpression;
}

const OVERDRAW = 55.2 / 36;

export function BotAvatar({ shape, color, size, star, ring, className, title, speaking, reacting, expression }: Props) {
  const def = shapeDef(shape);
  const avatarName = (GEOMETRIC_SHAPES[shape] ? shape : LEGACY_SHAPE_MAP[shape] ?? 'hexa') as AvatarCharacter;
  const selectedExpression = expression ?? DEFAULT_AVATAR_EXPRESSIONS[avatarName];
  const face = getAvatarFace(avatarName, selectedExpression);
  const draw = size * OVERDRAW;
  const off = (draw - size) / 2;
  const fill = palette(color).fill;
  const vbw = Number(def.viewBox.split(/\s+/)[2]);
  const px = vbw / draw;
  const style = {
    width: size,
    height: size,
    '--avatar-delay': `${-PICKER_SHAPES.indexOf(avatarName) * 0.53}s`,
  } as CSSProperties;
  const classes = ['bot-avatar', speaking && 'is-speaking', reacting && 'is-reacting', className].filter(Boolean).join(' ');
  return (
    <span className={classes} style={style} title={title} role="img" aria-label={title} data-avatar-expression={selectedExpression}>
      <span className="bot-avatar__motion" style={{ position: 'absolute', left: -off, top: -off, width: draw, height: draw }}>
        <svg width={draw} height={draw} viewBox={def.viewBox} style={{ position: 'absolute', inset: 0, overflow: 'visible' }} aria-hidden>
          {ring && <path d={def.outline} fill="#1C1C1C3D" stroke="#1C1C1C3D" strokeWidth={px * 2 * 3.4} strokeLinejoin="round" />}
          {ring && <path d={def.outline} fill="#FFFFFF" stroke="#FFFFFF" strokeWidth={px * 2 * 2.4} strokeLinejoin="round" />}
          <path d={def.outline} fill="#FFFFFF" />
          <path d={def.outline} fill={fill} fillRule="evenodd" data-avatar-part="body-with-eyes" data-avatar-eyes={face.eyes} />
          <g transform={face.transform}>
            <g className="bot-avatar__talk">
              <g className="bot-avatar__eyes">
                <path d={face.eyes} fill="#fff" fillRule="evenodd" data-avatar-part="eyes" />
                {face.pupils && <path d={face.pupils} fill={face.pupilColor === 'body' ? fill : '#11162D'} data-avatar-part="pupils" />}
                {face.highlights && <path d={face.highlights} fill="#fff" data-avatar-part="pupil-highlights" />}
              </g>
            </g>
          </g>
        </svg>
      </span>
      {star && (
        <span className="bot-avatar__star" style={{ width: size * 0.2667, height: size * 0.2667 }}>
          <Icon name="star" size={size * 0.1333} color="#FFFFFF" />
        </span>
      )}
    </span>
  );
}

export function BotAvatarFor({ bot, size, star, className, speaking, reacting, expression }: {
  bot: Pick<Bot, 'avatarShape' | 'avatarColor' | 'name'> & { isPrimary?: boolean };
  size: number;
  star?: boolean;
  className?: string;
  speaking?: boolean;
  reacting?: boolean;
  expression?: AvatarExpression;
}) {
  return <BotAvatar shape={bot.avatarShape} color={bot.avatarColor} size={size} star={star} className={className} title={bot.name} speaking={speaking} reacting={reacting} expression={expression} />;
}
