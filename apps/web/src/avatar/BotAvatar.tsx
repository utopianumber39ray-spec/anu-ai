import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { AvatarColor, AvatarShape, Bot, Row } from '@shared/types';
import { palette } from '../lib/colors';
import { useStore } from '../store';
import { Icon } from '../components/Icon';
import {
  DEFAULT_AVATAR_EXPRESSIONS,
  getAvatarFace,
  type AvatarCharacter,
  type AvatarExpression,
} from './avatarVariants';
import { detectStage, expressionForStage, type AgentStage } from './agentExpression';
import { cueEyePaths } from './cueEyes';
import { FROSTLING_SHAPES, FROSTLING_VIEWBOX, type FrostlingFace } from './frostlings.gen';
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
  /** Real agent state; takes precedence over the legacy boolean props. */
  stage?: AgentStage;
}

const OVERDRAW = 55.2 / 36;

/** Slot size of the SVG crossfade, kept short so expression changes read as a morph. */
const FADE_MS = 220;

function useFaceCrossfade(target: AvatarExpression) {
  const [layers, setLayers] = useState<{ front: 'a' | 'b'; a: AvatarExpression; b: AvatarExpression }>(
    () => ({ front: 'a', a: target, b: target }),
  );
  const shown = useRef(target);
  const frontRef = useRef<'a' | 'b'>('a');
  useEffect(() => {
    if (shown.current === target) return;
    shown.current = target;
    const slot = frontRef.current === 'a' ? 'b' : 'a';
    // Mount the incoming face behind the visible one, then flip opacity on the
    // next frame so CSS can transition both layers instead of popping.
    setLayers((prev) => ({ ...prev, [slot]: target }));
    const raf = requestAnimationFrame(() => {
      frontRef.current = slot;
      setLayers((prev) => ({ ...prev, front: slot }));
    });
    // Collapse to one face once the fade is over; no duplicate paths at rest.
    const timer = window.setTimeout(() => {
      if (shown.current === target) setLayers({ front: slot, a: target, b: target });
    }, FADE_MS + 40);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(timer); };
  }, [target]);
  return layers;
}

/** One fully traced face; two of these are stacked and crossfaded in the parent SVG. */
function FaceArt({ face, clipId, fill, px, ring }: { face: FrostlingFace; clipId: string; fill: string; px: number; ring?: boolean }) {
  // Unified Cue eyes: a dark oval inside a white ring, fitted to the traced sockets.
  const cue = cueEyePaths(face.eyes, face.pupils, face.body);
  return <>
    <defs><clipPath id={clipId}><path d={face.silhouette} /></clipPath></defs>
    {ring && <path d={face.body} fill="#1C1C1C3D" stroke="#1C1C1C3D" strokeWidth={px * 2 * 3.4} strokeLinejoin="round" />}
    {ring && <path d={face.body} fill="#FFFFFF" stroke="#FFFFFF" strokeWidth={px * 2 * 2.4} strokeLinejoin="round" />}
    {/* The traced white underlay is painted first, then completely covered by
        the solid body below — it exists for the source-fidelity gate only. The
        eyes are drawn explicitly as Cue geometry, never as background holes. */}
    <path d={face.underlay} fill="#FFFFFF" clipPath={`url(#${clipId})`} />
    <path d={face.silhouette} fill={fill} fillRule="evenodd" data-avatar-part="body-with-eyes" data-avatar-eyes={face.eyes} />
    <g className="bot-avatar__talk">
      <g className="bot-avatar__eyes">
        <path d={cue.rings} fill="#FFFFFF" data-avatar-part="eyes" />
        <path d={cue.ovals} fill="#11162D" stroke="#11162D" strokeWidth={cue.open ? 0 : px * 1.6} strokeLinecap="round" data-avatar-part="pupils" />
      </g>
    </g>
  </>;
}

export function BotAvatar({ shape, color, size, star, ring, className, title, speaking, reacting, working, expression, stage }: Props) {
  const avatarName = resolveCharacter(shape);
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `avatar-clip-${baseId}`;
  const fadeClass = `av-fade-${baseId}`;
  // Explicit expression wins, then real agent state, then the legacy boolean props.
  const selectedExpression = expression
    ?? (stage ? expressionForStage(stage, avatarName)
      : (reacting ? 'starry' : speaking ? 'wide-eyed' : working ? 'curious' : DEFAULT_AVATAR_EXPRESSIONS[avatarName]));
  const layers = useFaceCrossfade(selectedExpression);
  // Every face is traced directly from the reference sheet, so eyes already sit
  // in the character's native coordinates and need no placement transform.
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
          <style>{`.${fadeClass}{transition:opacity ${FADE_MS}ms ease}@media (prefers-reduced-motion: reduce){.${fadeClass}{transition:none}}`}</style>
          {(layers.a === layers.b ? [layers.front] : (['a', 'b'] as const)).map((slot) => (
            <g key={slot} className={fadeClass} style={{ opacity: layers.front === slot ? 1 : 0 }}>
              <FaceArt face={getAvatarFace(avatarName, layers[slot])} clipId={`${clipId}-${slot}`} fill={fill} px={px} ring={ring} />
            </g>
          ))}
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

/** Pull the live state + transcript the UI already holds, so every avatar of a bot follows its real activity. */
function useAutoStage(botId?: string): AgentStage {
  const live = useStore((s) => (botId ? s.live[botId] : undefined));
  const bySeq = useStore((s) => (botId ? s.transcripts[botId]?.bySeq : undefined));
  // Only the newest row can carry an ephemeral signal; no need to sort the transcript.
  const latest = useMemo(() => {
    if (!bySeq) return undefined;
    let newest: Row | undefined;
    for (const row of Object.values(bySeq)) if (!newest || row.seq > newest.seq) newest = row;
    return newest;
  }, [bySeq]);
  return useMemo(() => detectStage(live, latest ? [latest] : undefined), [live, latest]);
}

interface ForProps {
  bot: Pick<Bot, 'avatarShape' | 'avatarColor' | 'name'> & { isPrimary?: boolean; id?: string };
  size: number;
  star?: boolean;
  className?: string;
  speaking?: boolean;
  reacting?: boolean;
  working?: boolean;
  expression?: AvatarExpression;
  stage?: AgentStage;
}

export function BotAvatarFor({ bot, size, star, className, speaking, reacting, working, expression, stage }: ForProps) {
  const autoStage = useAutoStage(bot.id);
  // A caller-supplied expression or the older speaking/reacting/working flags
  // still win; otherwise follow the agent's actual state from the store.
  const resolvedStage = expression !== undefined ? undefined
    : stage !== undefined ? stage
      : (speaking || reacting || working) ? undefined
        : autoStage;
  return <BotAvatar shape={bot.avatarShape} color={bot.avatarColor} size={size} star={star} className={className} title={bot.name} speaking={speaking} reacting={reacting} working={working} expression={expression} stage={resolvedStage} />;
}
