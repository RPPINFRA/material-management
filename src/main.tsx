import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { UpdateNotice } from './components/UpdateNotice';
import './index.css';
import { startTheme } from './theme';

async function start() {
  startTheme();
  let extra: ReactNode = <UpdateNotice />;
  if (import.meta.env.MODE === 'demo') {
    const [{ startDemo }, { DemoBar }] = await Promise.all([
      import('./demo/startDemo'),
      import('./demo/DemoBar'),
    ]);
    await startDemo();
    extra = <DemoBar />;
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      {extra}
      <App />
    </StrictMode>,
  );
}

void start();
