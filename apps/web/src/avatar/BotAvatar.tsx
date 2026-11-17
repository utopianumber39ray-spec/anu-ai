import { useId } from 'react';
import type { CSSProperties } from 'react';
import type { AvatarColor, AvatarShape, Bot } from '@shared/types';
import { palette } from '../lib/colors';
import { Icon } from '../components/Icon';
import {
  DEFAULT_AVATAR_EXPRESSIONS,
  getAvatarFace,
  type AvatarCharacter,
  type AvatarExpression,
} from './avatarVariants';
import { FROSTLING_SHAPES, FROSTLING_VIEWBOX } from './frostlings.gen';
import { LEGACY_SHAPE_MAP, type ShapeDef } from './geometricShapes';
import '../styles/avatar.css';

export function shapeDef(shape: AvatarShape | string): ShapeDef {
  const name = resolveCharacter(shape);
  const face = getAvatarFace(name);
  return {
    viewBox: FROSTLING_VIEWBOX,
    outline: face.body,
    d: `${face.body}${face.eyes}`,
    eyes: face.eyes,
    ...(face.pupils ? { pupils: face.pupils } : {}),
  };
}

function resolveCharacter(shape: AvatarShape | string): AvatarCharacter {
  const direct = (FROSTLING_SHAPES as readonly string[]).includes(shape) ? shape as AvatarCharacter : undefined;
  return direct ?? (LEGACY_SHAPE_MAP[shape] as AvatarCharacter | undefined) ?? 'hexa';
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
  /** True while the bot is executing a task; drives the thinking face and pulse. */
  working?: boolean;
  expression?: AvatarExpression;
}

const OVERDRAW = 55.2 / 36;

export function BotAvatar({ shape, color, size, star, ring, className, title, speaking, reacting, working, expression }: Props) {
  const avatarName = resolveCharacter(shape);
  // The traced white underlay is clipped to the outer contour: it fills the eye
  // sockets but can never show past the coloured body as a white fringe.
  const clipId = `avatar-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  // Expressions follow what the bot is actually doing; an explicit expression still wins.
  const selectedExpression = expression
    ?? (reacting ? 'starry' : speaking ? 'wide-eyed' : working ? 'curious' : DEFAULT_AVATAR_EXPRESSIONS[avatarName]);
  // Every face is traced directly from the reference sheet, so eyes already sit
  // in the character's native coordinates and need no placement transform.
  const face = getAvatarFace(avatarName, selectedExpression);
  const draw = size * OVERDRAW;
  const off = (draw - size) / 2;
  const fill = palette(color).fill;
  const vbw = Number(FROSTLING_VIEWBOX.split(/\s+/)[2]);
  const px = vbw / draw;
  const style = {
    width: size,
    height: size,
    '--avatar-delay': `${-PICKER_SHAPES.indexOf(avatarName) * 0.53}s`,
  } as CSSProperties;
  const classes = ['bot-avatar', speaking && 'is-speaking', reacting && 'is-reacting', working && 'is-working', className].filter(Boolean).join(' ');
  return (
    <span className={classes} style={style} title={title} role="img" aria-label={title} data-avatar-expression={selectedExpression}>
      <span className="bot-avatar__motion" style={{ position: 'absolute', left: -off, top: -off, width: draw, height: draw }}>
        <svg width={draw} height={draw} viewBox={FROSTLING_VIEWBOX} style={{ position: 'absolute', inset: 0, overflow: 'visible' }} aria-hidden>
          <defs><clipPath id={clipId}><path d={face.silhouette} /></clipPath></defs>
          {ring && <path d={face.body} fill="#1C1C1C3D" stroke="#1C1C1C3D" strokeWidth={px * 2 * 3.4} strokeLinejoin="round" />}
          {ring && <path d={face.body} fill="#FFFFFF" stroke="#FFFFFF" strokeWidth={px * 2 * 2.4} strokeLinejoin="round" />}
          <path d={face.underlay} fill="#FFFFFF" clipPath={`url(#${clipId})`} />
          <path d={face.body} fill={fill} fillRule="evenodd" data-avatar-part="body-with-eyes" data-avatar-eyes={face.eyes} />
          <g className="bot-avatar__talk">
            <g className="bot-avatar__eyes">
              <path d={face.eyes} fill="#fff" fillRule="evenodd" data-avatar-part="eyes" />
              {face.pupils && <path d={face.pupils} fill="#11162D" data-avatar-part="pupils" />}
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

export function BotAvatarFor({ bot, size, star, className, speaking, reacting, working, expression }: {
  bot: Pick<Bot, 'avatarShape' | 'avatarColor' | 'name'> & { isPrimary?: boolean };
  size: number;
  star?: boolean;
  className?: string;
  speaking?: boolean;
  reacting?: boolean;
  working?: boolean;
  expression?: AvatarExpression;
}) {
  return <BotAvatar shape={bot.avatarShape} color={bot.avatarColor} size={size} star={star} className={className} title={bot.name} speaking={speaking} reacting={reacting} working={working} expression={expression} />;
}
