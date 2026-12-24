/** The ticks behind the wheel. They turn with it, round the same centre as the ranks. */
const TICKS = Array.from({ length: 61 }, (_, i) => (i - 30) * 3);

export function LevelDial({ turn }: { turn: number }) {
  return (
    <svg className="lv-dial" width="1" height="1" aria-hidden="true">
      <g style={{ transform: `rotate(${turn}deg)` }}>
        {TICKS.map((a) => <line key={a} y1={-396} y2={a % 15 === 0 ? -412 : -403} transform={`rotate(${a})`} />)}
      </g>
    </svg>
  );
}
