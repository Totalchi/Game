import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import './ui/style.css';
import { App } from './ui/app';
import { settle } from './ui/offline';

const start = (): void => {
  const app = new App(document.getElementById('app')!);
  if (import.meta.env.DEV) Object.assign(window, { app });
};
// Numbers are drawn on canvas, so wait briefly for the font; never let it hold the game up.
Promise.race([document.fonts.load('800 16px "Baloo 2"'), new Promise((r) => setTimeout(r, 900))]).then(start, start);
settle();
