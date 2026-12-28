// Cloudflare Turnstile: the part of the human check that a server verifies, so it also stops
// programs that skip this page. It needs a site key in supabaseConfig.js; without one it is off.
import { TURNSTILE_SITE_KEY } from '../supabaseConfig';

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

export const turnstileOn = Boolean(TURNSTILE_SITE_KEY);

let loading;

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = () => resolve(window.turnstile);
      script.onerror = () => {
        // Let the next form that opens try again
        loading = undefined;
        script.remove();
        reject(new Error('Turnstile did not load'));
      };
      document.head.append(script);
    });
  }
  return loading;
}

// Shows the widget in `container` and calls onToken with each new token, or with null when the
// last one ran out or failed. Returns { reset, remove }.
export function mountTurnstile(container, onToken) {
  let api;
  let widgetId;
  let removed = false;
  loadTurnstile()
    .then((turnstile) => {
      if (removed) return;
      api = turnstile;
      widgetId = api.render(container, {
        sitekey: TURNSTILE_SITE_KEY,
        size: 'flexible',
        theme: 'light',
        callback: onToken,
        'expired-callback': () => onToken(null),
        'error-callback': () => {
          onToken(null);
          return true; // Handled; the widget retries by itself
        },
      });
    })
    .catch(() => {
      // Blocked or offline: the server decides whether signing in needs the token
    });
  return {
    reset: () => widgetId !== undefined && api.reset(widgetId),
    remove: () => {
      removed = true;
      if (widgetId !== undefined) api.remove(widgetId);
    },
  };
}
