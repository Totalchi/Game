/**
 * Whoever watches or listens does not touch the screen, and then a phone goes dark in the middle of a sentence.
 * Every line that begins keeps the light on for another minute. After that the phone decides again, so nobody comes back to an empty battery.
 */
type Lock = { readonly released: boolean; release(): Promise<void> };
const MINUTE = 60e3;
let lock: Lock | null = null, asked = false, till = 0, timer = 0;

const over = (): void => { const x = lock; lock = null; void x?.release().catch(() => undefined); };
export function awake(): void {
  const can = (navigator as { wakeLock?: { request(kind: 'screen'): Promise<Lock> } }).wakeLock;
  if (!can) return;
  till = Date.now() + MINUTE;
  window.clearTimeout(timer);
  timer = window.setTimeout(over, MINUTE);
  // A page that is not in sight may not ask, and loses what it had.
  if (asked || document.hidden || (lock && !lock.released)) return;
  asked = true;
  void can.request('screen').then((x) => { lock = x; if (Date.now() >= till) over(); }, () => undefined).then(() => { asked = false; });
}
