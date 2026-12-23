import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Sheet } from './Sheet';
import { PieceSwatches, PlayToggles, ThemeSwatches } from './GameOptions';

/** The settings that matter mid-game, without leaving the board. */
export function GameSettingsSheet({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Sheet title={t('gp.title')} onClose={onClose}>
      <PlayToggles />
      <ThemeSwatches />
      <PieceSwatches />
    </Sheet>
  );
}

/** A button that opens them. `as` draws it like the buttons around it. */
export function useGameSettings() {
  const [open, setOpen] = useState(false);
  return { open: () => setOpen(true), sheet: open ? <GameSettingsSheet onClose={() => setOpen(false)} /> : null };
}
