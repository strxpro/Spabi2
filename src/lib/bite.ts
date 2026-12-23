/**
 * KĘS — jeden kształt, z którego zbudowana jest cała strona.
 * Kęs to negatyw: duże koło plus rząd zębów po stronie, z której się gryzie.
 */
export type Bite = { x: number; y: number; r: number; /** kierunek wgryzania się (rad) */ a: number };

/** Dokłada kęs do bieżącej ścieżki (współrzędne w px płótna). */
export function traceBite(c: CanvasRenderingContext2D, { x, y, r, a }: Bite, k = 1) {
  const R = r * k;
  if (R <= 0) return;
  c.moveTo(x + R * 0.84, y);
  c.arc(x, y, R * 0.84, 0, Math.PI * 2);
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = a + ((i - (n - 1) / 2) / (n - 1)) * Math.PI * 1.35;
    const cx = x + Math.cos(t) * R * 0.7;
    const cy = y + Math.sin(t) * R * 0.7;
    c.moveTo(cx + R * 0.31, cy);
    c.arc(cx, cy, R * 0.31, 0, Math.PI * 2);
  }
}

/** Wycina kęsy z tego, co już jest na płótnie. */
export function eat(c: CanvasRenderingContext2D, bites: { b: Bite; k: number }[]) {
  if (!bites.length) return;
  c.save();
  c.globalCompositeOperation = "destination-out";
  c.beginPath();
  for (const { b, k } of bites) traceBite(c, b, k);
  c.fill("nonzero");
  c.restore();
}

/** Osiem kęsów, po których z pizzy zostają okruszki. Współrzędne względem środka, w promieniach. */
export const PIZZA_BITES: Bite[] = [
  { x: 0.88, y: -0.52, r: 0.5, a: 2.6 },
  { x: 1.0, y: 0.28, r: 0.48, a: 3.4 },
  { x: 0.42, y: 0.94, r: 0.52, a: -1.9 },
  { x: 0.18, y: -0.98, r: 0.5, a: 1.6 },
  { x: -0.5, y: 0.86, r: 0.5, a: -1.0 },
  { x: -0.98, y: 0.16, r: 0.52, a: 0 },
  { x: -0.68, y: -0.76, r: 0.52, a: 0.8 },
  { x: 0.05, y: 0.02, r: 0.78, a: 0 },
];

/** Szybkie „chaps": przestrzelenie i osiadanie. */
export const chomp = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
};
