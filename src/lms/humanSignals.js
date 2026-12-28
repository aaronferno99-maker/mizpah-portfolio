// Watches how the visitor moves, to tell a person from a form-filling program without a puzzle.
// Only movement is looked at, and only in this browser: which keys were pressed is never read, and
// nothing is stored or sent.

const MIN_MOVES = 5;
const MIN_DISTANCE = 40; // pixels

// A hand speeds up and slows down. A script jumps straight to the button or moves in equal steps.
export function looksHandMoved(points) {
  const steps = [];
  for (let i = 1; i < points.length; i += 1) {
    const step = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    if (step > 0) steps.push(step);
  }
  if (steps.length < MIN_MOVES) return false;
  const distance = steps.reduce((sum, step) => sum + step, 0);
  if (distance < MIN_DISTANCE) return false;
  // Compared with the middle step, so that one jump does not make an even path look natural
  const middle = [...steps].sort((a, b) => a - b)[Math.floor(steps.length / 2)];
  const uneven = steps.filter((step) => Math.abs(step - middle) > middle * 0.15).length;
  return uneven / steps.length > 0.3;
}

// Browsers driven by automation tools say so themselves
export function isAutomatedBrowser() {
  return navigator.webdriver === true;
}

// Calls onHuman once, at the first sign of a person: a natural mouse movement, a touch or a key
// press. Phones have no mouse and some people use only the keyboard, so any one of them is enough.
// Returns a function that stops watching.
export function watchForHuman(onHuman) {
  const controller = new AbortController();
  const options = { capture: true, passive: true, signal: controller.signal };
  let points = [];

  const found = () => {
    controller.abort();
    onHuman();
  };
  window.addEventListener(
    'pointermove',
    (event) => {
      // Events made up by a script are not trusted by the browser
      if (!event.isTrusted || event.pointerType !== 'mouse') return;
      points = [...points.slice(-39), { x: event.clientX, y: event.clientY }];
      if (looksHandMoved(points)) found();
    },
    options
  );
  window.addEventListener(
    'pointerdown',
    (event) => {
      if (event.isTrusted && event.pointerType !== 'mouse') found();
    },
    options
  );
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.isTrusted) found();
    },
    options
  );
  return () => controller.abort();
}
