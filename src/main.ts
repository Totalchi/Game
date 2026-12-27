import './ui/all.css';
import { App } from './ui/app';
import { furnish } from './ui/gear';
import { kit } from './ui/kit';
import { settle } from './ui/offline';

furnish(kit);
const start = (): void => {
  const app = new App(document.getElementById('app')!);
  if (import.meta.env.DEV) Object.assign(window, { app });
};
// Numbers and names are drawn as well, so wait briefly for the letters; never let them hold the game up.
Promise.race([Promise.all(['20px "Ward"', '20px "Ward Bold"', '20px "Jersey 10"', '20px "Jersey 20"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 900))]).then(start, start);
settle();
