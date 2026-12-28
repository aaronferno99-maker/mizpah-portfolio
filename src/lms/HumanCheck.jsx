import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { isAutomatedBrowser, watchForHuman } from './humanSignals';
import { mountTurnstile, turnstileOn } from './turnstile';

const MOVEMENT_WAIT = 6000;
const TOKEN_WAIT = 10000;

// Resolves true as soon as `isReady` does, or false after `ms`
function waitUntil(isReady, ms) {
  return new Promise((resolve) => {
    const start = Date.now();
    const look = () => {
      if (isReady()) resolve(true);
      else if (Date.now() - start >= ms) resolve(false);
      else setTimeout(look, 100);
    };
    look();
  });
}

// "Are you human?" without pictures or puzzles. Put it in a form with a ref, and before sending
// the form call `await ref.current.pass()`. It returns the token to send along, if there is one,
// and throws a message to show when the visitor is a program.
export default function HumanCheck({ ref }) {
  const [human, setHuman] = useState(false);
  const [verified, setVerified] = useState(!turnstileOn);
  const [asking, setAsking] = useState(false);
  const humanRef = useRef(false);
  const tokenRef = useRef(null);
  const widgetRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(
    () =>
      watchForHuman(() => {
        humanRef.current = true;
        setHuman(true);
      }),
    []
  );

  useEffect(() => {
    if (!turnstileOn) return undefined;
    const widget = mountTurnstile(containerRef.current, (token) => {
      tokenRef.current = token;
      if (token) setVerified(true);
    });
    widgetRef.current = widget;
    return () => widget.remove();
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      async pass() {
        if (isAutomatedBrowser()) {
          throw new Error('This looks like an automated browser. Please use a normal browser.');
        }
        if (!humanRef.current) {
          setAsking(true);
          // Someone using a voice or switch control may show no movement at all, so a visitor who
          // is not recognised is slowed down, never locked out
          await waitUntil(() => humanRef.current, MOVEMENT_WAIT);
          humanRef.current = true;
          setHuman(true);
          setAsking(false);
        }
        if (!turnstileOn) return undefined;
        await waitUntil(() => tokenRef.current, TOKEN_WAIT);
        const token = tokenRef.current;
        if (!token) return undefined;
        // A token works once, so get the next one ready in case the password was wrong
        tokenRef.current = null;
        widgetRef.current.reset();
        return token;
      },
    }),
    []
  );

  const passed = human && verified;
  let text = 'Human check: move your mouse or touch the screen';
  if (passed) text = 'Human check passed';
  else if (human) text = 'Checking that you are human…';
  else if (asking) text = 'Please move your mouse or touch the screen…';

  return (
    <div>
      <p role="status" className="flex items-center gap-2 text-sm font-semibold">
        <ShieldCheck
          className="h-4 w-4 shrink-0"
          style={{ opacity: passed ? 1 : 0.5 }}
          aria-hidden="true"
        />
        <span>{text}</span>
      </p>
      {turnstileOn && <div ref={containerRef} className="mt-2" />}
    </div>
  );
}
