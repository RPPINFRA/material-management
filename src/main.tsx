import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { UpdateNotice } from './components/UpdateNotice';
import './index.css';

async function start() {
  let extra: ReactNode = <UpdateNotice />;
  // Only "npm run demo" uses this mode. The normal build leaves this part out.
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
      <App />
      {extra}
    </StrictMode>,
  );
}

void start();
