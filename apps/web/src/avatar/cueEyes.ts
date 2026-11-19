// Unified Cue-style eyes: a dark oval inside a white ring, shared by all ten
// Frostling bodies. Geometry is derived from the traced face's own eye/pupil
// paths so every character keeps its native eye placement and expression, while
// the rendered mark is always the same clean "black oval in a white ring".
//
// The traced body + eye-hole silhouette is untouched (the frontend-scope gate
// still renders it). We only replace the *painted* eye/pupil artwork with this
// synthetic, consistent layer on top.

export interface EyeMark {
  /** White ring (the sclera) path. */
  ring: string;
  /** Dark oval pupil path. */
  oval: string;
}

interface Box { x: number; y: number; w: number; h: number }

/** Bounding box of an SVG path's coordinate numbers (x,y pairs). */
function bbox(d: string): Box | null {
  const nums = (d.match(/-?\d+\.?\d*/g) ?? []).map(Number);
  if (nums.length < 2) return null;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i + 1 < nums.length; i += 2) {
    xs.push(nums[i]);
    ys.push(nums[i + 1]);
  }
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

const area = (b: Box) => b.w * b.h;
const cx = (b: Box) => b.x + b.w / 2;
const cy = (b: Box) => b.y + b.h / 2;

/** A rounded "stadium" oval path centered in the given box. */
function ovalPath(x: number, y: number, rx: number, ry: number): string {
  return `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
}

/** Split a multi-subpath eye path into individual closed contours. */
function subpaths(d: string): string[] {
  return d.match(/M[^M]*/g) ?? [];
}

/**
 * The traced white "eyes" path is an evenodd mesh full of tiny speck holes, so
 * its subpaths are NOT two clean sockets. The traced dark "pupils" path, by
 * contrast, has two large dominant contours (the real eyes) plus small specks.
 * We locate the two eye centres from the largest contours available, cluster
 * them left/right, and fit one clean ring + oval per eye.
 */

/** Pick the two dominant eye boxes from a path's subpaths. */
function dominantEyes(path: string): Box[] {
  const boxes = subpaths(path)
    .map((s) => bbox(s))
    .filter((b): b is Box => !!b && b.w > 1 && b.h > 1)
    .sort((a, b) => area(b) - area(a));
  if (boxes.length === 0) return [];
  const largest = area(boxes[0]);
  // Keep contours that are a meaningful fraction of the biggest eye. The wink
  // expression has one small closed eye, so the floor is deliberately low.
  const significant = boxes.filter((b) => area(b) >= largest * 0.06);
  // Cluster by horizontal position into (at most) two eyes.
  const eyes: Box[] = [];
  for (const b of significant) {
    const merge = eyes.find((e) => Math.abs(cx(e) - cx(b)) < Math.max(e.w, b.w) * 0.55);
    if (merge) {
      const x0 = Math.min(merge.x, b.x);
      const y0 = Math.min(merge.y, b.y);
      const x1 = Math.max(merge.x + merge.w, b.x + b.w);
      const y1 = Math.max(merge.y + merge.h, b.y + b.h);
      merge.x = x0; merge.y = y0; merge.w = x1 - x0; merge.h = y1 - y0;
    } else {
      eyes.push({ ...b });
    }
  }
  return eyes.sort((a, b) => cx(a) - cx(b)).slice(0, 2);
}

/**
 * Build the Cue eye marks for one face.
 *
 * - `eyesPath` is the traced white eye region (evenodd) — used as a fallback for
 *   placement when there are no pupils (closed / cozy eyes).
 * - `pupilsPath` (optional) is the traced dark pupils; its two dominant contours
 *   give the true eye centres. When present we center a dark oval inside each
 *   white ring; when absent we draw a calm closed-lid arc instead.
 */
export function cueEyes(eyesPath: string, pupilsPath?: string, bodyPath?: string): EyeMark[] {
  const open = !!pupilsPath;
  const eyes = open ? dominantEyes(pupilsPath) : dominantEyes(eyesPath);

  // Normalize eye size against the BODY, not the wildly varying traced pupils.
  // This keeps the Cue mark a consistent, calm size across every expression
  // (wide-eyed / goofy would otherwise bulge over the whole face).
  const body = bodyPath ? bbox(subpaths(bodyPath)[0] ?? bodyPath) : null;
  const bodyW = body?.w ?? 120;
  const bodyH = body?.h ?? 120;
  // Target ring radii as a fraction of the body, with sane min/max clamps.
  const targetRx = Math.min(Math.max(bodyW * 0.085, 4), 13);
  const targetRy = Math.min(Math.max(bodyH * 0.105, 5), 16);

  return eyes.map((box) => {
    const x = cx(box);
    const y = cy(box);
    // Blend the traced socket size toward the normalized target so placement and
    // a hint of each expression's openness remain, but nothing bulges.
    const ringRx = Math.min((box.w / 2) * 0.7 + targetRx * 0.3, targetRx * 1.25);
    const ringRy = Math.min((box.h / 2) * 0.7 + targetRy * 0.3, targetRy * 1.25);
    const ring = ovalPath(x, y, ringRx, ringRy);
    if (!open) {
      // Closed eye: a gentle downward lid arc (no pupil).
      const w = ringRx * 1.02;
      const lid = `M${x - w} ${y}q${w} ${ringRy * 0.85} ${w * 2} 0`;
      return { ring, oval: lid };
    }
    // A bold dark oval, tall and narrow, centered in the ring (Cue pupil).
    // Sized to read clearly as an eye at small avatar sizes too.
    const ovalRx = ringRx * 0.52;
    const ovalRy = ringRy * 0.66;
    const oval = ovalPath(x, y, ovalRx, ovalRy);
    return { ring, oval };
  });
}

/** Convenience: joined ring paths + joined oval paths for a whole face. */
export function cueEyePaths(eyesPath: string, pupilsPath?: string, bodyPath?: string): { rings: string; ovals: string; open: boolean } {
  const marks = cueEyes(eyesPath, pupilsPath, bodyPath);
  return {
    rings: marks.map((m) => m.ring).join(''),
    ovals: marks.map((m) => m.oval).join(''),
    open: !!pupilsPath,
  };
}
