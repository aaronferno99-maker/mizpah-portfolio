import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Another website must not show this site inside a hidden frame, where it could trick a signed-in
// professor into clicking edit or delete buttons. GitHub Pages cannot send the header that blocks
// this, so the page checks for itself and shows only a link when it is framed by another site.
function framedByAnotherSite() {
  if (window.top === window.self) return false;
  try {
    return window.top.location.origin !== window.location.origin;
  } catch {
    return true;
  }
}

const root = createRoot(document.getElementById('root'));
if (framedByAnotherSite()) {
  root.render(
    <p style={{ padding: 24, fontFamily: 'sans-serif' }}>
      <a href={window.location.href} target="_top" rel="noopener">
        Open Mizpah R&apos;s website
      </a>
    </p>
  );
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
