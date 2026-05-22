import React from 'react';
import ReactDOM from 'react-dom/client';
import { BootSystem } from './Boot';
import './styles/global.css';
import './styles/components.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BootSystem />
  </React.StrictMode>
);
