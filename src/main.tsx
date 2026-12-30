import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/global.css';
import './styles/board.css';
import './styles/screens.css';
import './styles/v2.css';
import './styles/canvas.css';
import './styles/apple.css';
import './styles/glass.css';
import './styles/liquid.css';
import { startGlass } from './ui/glass';
import { startSwipe } from './ui/swipe';
import { i18nReady } from './i18n';
import { router } from './app/router';
import { SketchDefs } from './app/Icon';
import { applyTheme } from './app/theme';
import { Splash } from './ui/Splash';
import { StampToast } from './stamps/StampToast';
import { startAutoSync } from './sync/account';
import { PrefsEffects } from './prefs/prefs';
import { registerSW } from 'virtual:pwa-register';
import './app/install';
import { checkOnReturn, UpdateToast, watchForUpdates } from './app/update';
import { Tooltips } from './ui/Tooltips';
import { repairStartLevel } from './rating/self';
import { checkStamps } from './stamps/award';
import { track } from './analytics/track';
import { liftBootScreen } from './app/boot';
import { db } from './progress/db';

applyTheme();
startGlass();
startSwipe();
void repairStartLevel().catch(() => undefined);
// stamps added in an update, for things already done; after the first screen is up
setTimeout(() => void checkStamps(), 4000);
void track('app_open');
startAutoSync();
registerSW({ immediate: true, onRegisteredSW: (_url, registration) => { if (registration) checkOnReturn(registration); } });
watchForUpdates();

void i18nReady.then(() => {
  const root = document.getElementById('root')!;
  createRoot(root).render(
    <StrictMode>
      <SketchDefs />
      <RouterProvider router={router} />
      <PrefsEffects />
      <Tooltips />
      <UpdateToast />
      <StampToast />
      <Splash />
    </StrictMode>,
  );
  liftBootScreen(root, Promise.all([db.settings.get('main'), document.fonts.ready]));
});
