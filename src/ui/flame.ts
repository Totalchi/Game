/** A flame of a few dots that flickers by itself. Its foot is at x, y. */
export function flame(g: CanvasRenderingContext2D, x: number, y: number, size: number, t: number, pale: boolean): void {
  const f = [0, 1, 0, -1][Math.floor(t * 9 + x) % 4];
  for (const [c, w, q] of (pale ? [['#8f7d92', 9, 13], ['#d9cfd6', 6, 9], ['#ffffff', 3, 5]] : [['#d8401f', 9, 13], ['#ff8a2a', 6, 9], ['#ffd34f', 3, 5]]) as [string, number, number][]) {
    g.fillStyle = c;
    for (let k = 0; k < q * size; k++) { const w2 = Math.max(1, Math.round(w * size * (1 - (k / (q * size)) ** 1.5))); g.fillRect(Math.round(x - w2 / 2 + (k > q * size * 0.45 ? f : 0)), Math.round(y - k), w2, 1); }
  }
}
