import { addDays } from './dates';
import type { Letter } from './types';

/** Letters still at home that have no photo yet, the day the person wants to be done with them, and the last day the drawer became empty. */
export type Drawer = { home: number; by: string | null; emptied: string | null };
export const EMPTY: Drawer = { home: 0, by: null, emptied: null };

export const readDrawer = (s: string | null): Drawer => {
  try {
    const d = JSON.parse(s ?? '');
    return { home: Math.min(6, Math.max(0, Math.floor(+d.home || 0))), by: typeof d.by === 'string' ? d.by : null, emptied: typeof d.emptied === 'string' ? d.emptied : null };
  } catch { return EMPTY; }
};

/** How many are still in the drawer, and how many are out of it for good. */
export function countDrawer(letters: Letter[], d: Partial<Drawer> & { home: number }) {
  const open = letters.filter((l) => l.status === 'new' || l.status === 'ready').length;
  return { inside: open + d.home, out: letters.length - open };
}

/** Three days to choose from: the start of next month, in two weeks, and in a month. A new month feels like a clean page. */
export const goalDays = (now: string) => {
  const first = `${addDays(`${now.slice(0, 7)}-01`, 31).slice(0, 7)}-01`;
  return [...new Set([first, addDays(now, 14), addDays(now, 30)])].sort();
};
