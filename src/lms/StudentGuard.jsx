import { useEffect, useRef, useState } from 'react';
import './studentGuard.css';

// Keeps students from copying portal content, and discourages screenshots. An attempt covers the page
// with a warning that carries the student's name and email; pages stay unmarked otherwise. A web page
// cannot see most captures (phone buttons, recorders, another camera).

// data-no-copy: a box that the portal fills with study text
const isTyping = (target) =>
  Boolean(target?.closest?.('input, textarea, [contenteditable="true"]')) && !target.closest('[data-no-copy]');
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

function escapeXml(text) {
  return text.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

// The student's details in a staggered pattern, for the dark cover behind the warning
function watermarkImage(name, email) {
  const day = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const line = escapeXml(`${name} · ${email} · ${day}`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="220">
    <g fill="#ffffff" fill-opacity="0.22" font-family="Inter, system-ui, sans-serif" font-size="13" text-anchor="middle">
      <text x="190" y="55" transform="rotate(-12 190 55)">${line}</text>
      <text x="570" y="165" transform="rotate(-12 570 165)">${line}</text>
    </g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const WARNING_TITLES = {
  copy: 'Copying is not allowed',
  capture: 'Screenshots and recording are not allowed',
};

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
  const [mode, setMode] = useState(null); // null | 'away' | 'copy' | 'capture'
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
    return () => root.classList.remove('student-guard');
  }, []);

  useEffect(() => {
    dialogRef.current?.style.setProperty('--student-watermark', watermarkImage(name, email));
  }, [name, email]);

  useEffect(() => {
    // Opened straight away, not after a render: a capture can follow the key press at once
    const cover = (next) => {
      if (modeRef.current && modeRef.current !== 'away') return;
      modeRef.current = next;
      setMode(next);
      const dialog = dialogRef.current;
      if (!dialog) return;
      dialog.classList.toggle('is-warning', next !== 'away');
      if (!dialog.open) dialog.showModal();
    };
    const back = () => {
      if (modeRef.current === 'away') uncover();
    };

    const blockUnlessTyping = (e) => {
      if (!isTyping(e.target)) e.preventDefault();
    };
    const onCopy = (e) => {
      if (isTyping(e.target)) return;
      e.preventDefault();
      cover('copy');
    };
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && ['s', 'p'].includes(e.key.toLowerCase())) {
        e.preventDefault();
        cover('copy');
      } else if (isCaptureShortcut(e)) {
        cover('capture');
      } else if (e.key === 'Meta' && !isMac()) {
        cover('away');
      }
    };
    const onKeyUp = (e) => {
      if (e.key === 'PrintScreen') {
        cover('capture');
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
      [document, 'copy', onCopy],
      [document, 'cut', onCopy],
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
      {WARNING_TITLES[mode] ? (
        <>
          <h2 id="guard-title">{WARNING_TITLES[mode]}</h2>
          <p>
            The quizzes and notes here are for your own study. You are signed in as {name} ({email}).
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
