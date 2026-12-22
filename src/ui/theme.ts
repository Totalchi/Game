import type { El, Ward } from '../core/data';

export const EL_COLOR: Record<El, string> = { ember: '#ff6a3d', tide: '#29a9e8', bloom: '#58c04d', storm: '#ffc928', hollow: '#ff6fae' };
export const EL_DARK: Record<El, string> = { ember: '#b4371f', tide: '#126a9c', bloom: '#2d7f33', storm: '#c07a08', hollow: '#a82f6d' };

/** Each element has its own shape, so the game never depends on telling colours apart. Drawn in a 24-unit box. */
export const GLYPH: Record<El, string> = {
  ember: 'M12 1.5c1.2 4.2 6.8 6.6 6.8 13A6.8 6.8 0 0 1 12 22.5a6.8 6.8 0 0 1-6.8-8c.3-2.4 1.6-3.8 2.5-5.6.7 1 1 1.900 1.300 3C11.500 9.500 12.400 5.500 12 1.500Z',
  tide: 'M12 1.500c3 4.600 7.200 8.300 7.200 13.300a7.200 7.200 0 0 1-14.400 0c0-5 4.200-8.700 7.200-13.300Z',
  bloom: 'M3 20.500C2.500 9 9 3 21.500 2.500 22 14.500 15.500 21 6.500 19.500L4.500 22.500 2.500 21.500 3 20.500Zm4-3.500C9.500 13 12.500 10 16 8 11 9 7.500 12.500 7 17Z',
  storm: 'M14.500 1 4 13.500h6L8 23 20 9.500h-6.500L14.500 1Z',
  hollow: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 5.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9Z',
};
const paths: Partial<Record<El, Path2D>> = {};
export const glyphPath = (e: El): Path2D => (paths[e] ??= new Path2D(GLYPH[e]));
export const isWard = (e: string): e is Ward => e === 'ember' || e === 'tide' || e === 'bloom' || e === 'storm';
