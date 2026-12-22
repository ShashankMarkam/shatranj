/** The main tabs. Pages inside them can be opened from more than one tab, so "back" means the tab you came from. */
const TABS = new Set(['/', '/learn', '/train', '/play', '/analyze', '/me', '/me?tab=settings']);
let lastTab = '';

export const noteTab = (url: string): void => { lastTab = url; };

/** Where a back arrow goes: the tab you came from, or `to` when it is an inner page or the app was opened right here.
 *  Not history.back(): some pages reach their parent with a link, and stepping back would open the child again. */
export const backTarget = (to: string): string => (lastTab && TABS.has(to) ? lastTab : to);
