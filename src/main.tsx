import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import { saveUtmFromUrl } from './lib/utm';
import './index.css';
import { MotionConfig } from 'motion/react';

// antes de qualquer redirecionamento, que apagaria os parâmetros
saveUtmFromUrl(window.location.search);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </MotionConfig>
  </StrictMode>,
);
