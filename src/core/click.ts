/** With a finger you tap, with a mouse you click. */
export const clicks = (text: string): string => text.replace(/\b([Tt])ap(?:p(?=ing\b)|(?=s?\b))/g, (_, t: string) => (t === 'T' ? 'Click' : 'click'));
