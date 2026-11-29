import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/manrope';
import '@fontsource-variable/source-code-pro';
import './styles/index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
