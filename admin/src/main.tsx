import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import '../../src/styles/fonts.css';
import '../../src/styles/tokens.css';
import '../../src/styles/global.css';
import '../../src/styles/screens.css';
import '../../src/styles/v2.css';
import '../../src/styles/canvas.css';
import './admin.css';
import './liquid.css';
import { i18nReady } from '../../src/i18n';
import { SketchDefs } from '../../src/app/Icon';
import Admin from './Admin';

void i18nReady.then(() => createRoot(document.getElementById('root')!).render(<StrictMode><SketchDefs /><BrowserRouter><Admin /></BrowserRouter></StrictMode>));
