import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import DashboardScreen from './phase4/DashboardScreen';
import FutureScreens from './phase4/FutureScreens';
import './shared/app.css';
import './phase4/phase4.css';

// Phase 4: /#dashboard يفتح لوحة المراقبة، و/#future يفتح تصاميم الأعمال المستقبلية
function Root() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const home = () => { window.location.hash = ''; };
  if (hash === '#dashboard') return <DashboardScreen onBack={home} />;
  if (hash.startsWith('#future')) return <FutureScreens only={hash.split('/')[1]} />;
  return <App />;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
