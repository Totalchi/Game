import { OPENING } from './opening';
import type { Shot } from './shots';

/** Every film there is: one shot for every sentence the storyteller says. See VISION in core/saga.ts for the sentences. */
export const FILMS: Record<string, readonly Shot[]> = { o0: OPENING };
