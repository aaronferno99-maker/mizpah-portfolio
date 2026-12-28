import { useEffect, useRef, useState } from 'react';
import './studentGuard.css';

// Keeps students from copying portal content, and discourages screenshots. A web page cannot see or
// stop most captures (phone buttons, recorders, another camera), so every screen also carries the
// student's name and email.

// data-no-copy: a box that the portal fills with study text
const isTyping = (target) =>
  Boolean(target?.closest?.('input, textarea, [contenteditable="true"]')) && !target.closest('[data-no-copy]');
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

function escapeXml(text) {
  return text.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

// One small, faint line in a staggered pattern: easy to read past, but it shows up in a picture once
// the contrast is raised.
function watermarkImage(name, email) {
  const day = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const line = escapeXml(`${name} · ${email} · ${day}`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="320">
    <g fill="#808080" fill-opacity="0.09" font-family="Inter, system-ui, sans-serif" font-size="11" text-anchor="middle">
      <text x="190" y="80" transform="rotate(-12 190 80)">${line}</text>
      <text x="570" y="240" transform="rotate(-12 570 240)">${line}</text>
    </g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// The shortcuts that take a screenshot or start a recording. The system keeps the last key of
// Win+Shift+S and Cmd+Shift+3/4/5 to itself, so the first two keys have to be enough.
function isCaptureShortcut(e) {
  if (e.key === 'PrintScreen') return true;
  if (!e.metaKey) return false;
  return e.shiftKey || (!isMac() && (e.code === 'KeyG' || (e.altKey && e.code === 'KeyR')));
}

/** hideWhenAway: cover the page while the student is in another window or app. */
export default function StudentGuard({ name = '', email = '', hideWhenAway = true }) {
  const dialogRef = useRef(null);
  const modeRef = useRef(null);
  const [mode, setMode] = useState(null); // null | 'away' | 'warning'
  const hideWhenAwayRef = useRef(hideWhenAway);
  hideWhenAwayRef.current = hideWhenAway;

  const uncover = () => {
    modeRef.current = null;
    setMode(null);
    if (dialogRef.current?.open) dialogRef.current.close();
  };

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('student-guard');
    root.style.setProperty('--student-watermark', watermarkImage(name, email));
    return () => {
      root.classList.remove('student-guard');
      root.style.removeProperty('--student-watermark');
    };
  }, [name, email]);

  useEffect(() => {
    // Opened straight away, not after a render: a capture can follow the key press at once
    const cover = (next) => {
      if (modeRef.current === 'warning') return;
      modeRef.current = next;
      setMode(next);
      const dialog = dialogRef.current;
      if (dialog && !dialog.open) dialog.showModal();
    };
    const back = () => {
      if (modeRef.current === 'away') uncover();
    };

    const blockUnlessTyping = (e) => {
      if (!isTyping(e.target)) e.preventDefault();
    };
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && ['s', 'p'].includes(e.key.toLowerCase())) {
        e.preventDefault();
      } else if (isCaptureShortcut(e)) {
        cover('warning');
      } else if (e.key === 'Meta' && !isMac()) {
        cover('away');
      }
    };
    const onKeyUp = (e) => {
      if (e.key === 'PrintScreen') {
        cover('warning');
        // The picture is already on the clipboard, so put something else there
        navigator.clipboard?.writeText('Screenshots are not allowed in the Student Portal.').catch(() => {});
      } else if (e.key === 'Meta') {
        back();
      }
    };
    // Buttons and boxes also send blur and focus; only the window's own ones count here
    const onFocus = (e) => {
      if (e.target === window) back();
    };
    const onBlur = (e) => {
      if (e.target !== window) return;
      // Clicking into an embedded player also blurs the window, but the page keeps the focus
      if (hideWhenAwayRef.current && !document.hasFocus()) cover('away');
    };
    const onVisibility = () => {
      if (!document.hidden) back();
      else if (hideWhenAwayRef.current) cover('away');
    };

    const listeners = [
      [document, 'copy', blockUnlessTyping],
      [document, 'cut', blockUnlessTyping],
      [document, 'contextmenu', blockUnlessTyping],
      [document, 'dragstart', blockUnlessTyping],
      [window, 'keydown', onKeyDown],
      [window, 'keyup', onKeyUp],
      [window, 'blur', onBlur],
      [window, 'focus', onFocus],
      [document, 'visibilitychange', onVisibility],
    ];
    listeners.forEach(([target, type, fn]) => target.addEventListener(type, fn, true));
    return () => listeners.forEach(([target, type, fn]) => target.removeEventListener(type, fn, true));
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="guard-dialog"
      aria-labelledby="guard-title"
      onCancel={(e) => {
        e.preventDefault();
        uncover();
      }}
    >
      {mode === 'warning' ? (
        <>
          <h2 id="guard-title">Screenshots and recording are not allowed</h2>
          <p>
            The quizzes and notes here are for your own study. Every page carries your name and email, so a shared
            picture can be traced to you.
          </p>
          <p>If you pressed those keys by mistake, just continue.</p>
          <button type="button" onClick={uncover}>
            I understand
          </button>
        </>
      ) : (
        <>
          <h2 id="guard-title">Hidden while you are away</h2>
          <p>Come back to this window to carry on. A quiz timer keeps running.</p>
          <button type="button" onClick={uncover}>
            Continue
          </button>
        </>
      )}
    </dialog>
  );
}
