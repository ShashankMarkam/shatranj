import { Fragment, useEffect, useId, useMemo } from 'react';
import { colourSquares, setSquareColours, SQUARE_RE } from '../chess/squareColours';
import { usePrefs } from '../prefs/prefs';

/**
 * A line of lesson text. When "colour the squares" is on (Me > Board), each square it names, like e4 or d6, is written
 * in its own colour and the same square is tinted on the board. The tap-for-meaning words were removed: they broke the layout.
 */
export function Explained({ text }: { text: string }) {
  const id = useId();
  const { squareColours } = usePrefs();
  const colours = useMemo(() => (squareColours ? colourSquares(text) : {}), [text, squareColours]);
  useEffect(() => {
    setSquareColours(id, colours);
    return () => setSquareColours(id, null);
  }, [id, colours]);
  if (!Object.keys(colours).length) return <>{text}</>;
  return (
    <>
      {text.split(new RegExp(SQUARE_RE.source, 'g')).map((part, i) =>
        i % 2 === 1 && colours[part]
          ? <b key={i} className="sq-name" style={{ color: colours[part], ['--sq' as string]: colours[part] }}>{part}</b>
          : <Fragment key={i}>{part}</Fragment>)}
    </>
  );
}
