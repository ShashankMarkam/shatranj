import { TIME_CONTROLS } from '../live/game';

/** The four quick time controls, as places in TIME_CONTROLS: 3+2, 5+3, 10+0, 15+10. */
export const QUICK = [1, 2, 3, 4];
export const tcLabel = (i: number) => `${TIME_CONTROLS[i].base / 60}+${TIME_CONTROLS[i].inc}`;
