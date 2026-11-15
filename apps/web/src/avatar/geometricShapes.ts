export interface ShapeDef {
  viewBox: string;
  d: string;
  outline: string;
  eyes: string;
  pupils?: string;
  pupilColor?: 'body';
}

const viewBox = '-14.4 -14.4 172.8 172.8';

function ovalEye(cx: number, cy: number, rx = 15, ry = 18) {
  return `M${cx - rx} ${cy}C${cx - rx} ${cy - ry * 0.6} ${cx - rx * 0.55} ${cy - ry} ${cx} ${cy - ry}C${cx + rx * 0.55} ${cy - ry} ${cx + rx} ${cy - ry * 0.6} ${cx + rx} ${cy}C${cx + rx} ${cy + ry * 0.6} ${cx + rx * 0.55} ${cy + ry} ${cx} ${cy + ry}C${cx - rx * 0.55} ${cy + ry} ${cx - rx} ${cy + ry * 0.6} ${cx - rx} ${cy}Z`;
}

function pupil(cx: number, cy: number, rx = 6, ry = 7.5) {
  return ovalEye(cx, cy, rx, ry);
}

function openEyes(left = 49, right = 95, y = 73) {
  const eyes = `${ovalEye(left, y)}${ovalEye(right, y)}`;
  return { eyes, pupils: `${pupil(left + 1, y + 2)}${pupil(right - 1, y + 2)}` };
}

function deadpanEyes() {
  const eye = (cx: number) => `M${cx - 17} 61Q${cx} 65 ${cx + 17} 61L${cx + 14} 75Q${cx + 10} 85 ${cx} 85Q${cx - 10} 85 ${cx - 14} 75Z`;
  const pupil = (cx: number) => `M${cx - 6} 63L${cx + 6} 63L${cx + 5} 73Q${cx} 79 ${cx - 5} 73Z`;
  return { eyes: `${eye(47)}${eye(97)}`, pupils: `${pupil(47)}${pupil(97)}` };
}

function curiousEyes() {
  return {
    eyes: `${ovalEye(48, 73, 12, 15)}${ovalEye(94, 70, 18, 20)}`,
    pupils: `${pupil(50, 75, 5, 6.5)}${pupil(98, 67, 7, 8.5)}`,
  };
}

function goofyEyes() {
  return {
    eyes: `${ovalEye(47, 75, 13, 15)}${ovalEye(94, 70, 18, 21)}`,
    pupils: `${pupil(49, 76, 5, 6.5)}${pupil(97, 73, 7, 8.5)}`,
  };
}

function fierceEyes() {
  const eyes = 'M30 64Q46 63 65 71L62 81Q48 94 36 81ZM114 64Q98 63 79 71L82 81Q96 94 108 81Z';
  return { eyes, pupils: `${ovalEye(49, 75, 5.5, 7)}${ovalEye(95, 75, 5.5, 7)}` };
}

function winkEyes() {
  return {
    eyes: `${ovalEye(50, 72, 16, 20)}M78 73L95 59Q100 55 104 60Q107 64 102 68L94 73L103 78Q108 82 104 87Q100 91 95 87Z`,
    pupils: pupil(51, 73, 7, 9),
  };
}

function cozyEyes() {
  const eye = (cx: number) => `M${cx - 17} 77Q${cx} 47 ${cx + 17} 77Q${cx} 61 ${cx - 17} 77Z`;
  return { eyes: `${eye(47)}${eye(97)}` };
}

function star(cx: number, cy: number, outer: number, inner: number) {
  const points = Array.from({ length: 8 }, (_, index) => {
    const angle = -Math.PI / 2 + index * Math.PI / 4;
    const radius = index % 2 === 0 ? outer : inner;
    return `${index === 0 ? 'M' : 'L'}${Number((cx + Math.cos(angle) * radius).toFixed(2))} ${Number((cy + Math.sin(angle) * radius).toFixed(2))}`;
  }).join('');
  return `${points}Z`;
}

function starryEyes() {
  return {
    eyes: `${star(47, 72, 17, 7)}${star(97, 72, 17, 7)}`,
    pupils: `${star(47, 72, 8, 3.5)}${star(97, 72, 8, 3.5)}`,
    pupilColor: 'body' as const,
  };
}

function roundedStar(points: number, cx: number, cy: number, outer: number, inner: number) {
  const vertices = Array.from({ length: points * 2 }, (_, index) => {
    const angle = -Math.PI / 2 + index * Math.PI / points;
    const radius = index % 2 === 0 ? outer : inner;
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius] as const;
  });
  const start = [(vertices[0][0] + vertices[1][0]) / 2, (vertices[0][1] + vertices[1][1]) / 2] as const;
  let path = `M${start[0].toFixed(2)} ${start[1].toFixed(2)}`;
  for (let index = 1; index <= vertices.length; index += 1) {
    const vertex = vertices[index % vertices.length];
    const next = vertices[(index + 1) % vertices.length];
    path += `Q${vertex[0].toFixed(2)} ${vertex[1].toFixed(2)} ${((vertex[0] + next[0]) / 2).toFixed(2)} ${((vertex[1] + next[1]) / 2).toFixed(2)}`;
  }
  return `${path}Z`;
}

const bodies = {
  hexa: 'M40 12C57 8 87 8 104 12C119 16 126 29 128 47C131 66 131 92 126 108C121 124 107 132 89 134C69 137 44 134 31 126C18 117 14 101 15 79C15 59 16 39 24 25C28 18 33 14 40 12Z',
  flurry: 'M45 30C44 13 57 5 70 11C80 -1 99 5 101 20C119 13 133 28 126 44C140 53 136 73 126 80C136 97 123 115 107 112C100 132 78 136 66 123C50 138 28 128 28 111C10 107 7 85 20 74C7 58 18 35 36 38C37 34 40 31 45 30Z',
  sprig: 'M70 35C60 26 55 13 59 4C71 7 77 18 74 33C78 20 90 13 103 16C100 30 89 38 76 39C88 40 96 43 102 48C125 62 132 92 118 115C104 138 43 140 25 115C7 90 16 58 42 45C50 41 59 38 70 35Z',
  stella: roundedStar(5, 72, 73, 65, 39),
  wisp: 'M72 10C104 10 125 32 125 66L125 125Q116 111 106 125Q96 141 85 125Q72 109 60 125Q49 141 38 125Q28 112 19 125L19 67C19 32 40 10 72 10Z',
  rime: roundedStar(8, 72, 72, 65, 45),
  cairn: 'M60 25C60 13 84 13 84 25C84 38 60 38 60 25ZM46 48C46 30 98 30 98 48C98 65 46 65 46 48ZM33 70C49 57 94 57 111 70C126 81 136 105 121 119C105 135 39 135 23 119C8 104 18 82 33 70Z',
  bloom: 'M58 30C48 7 66 -3 77 12C90 -4 109 8 101 29C125 20 139 40 124 56C146 65 140 89 120 91C130 114 108 129 91 115C84 140 58 140 51 116C32 130 10 113 22 92C-1 88 -3 63 19 55C5 36 24 17 43 29C43 10 59 4 70 16Z',
  gem: 'M44 12Q72 4 100 12L129 49Q133 56 128 64L82 128Q72 141 62 128L16 64Q11 56 16 48Z',
  lynx: 'M29 48L25 10Q25 3 32 9L57 29Q72 24 87 29L112 9Q119 3 119 12L115 49C132 68 134 96 119 117C103 139 42 139 25 117C9 96 12 68 29 48Z',
};

const expressions = {
  hexa: deadpanEyes(),
  flurry: curiousEyes(),
  sprig: starryEyes(),
  stella: goofyEyes(),
  wisp: winkEyes(),
  rime: openEyes(),
  cairn: goofyEyes(),
  bloom: fierceEyes(),
  gem: cozyEyes(),
  lynx: deadpanEyes(),
};

export const GEOMETRIC_SHAPES: Record<string, ShapeDef> = Object.fromEntries(
  Object.entries(bodies).map(([name, outline]) => {
    const expression = expressions[name as keyof typeof expressions];
    return [name, { viewBox, outline, ...expression, d: `${outline}${expression.eyes}` }];
  }),
);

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
