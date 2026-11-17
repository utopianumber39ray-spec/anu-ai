import type { ShapeDef } from './geometricShapes';

const viewBox = '-14.4 -14.4 172.8 172.8';
type Expression = Pick<ShapeDef, 'eyes' | 'pupils' | 'pupilColor'>;
export type AvatarCharacter = keyof typeof bodies;
type CharacterName = AvatarCharacter;

export const AVATAR_EXPRESSION_NAMES = [
  'deadpan', 'fierce', 'curious', 'goofy', 'wide-eyed', 'cozy', 'gentle', 'wink', 'starry',
] as const;
export type AvatarExpression = typeof AVATAR_EXPRESSION_NAMES[number];

export interface AvatarFace extends Expression {
  transform?: string;
  highlights?: string;
}

interface FaceTemplate extends Expression {
  cx: number;
  cy: number;
  span: number;
  highlights?: string;
}

function ovalEye(cx: number, cy: number, rx = 15, ry = 18) {
  return `M${cx-rx} ${cy}C${cx-rx} ${cy-ry*.6} ${cx-rx*.55} ${cy-ry} ${cx} ${cy-ry}C${cx+rx*.55} ${cy-ry} ${cx+rx} ${cy-ry*.6} ${cx+rx} ${cy}C${cx+rx} ${cy+ry*.6} ${cx+rx*.55} ${cy+ry} ${cx} ${cy+ry}C${cx-rx*.55} ${cy+ry} ${cx-rx} ${cy+ry*.6} ${cx-rx} ${cy}Z`;
}
function pupil(cx: number, cy: number, rx = 6, ry = 7.5) { return ovalEye(cx,cy,rx,ry); }
function sleepyPupil(cx: number, cy: number, rx = 8) {
  return `M${cx-rx} ${cy}H${cx+rx}V${cy+2}C${cx+rx} ${cy+7} ${cx+rx*.55} ${cy+10} ${cx} ${cy+10}C${cx-rx*.55} ${cy+10} ${cx-rx} ${cy+7} ${cx-rx} ${cy+2}Z`;
}
function deadpanEyes(left: number, right: number, y: number) {
  const eye = (cx: number) => `M${cx-18} ${y}C${cx-13} ${y-1} ${cx-9} ${y-1} ${cx-7} ${y+3}L${cx-4} ${y+8}C${cx-2} ${y+10} ${cx+1} ${y+11} ${cx+5} ${y+11}H${cx+7}C${cx+12} ${y+10} ${cx+14} ${y+6} ${cx+16} ${y}H${cx+18}C${cx+17} ${y+8} ${cx+15} ${y+13} ${cx+11} ${y+15}C${cx+7} ${y+17} ${cx-9} ${y+17} ${cx-13} ${y+14}C${cx-16} ${y+11} ${cx-18} ${y+5} ${cx-18} ${y}Z`;
  return `${eye(left)}${eye(right)}`;
}
function closedEye(cx: number, cy: number) {
  return `M${cx-17} ${cy+9}C${cx-15} ${cy-1} ${cx-8} ${cy-7} ${cx} ${cy-7}C${cx+8} ${cy-7} ${cx+14} ${cy-1} ${cx+17} ${cy+8}C${cx+18} ${cy+12} ${cx+14} ${cy+15} ${cx+11} ${cy+11}C${cx+8} ${cy+5} ${cx+5} ${cy+2} ${cx} ${cy+2}C${cx-5} ${cy+2} ${cx-9} ${cy+6} ${cx-11} ${cy+12}C${cx-13} ${cy+16} ${cx-18} ${cy+14} ${cx-17} ${cy+9}Z`;
}
function starPupil(cx: number, cy: number) {
  return `M${cx} ${cy-11}C${cx+1} ${cy-4} ${cx+4} ${cy-1} ${cx+11} ${cy}C${cx+4} ${cy+2} ${cx+1} ${cy+5} ${cx} ${cy+12}C${cx-2} ${cy+5} ${cx-5} ${cy+2} ${cx-11} ${cy}C${cx-5} ${cy-1} ${cx-2} ${cy-4} ${cx} ${cy-11}Z`;
}

const bodies = {
  hexa: 'M63 13C60 13 58 14 55 16L30 32C27 34 24 37 21 40L16 47C13 50 12 54 12 59V85C12 90 13 94 16 98L26 113C28 116 31 119 35 121L56 130C60 132 63 132 67 132H79C83 132 86 131 89 129L113 114C116 112 119 109 122 105L128 97C131 93 132 89 132 85V59C132 55 131 51 128 47L122 39C119 36 116 34 113 32L89 16C86 14 83 13 79 13Z',
  flurry: 'M37 127C24 127 16 119 13 106C10 95 13 86 21 76C25 72 26 69 26 62V57C26 46 34 37 46 34C53 32 58 34 62 35C63 29 69 25 76 23C82 18 91 16 99 19C113 23 121 32 121 45V56C121 62 120 64 124 69C132 79 134 91 130 103C126 118 117 126 103 127Z',
  sprig: 'M72 132C44 132 24 118 24 98C24 82 34 70 50 64C55 62 61 62 64 61C62 58 58 56 53 55C46 53 42 46 40 36C49 35 56 38 61 44C61 34 65 24 72 12C79 23 82 33 82 43C88 38 96 35 104 36C102 46 96 53 88 55C83 56 80 59 79 62C84 62 90 63 95 65C111 71 120 83 120 98C120 118 100 132 72 132Z',
  stella: 'M69 14Q72 10 75 14L91 35Q93 38 97 38L121 40Q126 41 123 46L114 66Q112 70 114 74L123 96Q126 102 120 103L94 106Q90 106 88 110L75 129Q72 134 69 129L54 109Q52 106 48 106L24 103Q18 102 21 97L30 75Q32 71 30 67L21 47Q18 42 24 41L48 38Q52 38 54 34Z',
  wisp: 'M72 12C42 12 22 31 22 57V109Q22 117 27 123Q31 129 35 123L41 116Q43 113 46 117L51 121Q54 124 58 120L64 115Q67 112 69 117L71 128Q72 134 74 128L78 119Q80 114 84 118L89 122Q92 125 96 120L101 115Q104 112 107 117L112 124Q116 129 119 122Q122 117 122 109V57C122 31 102 12 72 12Z',
  rime: 'M69 15Q72 10 75 15L82 28Q84 32 89 32L101 30Q107 29 108 35L110 46Q111 50 115 51L127 54Q133 56 130 61L121 70Q118 73 120 77L125 90Q128 96 122 98L112 101Q108 102 108 107L110 120Q111 126 105 126L91 122Q87 121 84 124L76 130Q72 134 68 130L59 123Q56 120 52 122L39 126Q33 128 34 121L35 108Q36 104 32 102L21 97Q15 95 18 90L24 79Q26 75 23 72L14 62Q9 57 15 55L31 51Q35 50 36 46L38 35Q39 29 45 30L57 32Q61 33 63 29Z',
  cairn: 'M72 132C43 132 19 118 13 101C9 90 20 79 34 66C40 61 48 61 57 61C49 60 46 55 47 49C48 41 55 34 65 33C62 28 64 20 69 15C73 11 79 12 84 15C90 20 90 27 86 32C83 34 90 34 94 39C100 47 97 57 90 61H98C111 66 124 82 130 93C138 112 106 132 72 132Z',
  bloom: 'M72 12C61 12 54 17 53 27V37C47 32 40 31 33 34C21 38 15 49 19 60C20 65 23 70 28 73C21 77 17 84 18 94C20 106 29 113 40 112C45 112 50 110 54 105V116C55 126 62 132 72 132C82 132 89 127 90 117V106C96 111 103 113 110 111C121 108 127 99 125 88C124 81 121 76 115 73C122 69 126 62 125 54C124 42 115 33 104 33C99 33 95 34 91 38V27C89 17 82 12 72 12Z',
  gem: 'M48 13H96Q100 13 103 16L128 42Q132 46 132 51Q132 55 129 59L82 124Q78 130 72 132Q67 131 63 126L16 61Q12 56 12 51Q12 47 15 43L40 17Q43 13 48 13Z',
  lynx: 'M40 15Q42 14 44 16L70 45Q72 48 75 46L101 16Q104 13 106 18C112 32 114 42 114 49C126 65 132 78 132 86C132 109 106 129 72 129C38 129 12 109 12 85C12 75 18 62 30 49C30 38 33 25 37 17Q38 15 40 15Z',
} as const;

const referenceExpressions: Record<CharacterName, Expression> = {
  hexa: {
    eyes: deadpanEyes(50, 94, 68),
    pupils: `${sleepyPupil(50, 68)}${sleepyPupil(94, 68)}`,
  },
  flurry: {
    eyes: `${ovalEye(52, 97, 17, 18)}${ovalEye(92, 97, 17, 18)}`,
    pupils: `${pupil(53, 99, 6, 7)}${pupil(91, 99, 6, 7)}`,
  },
  sprig: {
    eyes: `${ovalEye(54, 99, 15, 14)}${ovalEye(90, 99, 15, 14)}`,
    pupils: `${starPupil(54, 99)}${starPupil(90, 99)}`,
  },
  stella: {
    eyes: `${ovalEye(54, 76, 15, 17)}${ovalEye(91, 73, 17, 20)}`,
    pupils: `${pupil(60, 79, 6, 7)}${pupil(84, 75, 7, 8)}`,
  },
  wisp: {
    eyes: `${ovalEye(56, 58, 14, 15)}M79 72L95 59Q100 55 104 60Q107 64 102 68L94 73L103 78Q108 82 104 87Q100 91 95 87Z`,
    pupils: pupil(59, 59, 6, 7.5),
  },
  rime: {
    eyes: `${ovalEye(54, 78, 14, 16)}${ovalEye(94, 76, 16, 18)}`,
    pupils: `${pupil(55, 79, 6, 7)}${pupil(97, 74, 7, 8)}`,
  },
  cairn: {
    eyes: `${ovalEye(55, 96, 14, 17)}${ovalEye(90, 96, 14, 17)}`,
    pupils: `${pupil(55, 99, 7, 9)}${pupil(90, 99, 7, 9)}`,
  },
  bloom: {
    eyes: `${ovalEye(61, 80, 9, 12)}${ovalEye(83, 80, 9, 12)}`,
    pupils: `${pupil(61, 81, 4.5, 6)}${pupil(83, 81, 4.5, 6)}`,
  },
  gem: {
    eyes: `${closedEye(52, 54)}${closedEye(93, 54)}`,
  },
  lynx: {
    eyes: deadpanEyes(51, 93, 84),
    pupils: `${sleepyPupil(51, 84)}${sleepyPupil(93, 84)}`,
  },
};

const starryFace: Expression = {
  eyes: `${ovalEye(54, 99, 15, 14)}${ovalEye(90, 99, 15, 14)}`,
  pupils: `${starPupil(54, 99)}${starPupil(90, 99)}`,
};

const expressionTemplates: Record<AvatarExpression, FaceTemplate> = {
  deadpan: { ...referenceExpressions.hexa, cx: 72, cy: 75.5, span: 44 },
  fierce: { ...referenceExpressions.flurry, cx: 72, cy: 97, span: 40 },
  curious: {
    ...referenceExpressions.stella,
    highlights: `${pupil(62, 76, 1.8, 2)}${pupil(82, 71, 1.8, 2)}`,
    cx: 73, cy: 74, span: 37,
  },
  goofy: {
    eyes: `${ovalEye(53, 72, 16, 18)}${ovalEye(93, 72, 16, 18)}`,
    pupils: `${pupil(58, 74, 6, 7.5)}${pupil(88, 74, 6, 7.5)}`,
    highlights: `${pupil(60, 71.5, 1.6, 1.8)}${pupil(90, 71.5, 1.6, 1.8)}`,
    cx: 73, cy: 72, span: 40,
  },
  'wide-eyed': {
    eyes: `${ovalEye(52, 72, 16, 18)}${ovalEye(92, 72, 16, 18)}`,
    pupils: `${pupil(52, 72, 4.5, 5.5)}${pupil(92, 72, 4.5, 5.5)}`,
    cx: 72, cy: 72, span: 40,
  },
  cozy: { ...referenceExpressions.gem, cx: 72, cy: 55, span: 41 },
  gentle: {
    ...referenceExpressions.cairn,
    highlights: `${pupil(53.5, 95, 2, 2.4)}${pupil(88.5, 95, 2, 2.4)}`,
    cx: 72.5, cy: 96, span: 35,
  },
  wink: {
    ...referenceExpressions.wisp,
    highlights: pupil(61, 56, 1.8, 2),
    cx: 75, cy: 58, span: 38,
  },
  starry: { ...starryFace, cx: 72, cy: 99.5, span: 36 },
};

export const DEFAULT_AVATAR_EXPRESSIONS: Record<CharacterName, AvatarExpression> = {
  hexa: 'deadpan',
  flurry: 'fierce',
  sprig: 'starry',
  stella: 'curious',
  wisp: 'wink',
  rime: 'fierce',
  cairn: 'gentle',
  bloom: 'gentle',
  gem: 'cozy',
  lynx: 'deadpan',
};

const eyeAnchors: Record<CharacterName, { left: number; right: number; y: number; scale?: number }> = {
  hexa: { left: 50, right: 94, y: 75 },
  flurry: { left: 52, right: 92, y: 97 },
  sprig: { left: 54, right: 90, y: 99.5 },
  stella: { left: 54, right: 91, y: 74 },
  wisp: { left: 56, right: 94, y: 58 },
  rime: { left: 54, right: 94, y: 77 },
  cairn: { left: 55, right: 90, y: 96 },
  bloom: { left: 61, right: 83, y: 79, scale: 0.8 },
  gem: { left: 52, right: 94, y: 55 },
  lynx: { left: 51, right: 93, y: 89 },
};

const defaultFaces: Record<CharacterName, Expression> = referenceExpressions;

function placeFace(template: FaceTemplate, anchor: { left: number; right: number; y: number; scale?: number }): AvatarFace {
  const scale = ((anchor.right - anchor.left) / template.span) * (anchor.scale ?? 1);
  const targetX = (anchor.left + anchor.right) / 2;
  const round = (value: number) => Number(value.toFixed(3));
  return {
    eyes: template.eyes,
    ...(template.pupils ? { pupils: template.pupils } : {}),
    ...(template.pupilColor ? { pupilColor: template.pupilColor } : {}),
    ...(template.highlights ? { highlights: template.highlights } : {}),
    transform: `translate(${round(targetX - template.cx * scale)} ${round(anchor.y - template.cy * scale)}) scale(${round(scale)})`,
  };
}

export const AVATAR_EXPRESSIONS: Record<CharacterName, Record<AvatarExpression, AvatarFace>> = Object.fromEntries(
  Object.keys(bodies).map((character) => {
    const name = character as CharacterName;
    const faces = Object.fromEntries(AVATAR_EXPRESSION_NAMES.map((expression) => [
      expression,
      expression === DEFAULT_AVATAR_EXPRESSIONS[name]
        ? defaultFaces[name]
        : placeFace(expressionTemplates[expression], eyeAnchors[name]),
    ])) as Record<AvatarExpression, AvatarFace>;
    return [name, faces];
  }),
) as Record<CharacterName, Record<AvatarExpression, AvatarFace>>;

export function getAvatarFace(character: string, expression?: AvatarExpression): AvatarFace {
  const name = (character in bodies ? character : 'hexa') as CharacterName;
  const selected = expression && expression in AVATAR_EXPRESSIONS[name]
    ? expression
    : DEFAULT_AVATAR_EXPRESSIONS[name];
  return AVATAR_EXPRESSIONS[name][selected];
}

const wispMark = 'M79 72L95 59Q100 55 104 60Q107 64 102 68L94 73L103 78Q108 82 104 87Q100 91 95 87Z';

function grokEye(cx: number, cy: number, rx = 13, ry = 19, slant = 2.5) {
  return `M${cx - rx} ${cy}C${cx - rx + 1} ${cy - ry * 0.58} ${cx - rx * 0.45 + slant} ${cy - ry} ${cx + slant} ${cy - ry}C${cx + rx * 0.65 + slant} ${cy - ry} ${cx + rx} ${cy - ry * 0.52} ${cx + rx} ${cy}C${cx + rx - 1} ${cy + ry * 0.58} ${cx + rx * 0.45 - slant} ${cy + ry} ${cx - slant} ${cy + ry}C${cx - rx * 0.65 - slant} ${cy + ry} ${cx - rx} ${cy + ry * 0.52} ${cx - rx} ${cy}Z`;
}

function grokEyes(
  left = 53,
  right = 93,
  y = 72,
  leftRadius: [number, number] = [13, 19],
  rightRadius: [number, number] = [13, 19],
) {
  return {
    eyes: `${grokEye(left, y, ...leftRadius)}${grokEye(right, y - 3, ...rightRadius)}`,
    pupils: `${pupil(left + 1, y + 2, 5.5, 8)}${pupil(right - 1, y - 1, 5.5, 8)}`,
  };
}

const grokExpressions: Record<CharacterName, Expression> = {
  hexa: grokEyes(),
  flurry: grokEyes(53, 94, 72, [12, 16], [15, 21]),
  sprig: grokEyes(51, 93, 73),
  stella: grokEyes(51, 94, 74, [12, 16], [15, 21]),
  wisp: { eyes: `${grokEye(51, 72, 14, 20)}${wispMark}`, pupils: pupil(52, 74, 6, 8.5) },
  rime: grokEyes(52, 94, 73, [13, 15], [13, 15]),
  cairn: grokEyes(50, 96, 76, [16, 20], [16, 20]),
  bloom: grokEyes(52, 94, 73, [13, 17], [13, 17]),
  gem: grokEyes(52, 94, 72, [13, 17], [13, 17]),
  lynx: grokEyes(),
};

function makeVariants(expressions: Record<CharacterName, Expression>): Record<string, ShapeDef> {
  return Object.fromEntries(
    Object.entries(bodies).map(([name, outline]) => {
      const expression = expressions[name as CharacterName];
      return [name, { viewBox, outline, ...expression, d: `${outline}${expression.eyes}` }];
    }),
  );
}

export const REFERENCE_AVATARS = makeVariants(defaultFaces);
export const GROK_EYES_AVATARS = makeVariants(grokExpressions);
