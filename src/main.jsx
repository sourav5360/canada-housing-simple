import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Register lightweight PWA Service Worker for instant mobile loads & offline support
if ('serviceWorker' in navigator) {
  // When a new deploy's service worker takes over, reload once so visitors
  // are not left on a stale cached bundle. Guarded to avoid reload loops
  // and to skip the very first install (no previous controller).
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    window.location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => registration.update())
      .catch(() => {
        // Non-fatal: app still works normally without SW
      });
  });
}
