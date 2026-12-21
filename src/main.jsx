import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { useSettings } from './settings.js';
import './fonts/font.css';
import './shadcn.css';
import './index.css';

// set before the first paint, so nothing renders in the wrong theme
document.documentElement.dataset.theme = useSettings.getState().appTheme;

ReactDOM.createRoot(document.getElementById('root')).render(<App />);

// PWA: register the service worker when served over http(s) (not file://).
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
