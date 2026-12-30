/** A canvas without a screen: it draws nothing, but it does not take numbers that are none. */
export function board(): HTMLCanvasElement {
  const cv: Record<string, unknown> = { width: 1, height: 1, style: {}, className: '', setAttribute: () => undefined };
  const sound = (name: string, all: unknown[]): void => { for (const x of all) if (typeof x === 'number' && !Number.isFinite(x)) throw new Error(`${name}(${all.join(', ')})`); };
  const image = (w: number, h: number): unknown => { sound('image', [w, h]); if (w < 1 || h < 1) throw new Error(`an image of ${w} by ${h}`); return { width: w, height: h, data: new Uint8ClampedArray(Math.floor(w) * Math.floor(h) * 4) }; };
  const own: Record<string, unknown> = {
    canvas: cv, createImageData: image, getImageData: (x: number, y: number, w: number, h: number) => { sound('getImageData', [x, y]); return image(w, h); }, createPattern: () => ({}), measureText: () => ({ width: 1 }),
    createRadialGradient: (...a: number[]) => { sound('createRadialGradient', a); if (a[2] < 0 || a[5] < 0) throw new Error('a negative radius'); return { addColorStop: (q: number) => { if (!(q >= 0 && q <= 1)) throw new Error(`a stop at ${q}`); } }; },
    createLinearGradient: (...a: number[]) => { sound('createLinearGradient', a); return { addColorStop: () => undefined }; },
    ellipse: (...a: number[]) => { sound('ellipse', a); if (a[2] < 0 || a[3] < 0) throw new Error('a negative radius'); },
    drawImage: (img: { width: number; height: number } | null, ...a: number[]) => { if (!img || !(img.width > 0) || !(img.height > 0)) throw new Error('no picture'); sound('drawImage', a); },
  };
  const g = new Proxy(own, { get: (o, k) => (k in o ? o[k as string] : (...a: unknown[]) => sound(String(k), a)), set: () => true });
  cv.getContext = () => g;
  return cv as unknown as HTMLCanvasElement;
}
/** Dots across, dots down, how large a dot is, and whether the screen is upright or lies on its side. */
export const SIZES: [string, [number, number, number, boolean, boolean]][] = [['a phone held upright', [184, 335, 2.33, true, false]], ['a phone on its side', [309, 126, 3, false, true]], ['a pc', [288, 162, 5, false, false]], ['a page of the book', [176, 112, 1, false, false]], ['a small phone', [214, 379, 1.5, true, false]], ['a low window on a pc', [256, 128, 5, false, false]]];
/** Enough of a page to draw on. */
export const page = (): void => { Object.assign(globalThis, { document: { createElement: () => board(), documentElement: { style: {} } }, window: globalThis, matchMedia: () => ({ matches: false }) }); };
