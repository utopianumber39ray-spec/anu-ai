export interface ShapeDef {
  viewBox: string;
  d: string;
  outline: string;
  eyes: string;
}

type Point = readonly [number, number];

const viewBox = '-14.4 -14.4 172.8 172.8';
const number = (value: number) => Number(value.toFixed(2));

function roundedPolygon(points: Point[], radius: number) {
  return points.map((point, index) => {
    const previous = points[(index + points.length - 1) % points.length];
    const next = points[(index + 1) % points.length];
    const previousLength = Math.hypot(previous[0] - point[0], previous[1] - point[1]);
    const nextLength = Math.hypot(next[0] - point[0], next[1] - point[1]);
    const corner = Math.min(radius, previousLength / 2, nextLength / 2);
    const entry: Point = [point[0] + (previous[0] - point[0]) / previousLength * corner, point[1] + (previous[1] - point[1]) / previousLength * corner];
    const exit: Point = [point[0] + (next[0] - point[0]) / nextLength * corner, point[1] + (next[1] - point[1]) / nextLength * corner];
    return `${index === 0 ? 'M' : 'L'}${number(entry[0])} ${number(entry[1])}Q${point[0]} ${point[1]} ${number(exit[0])} ${number(exit[1])}`;
  }).join('') + 'Z';
}

function eye(cx: number, cy: number) {
  return `M${cx - 2} ${cy - 11}C${cx + 3} ${cy - 13} ${cx + 7} ${cy - 10} ${cx + 8} ${cy - 7}L${cx + 16} ${cy + 8}C${cx + 18} ${cy + 13} ${cx + 14} ${cy + 16} ${cx + 10} ${cy + 15}C${cx + 7} ${cy + 14} ${cx + 5} ${cy + 12} ${cx + 4} ${cy + 9}L${cx - 4} ${cy - 6}C${cx - 6} ${cy - 10} ${cx - 5} ${cy - 12} ${cx - 2} ${cy - 11}Z`;
}

function hull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (a: Point, b: Point, c: Point) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const half = (items: Point[]) => {
    const result: Point[] = [];
    for (const point of items) {
      while (result.length >= 2 && cross(result[result.length - 2], result[result.length - 1], point) <= 0) result.pop();
      result.push(point);
    }
    result.pop();
    return result;
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

function solid(face: Point[], radius = 6): ShapeDef {
  const front = face.map(([x, y]): Point => [64 + x + y * 0.15, 80 + y]);
  const back = front.map(([x, y]): Point => [x + 28, y - 24]);
  const depth = hull([...front, ...back]);
  const left = Math.min(...depth.map(p => p[0]));
  const right = Math.max(...depth.map(p => p[0]));
  const top = Math.min(...depth.map(p => p[1]));
  const bottom = Math.max(...depth.map(p => p[1]));
  const outline = roundedPolygon(depth.map(([x, y]): Point => [15 + (x - left) * 114 / (right - left), 20 + (y - top) * 104 / (bottom - top)]), radius);
  const eyes = `${eye(69, 72)}${eye(89, 64)}`;
  return { viewBox, d: `${outline}${eyes}`, outline, eyes };
}

function ellipse(rx: number, ry: number): Point[] {
  return Array.from({ length: 32 }, (_, i) => [Math.cos(i * Math.PI / 16) * rx, Math.sin(i * Math.PI / 16) * ry] as Point);
}

export const GEOMETRIC_SHAPES: Record<string, ShapeDef> = {
  rounded: solid([[-32, -32], [32, -32], [32, 32], [-32, 32]], 8),
  hex: solid([[-35, -24], [0, -40], [35, -24], [35, 24], [0, 40], [-35, 24]]),
  diamond: solid([[0, -43], [38, 0], [0, 43], [-38, 0]], 7),
  oval: solid(ellipse(35, 42), 4),
  capsule: solid(ellipse(43, 30), 4),
  arch: solid([[-35, 39], [-35, 0], ...Array.from({ length: 13 }, (_, i): Point => [Math.cos(Math.PI - i * Math.PI / 12) * 35, -Math.sin(Math.PI - i * Math.PI / 12) * 39]), [35, 39]], 5),
  shield: solid([[-35, -30], [0, -41], [35, -30], [35, 12], [0, 43], [-35, 12]], 7),
  cube: solid([[0, -42], [37, -21], [37, 21], [0, 42], [-37, 21], [-37, -21]], 5),
  crystal: solid([[0, -44], [30, -22], [37, 19], [15, 43], [-15, 43], [-37, 19], [-30, -22]], 5),
  prism: solid([[0, -44], [41, 34], [18, 42], [-18, 42], [-41, 34]], 7),
  kite: solid([[0, -44], [36, -7], [12, 43], [-12, 43], [-36, -7]], 7),
  octagon: solid([[-21, -39], [21, -39], [39, -21], [39, 21], [21, 39], [-21, 39], [-39, 21], [-39, -21]], 6),
};

export const LEGACY_SHAPE_MAP: Record<string, string> = {
  orb: 'rounded', blob: 'rounded', egg: 'oval', cloud: 'arch', circle: 'rounded',
  pebble: 'hex', bean: 'capsule', squircle: 'rounded', square: 'rounded', pentagon: 'hex',
  arch: 'arch', dome: 'arch', house: 'shield', shield: 'shield', semicircle: 'arch',
  bloom: 'octagon', flower: 'octagon', clover: 'octagon',
  cube: 'cube', prism: 'prism', hex: 'hex', gem: 'crystal', crystal: 'crystal',
  spark: 'prism', sparkle: 'prism', star: 'prism', cross: 'prism',
  tablet: 'capsule', capsule: 'capsule', cylinder: 'capsule',
  teardrop: 'kite', leaf: 'diamond', wedge: 'kite', heart: 'shield',
  triangle: 'prism', trapezoid: 'shield', parallelogram: 'kite', ring: 'oval', hourglass: 'diamond',
};
