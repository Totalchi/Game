import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import './ui/style.css';
import { App } from './ui/app';
import { settle } from './ui/offline';
import { big, widen } from './ui/wide';

const start = (): void => {
  const app = new App(document.getElementById('app')!);
  if (import.meta.env.DEV) Object.assign(window, { app });
};
// A big screen has frames, letters and pages of its own. Numbers are drawn on canvas, so wait briefly for the letters as well; never let them hold the game up.
const ready = async (): Promise<void> => { await widen(); await Promise.race([Promise.all((big() ? ['20px "Ward"', '20px "Ward Bold"', '20px "Jersey 10"', '20px "Jersey 20"'] : ['800 16px "Baloo 2"']).map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 900))]); };
ready().then(start, start);
settle();
