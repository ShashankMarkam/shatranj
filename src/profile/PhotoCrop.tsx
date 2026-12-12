import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Sheet } from '../ui/Sheet';

const VIEW = 240; // size on screen, in CSS pixels
const PX = 480; // size of the canvas behind it, for sharpness
const OUT = 160; // saved photo: small, so it stays about 10 KB in storage and sync

interface Pos { x: number; y: number }

/** Draw the photo into a square canvas. `pos` is the pan in on-screen pixels; the photo always covers the square. */
function draw(c: HTMLCanvasElement, bmp: ImageBitmap, size: number, zoom: number, pos: Pos, rot: number) {
  const ctx = c.getContext('2d')!;
  const turned = rot % 2 === 1;
  const w = turned ? bmp.height : bmp.width;
  const h = turned ? bmp.width : bmp.height;
  const k = Math.max(size / w, size / h) * zoom;
  const s = size / VIEW;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2 + pos.x * s, size / 2 + pos.y * s);
  ctx.rotate((rot * Math.PI) / 2);
  ctx.scale(k, k);
  ctx.drawImage(bmp, -bmp.width / 2, -bmp.height / 2);
  ctx.restore();
}

/** How far the photo may be moved before an edge of the square would show. */
function limit(bmp: ImageBitmap, zoom: number, rot: number): Pos {
  const turned = rot % 2 === 1;
  const w = turned ? bmp.height : bmp.width;
  const h = turned ? bmp.width : bmp.height;
  const k = Math.max(VIEW / w, VIEW / h) * zoom;
  return { x: Math.max(0, (w * k - VIEW) / 2), y: Math.max(0, (h * k - VIEW) / 2) };
}

/** Crop a picked photo: drag to move, slider to zoom, button to turn. Calls onDone with a small round-ready JPEG. */
export function PhotoCrop({ file, onDone, onCancel }: { file: File; onDone: (dataUrl: string) => void; onCancel: () => void }) {
  const { t } = useTranslation();
  const [bmp, setBmp] = useState<ImageBitmap | null>(null);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  const [pos, setPos] = useState<Pos>({ x: 0, y: 0 });
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number; start: Pos } | null>(null);

  useEffect(() => {
    let live = true;
    createImageBitmap(file).then((b) => (live ? setBmp(b) : b.close())).catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [file]);
  useEffect(() => () => bmp?.close(), [bmp]);
  useEffect(() => { if (bmp && canvas.current) draw(canvas.current, bmp, PX, zoom, pos, rot); }, [bmp, zoom, pos, rot]);

  const clamp = (p: Pos, z = zoom, r = rot): Pos => {
    if (!bmp) return p;
    const m = limit(bmp, z, r);
    return { x: Math.min(m.x, Math.max(-m.x, p.x)), y: Math.min(m.y, Math.max(-m.y, p.y)) };
  };

  function save() {
    if (!bmp) return;
    const c = document.createElement('canvas');
    c.width = c.height = OUT;
    draw(c, bmp, OUT, zoom, pos, rot);
    onDone(c.toDataURL('image/jpeg', 0.8));
  }

  return (
    <Sheet title={t('crop.title')} onClose={onCancel}>
      {failed ? (
        <p role="alert" className="error">{t('profile.errPhoto')}</p>
      ) : (
        <>
          <div className="crop-frame">
            <canvas
              ref={canvas} width={PX} height={PX} className="crop-canvas" tabIndex={0} aria-label={t('crop.hint')}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, start: pos }; }}
              onPointerMove={(e) => { const d = drag.current; if (d) setPos(clamp({ x: d.start.x + e.clientX - d.x, y: d.start.y + e.clientY - d.y })); }}
              onPointerUp={() => { drag.current = null; }}
              onKeyDown={(e) => {
                const step = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
                if (step) { e.preventDefault(); setPos(clamp({ x: pos.x + step[0], y: pos.y + step[1] })); }
              }}
            />
            <span className="crop-ring" aria-hidden="true" />
          </div>
          <p className="muted small center">{t('crop.hint')}</p>
          <label className="field">
            <span className="field-label">{t('crop.zoom')}</span>
            <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => { const z = Number(e.target.value); setZoom(z); setPos(clamp(pos, z)); }} />
          </label>
          <div className="row-gap">
            <button type="button" className="btn secondary compact" onClick={() => { const r = (rot + 1) % 4; setRot(r); setPos(clamp({ x: 0, y: 0 }, zoom, r)); }}>{t('crop.rotate')}</button>
            <button type="button" className="btn secondary compact" onClick={onCancel}>{t('common.cancel')}</button>
            <button type="button" className="btn compact" disabled={!bmp} onClick={save}>{t('crop.use')}</button>
          </div>
        </>
      )}
    </Sheet>
  );
}
