// Levels 1–10 and the 26 units of levels 1–3 (brief section 9).
// Kept free of non-erasable TypeScript so Node scripts can import it directly.
import type { Level, LevelId, Unit } from '../chess/exercise/types';

const LESSONS_PER_UNIT = 5;

function unit(level: LevelId, order: number, practiceThemes: string[] = []): Unit {
  const id = `L${level}-U${String(order).padStart(2, '0')}`;
  return {
    id,
    level,
    order,
    titleKey: `unit.${id}.title`,
    lessonIds: Array.from({ length: LESSONS_PER_UNIT }, (_, i) => `${id}-${String(i + 1).padStart(2, '0')}`),
    practiceThemes,
  };
}

function level(
  id: LevelId,
  chesscomRapid: [number, number | null],
  lichessRapid: [number, number | null],
  puzzleBand: [number, number],
  placementThemes: string[],
  units: Unit[] = [],
): Level {
  return { id, nameKey: `level.${id}.name`, goalKey: `level.${id}.goal`, chesscomRapid, lichessRapid, puzzleBand, placementThemes, units };
}

export const LEVELS: Level[] = [
  level(1, [0, 399], [0, 799], [400, 599], ['mateIn1', 'hangingPiece'], [
    unit(1, 1), unit(1, 2), unit(1, 3), unit(1, 4), unit(1, 5), unit(1, 6), unit(1, 7),
    unit(1, 8, ['hangingPiece']), unit(1, 9), unit(1, 10, ['mateIn1']), unit(1, 11, ['promotion']), unit(1, 12),
  ]),
  level(2, [400, 599], [800, 979], [500, 799], ['mateIn1', 'hangingPiece', 'oneMove'], [
    unit(2, 1), unit(2, 2, ['hangingPiece']), unit(2, 3, ['mateIn1']), unit(2, 4), unit(2, 5),
    unit(2, 6, ['opening']), unit(2, 7),
  ]),
  level(3, [600, 799], [980, 1164], [800, 1199], ['fork', 'pin', 'skewer', 'discoveredAttack', 'mateIn2'], [
    unit(3, 1, ['fork']), unit(3, 2, ['pin']), unit(3, 3, ['skewer']), unit(3, 4, ['discoveredAttack']),
    unit(3, 5, ['doubleCheck']), unit(3, 6, ['mateIn2']), unit(3, 7),
  ]),
  level(4, [800, 999], [1165, 1351], [1200, 1449], ['backRankMate', 'deflection', 'attraction', 'capturingDefender', 'pawnEndgame']),
  level(5, [1000, 1199], [1352, 1517], [1450, 1699], ['rookEndgame', 'advantage', 'middlegame']),
  level(6, [1200, 1399], [1518, 1658], [1700, 1899], ['sacrifice', 'kingsideAttack', 'long']),
  level(7, [1400, 1599], [1659, 1792], [1900, 2099], ['quietMove', 'defensiveMove', 'queenEndgame']),
  level(8, [1600, 1799], [1793, 1937], [2100, 2299], ['sacrifice', 'veryLong', 'endgame']),
  level(9, [1800, 1999], [1938, 2099], [2300, 2499], ['veryLong', 'crushing']),
  level(10, [2000, null], [2100, null], [2500, 3500], ['veryLong']),
];

export const ALL_UNITS: Unit[] = LEVELS.flatMap((l) => l.units);

/** The highest level that has lessons so far. A player rated above it starts guided learning here. */
export const MAX_GUIDED_LEVEL = Math.max(...LEVELS.filter((l) => l.units.length > 0).map((l) => l.id));

export function findUnit(unitId: string): Unit | undefined {
  return ALL_UNITS.find((u) => u.id === unitId);
}
