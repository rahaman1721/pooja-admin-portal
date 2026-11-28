import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Defer Vercel Analytics until after initial paint & hydration
if (typeof window !== 'undefined') {
  const loadAnalytics = () => {
    import('@vercel/analytics').then(({ inject }) => inject()).catch(() => {});
  };
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(loadAnalytics, { timeout: 3000 });
  } else {
    setTimeout(loadAnalytics, 2000);
  }
}
