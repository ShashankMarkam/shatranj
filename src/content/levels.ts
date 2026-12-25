// Levels 1 to 10 and their units.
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
  level(4, [800, 999], [1165, 1351], [1200, 1449], ['backRankMate', 'deflection', 'attraction', 'capturingDefender', 'pawnEndgame'], [
    unit(4, 1, ['backRankMate']), unit(4, 2, ['capturingDefender']), unit(4, 3, ['deflection']),
    unit(4, 4, ['attraction']), unit(4, 5, ['trappedPiece']), unit(4, 6, ['pawnEndgame']),
  ]),
  level(5, [1000, 1199], [1352, 1517], [1450, 1699], ['rookEndgame', 'advantage', 'middlegame'], [
    unit(5, 1, ['intermezzo']), unit(5, 2, ['clearance']), unit(5, 3, ['exposedKing']),
    unit(5, 4, ['defensiveMove']), unit(5, 5, ['rookEndgame']), unit(5, 6, ['bishopEndgame', 'knightEndgame']),
  ]),
  level(6, [1200, 1399], [1518, 1658], [1700, 1899], ['sacrifice', 'kingsideAttack', 'long'], [
    unit(6, 1, ['sacrifice']), unit(6, 2, ['kingsideAttack']), unit(6, 3, ['interference']),
    unit(6, 4, ['xRayAttack']), unit(6, 5, ['advancedPawn', 'promotion']), unit(6, 6, ['queenEndgame']),
  ]),
  level(7, [1400, 1599], [1659, 1792], [1900, 2099], ['quietMove', 'defensiveMove', 'queenEndgame'], [
    unit(7, 1, ['quietMove']), unit(7, 2, ['veryLong']), unit(7, 3, ['zugzwang']),
    unit(7, 4, ['queensideAttack']), unit(7, 5, ['queenRookEndgame']), unit(7, 6, ['crushing']),
  ]),
  level(8, [1600, 1799], [1793, 1937], [2100, 2299], ['sacrifice', 'veryLong', 'endgame'], [
    unit(8, 1, ['mateIn3']), unit(8, 2, ['discoveredCheck']), unit(8, 3, ['long']),
    unit(8, 4, ['deflection', 'attraction']), unit(8, 5, ['defensiveMove', 'quietMove']), unit(8, 6, ['rookEndgame']),
  ]),
  level(9, [1800, 1999], [1938, 2099], [2300, 2499], ['veryLong', 'crushing'], [
    unit(9, 1, ['middlegame']), unit(9, 2, ['mateIn4']), unit(9, 3, ['sacrifice']),
    unit(9, 4, ['intermezzo', 'interference']), unit(9, 5, ['pawnEndgame']), unit(9, 6, ['bishopEndgame', 'knightEndgame']),
  ]),
  level(10, [2000, null], [2100, null], [2500, 3500], ['veryLong'], [
    unit(10, 1, ['veryLong']), unit(10, 2, ['kingsideAttack', 'exposedKing']), unit(10, 3, ['quietMove', 'zugzwang']),
    unit(10, 4, ['xRayAttack', 'clearance']), unit(10, 5, ['queenEndgame', 'queenRookEndgame']), unit(10, 6, ['crushing', 'advantage']),
  ]),
];

export const ALL_UNITS: Unit[] = LEVELS.flatMap((l) => l.units);

export function findUnit(unitId: string): Unit | undefined {
  return ALL_UNITS.find((u) => u.id === unitId);
}
