// The curve of the check-in: solved questions, one day on top of the other. Without the DOM.

export type Point = [x: number, y: number];
export interface CurveDay {
  day: string;
  solved: number;
}

// Monotone cubic interpolation (Fritsch–Butland): a rising list keeps rising, and equal values stay flat.
function slopes(points: Point[]): number[] {
  const h: number[] = [],
    d: number[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    h.push(points[i + 1][0] - points[i][0]);
    d.push((points[i + 1][1] - points[i][1]) / h[i]);
  }
  const n = d.length;
  // Two points: a straight line.
  if (n === 1) return [d[0], d[0]];
  const end = (h0: number, h1: number, d0: number, d1: number) => {
    const m = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);
    if (m * d0 <= 0) return 0;
    return Math.abs(m) > 3 * Math.abs(d0) ? 3 * d0 : m;
  };
  return points.map((_, i) => {
    if (i === 0) return end(h[0], h[1], d[0], d[1]);
    if (i === n) return end(h[n - 1], h[n - 2], d[n - 1], d[n - 2]);
    if (d[i - 1] * d[i] <= 0) return 0;
    const a = 2 * h[i] + h[i - 1],
      b = h[i] + 2 * h[i - 1];
    return (a + b) / (a / d[i - 1] + b / d[i]);
  });
}
/** The path of the curve through these points, from left to right. */
export function smoothPath(points: Point[]): string {
  const m = slopes(points),
    f = (v: number) => v.toFixed(2);
  return points.slice(1).reduce((path, [x, y], i) => {
    const [x0, y0] = points[i],
      third = (x - x0) / 3;
    return `${path}C${f(x0 + third)} ${f(y0 + m[i] * third)} ${f(x - third)} ${f(y - m[i + 1] * third)} ${f(x)} ${f(y)}`;
  }, `M${f(points[0][0])} ${f(points[0][1])}`);
}
/** The height of that curve at `x`. */
export function heightAt(points: Point[], x: number): number {
  const i = points.findIndex(([right]) => right >= x);
  if (i <= 0) return points[i < 0 ? points.length - 1 : 0][1];
  const m = slopes(points),
    [x0, y0] = points[i - 1],
    [x1, y1] = points[i],
    h = x1 - x0,
    t = (x - x0) / h;
  return (
    y0 * (1 + 2 * t) * (1 - t) ** 2 +
    m[i - 1] * h * t * (1 - t) ** 2 +
    y1 * t * t * (3 - 2 * t) +
    m[i] * h * t * t * (t - 1)
  );
}

export interface Frame {
  width: number;
  height: number;
  left: number;
  right: number;
  top: number;
  // Something stands in the upper left corner, and the curve goes past below it.
  corner?: { width: number; height: number };
}
/**
 * The points of the days. The curve starts at zero in the lower left corner: nothing was done before the first day.
 * With less than `goal` today the last point leaves room for the rest of them.
 */
export function pointsOf(days: CurveDay[], frame: Frame, goal: number): { start: Point; days: Point[] } {
  let sum = 0;
  const sums = days.map(({ solved }) => (sum += solved)),
    before = sum - days[days.length - 1].solved,
    most = Math.max(sum, before + goal),
    // One day alone stands at the right end, where today always is.
    step = (frame.width - frame.left - frame.right) / Math.max(1, days.length - 1),
    first = days.length === 1 ? frame.width - frame.right : frame.left,
    unit = sums.map((v, i): Point => [first + i * step, v / most]);
  let scale = frame.height - frame.top;
  if (frame.corner) {
    const there = heightAt([[0, 0], ...unit], Math.min(frame.corner.width, first + (days.length - 1) * step));
    if (there > 0) scale = Math.min(scale, (frame.height - frame.corner.height) / there);
  }
  return {
    start: [0, frame.height],
    days: unit.map(([x, v]): Point => [x, frame.height - v * scale]),
  };
}
