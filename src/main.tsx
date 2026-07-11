import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Suppress and handle benign HMR/WebSocket closed errors in the preview environment
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const message = event.reason?.message || '';
    const reasonStr = event.reason?.toString() || '';
    if (
      message.toLowerCase().includes('websocket') ||
      reasonStr.toLowerCase().includes('websocket') ||
      message.toLowerCase().includes('vite') ||
      reasonStr.toLowerCase().includes('vite')
    ) {
      event.preventDefault();
      event.stopPropagation();
    }
  });

  window.addEventListener('error', (event) => {
    const message = event.message || '';
    const errorMsg = event.error?.message || '';
    if (
      message.toLowerCase().includes('websocket') ||
      errorMsg.toLowerCase().includes('websocket') ||
      message.toLowerCase().includes('vite') ||
      errorMsg.toLowerCase().includes('vite')
    ) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

