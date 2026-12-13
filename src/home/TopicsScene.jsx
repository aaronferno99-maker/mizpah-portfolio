import { useEffect, useMemo, useRef, useState } from 'react';
import CurvedEdge from './CurvedEdge';
import { topicBalls } from './homeData';

const GRAVITY = 0.5;
const BOUNCE = 0.42;

function step(balls, width, height) {
  for (const ball of balls) {
    if (!ball.held) {
      ball.vy += GRAVITY;
      ball.vx *= 0.992;
      ball.vy *= 0.992;
      ball.x += ball.vx;
      ball.y += ball.vy;
    }
    if (ball.x < ball.r) [ball.x, ball.vx] = [ball.r, Math.abs(ball.vx) * BOUNCE];
    if (ball.x > width - ball.r) [ball.x, ball.vx] = [width - ball.r, -Math.abs(ball.vx) * BOUNCE];
    if (ball.y > height - ball.r) {
      ball.y = height - ball.r;
      ball.vy = -Math.abs(ball.vy) * BOUNCE;
      ball.vx *= 0.94;
    }
  }
  for (let pass = 0; pass < 3; pass += 1) {
    for (let i = 0; i < balls.length; i += 1) {
      for (let j = i + 1; j < balls.length; j += 1) {
        const a = balls[i];
        const b = balls[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy) || 0.01;
        const overlap = a.r + b.r + 2 - distance;
        if (overlap <= 0) continue;
        const nx = dx / distance;
        const ny = dy / distance;
        const shareA = a.held ? 0 : b.held ? 1 : 0.5;
        a.x -= nx * overlap * shareA;
        a.y -= ny * overlap * shareA;
        b.x += nx * overlap * (1 - shareA);
        b.y += ny * overlap * (1 - shareA);
        const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (closing < 0) {
          const push = -closing * (pass === 0 ? 0.7 : 0);
          if (!a.held) [a.vx, a.vy] = [a.vx - nx * push, a.vy - ny * push];
          if (!b.held) [b.vx, b.vy] = [b.vx + nx * push, b.vy + ny * push];
        }
      }
    }
    // Neighbours may have pushed a ball through a wall
    for (const ball of balls) {
      ball.x = Math.min(width - ball.r, Math.max(ball.r, ball.x));
      ball.y = Math.min(height - ball.r, ball.y);
    }
  }
}

export default function TopicsScene({ data, still }) {
  const boxRef = useRef(null);
  const nodesRef = useRef([]);
  const ballsRef = useRef([]);
  const [size, setSize] = useState(null);
  const small = size ? size.width < 700 : false;
  const topics = useMemo(() => topicBalls(data, small ? 15 : 26), [data, small]);

  useEffect(() => {
    const box = boxRef.current;
    const observer = new ResizeObserver(() => {
      setSize((prev) =>
        // A phone's address bar changes the height while scrolling; only a new width restarts the balls
        prev?.width === box.clientWidth ? prev : { width: box.clientWidth, height: box.clientHeight }
      );
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!size) return undefined;
    const { width, height } = size;
    // Sized so the balls fill a little under half of the box, whatever the screen
    const unit = Math.sqrt((width * height * 0.44) / (Math.PI * topics.length));
    const balls = topics.map((topic, index) => {
      const scale = { interest: 1.2, course: 0.95, tag: 0.8 }[topic.kind];
      const r = Math.min(unit * scale, width * 0.17, 92);
      return {
        r,
        x: r + ((index * 0.618) % 1) * (width - 2 * r),
        y: -r - index * r * 0.9,
        vx: 0,
        vy: 0,
      };
    });
    ballsRef.current = balls;
    const draw = () =>
      balls.forEach((ball, index) => {
        const node = nodesRef.current[index];
        if (!node) return;
        node.style.width = `${ball.r * 2}px`;
        node.style.height = `${ball.r * 2}px`;
        node.style.fontSize = `${Math.max(9, ball.r * 0.235)}px`;
        node.style.transform = `translate(${ball.x - ball.r}px, ${ball.y - ball.r}px)`;
      });
    draw();
    if (still) {
      for (let i = 0; i < 900; i += 1) step(balls, width, height);
      draw();
      return undefined;
    }
    let frame = 0;
    let before = 0;
    let owed = 0;
    // 60 steps a second whatever the screen's refresh rate, catching up a little after slow frames
    const tick = (now) => {
      owed = Math.min(owed + (now - before) * 0.06, 8);
      before = now;
      for (; owed >= 1; owed -= 1) step(balls, width, height);
      draw();
      frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        cancelAnimationFrame(frame);
        if (!entry.isIntersecting) return;
        before = performance.now();
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.25 }
    );
    observer.observe(boxRef.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [size, still, topics]);

  const grab = (event, index) => {
    const ball = ballsRef.current[index];
    if (!ball || still) return;
    const node = event.currentTarget;
    const box = boxRef.current.getBoundingClientRect();
    node.setPointerCapture(event.pointerId);
    ball.held = true;
    let last = { x: event.clientX, y: event.clientY };
    const move = (e) => {
      ball.vx = (e.clientX - last.x) * 0.8;
      ball.vy = (e.clientY - last.y) * 0.8;
      last = { x: e.clientX, y: e.clientY };
      ball.x = Math.min(box.width - ball.r, Math.max(ball.r, ball.x + ball.vx / 0.8));
      ball.y = Math.min(box.height - ball.r, ball.y + ball.vy / 0.8);
    };
    const release = () => {
      ball.held = false;
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerup', release);
      node.removeEventListener('pointercancel', release);
    };
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerup', release);
    node.addEventListener('pointercancel', release);
  };

  return (
    <section className="topics-scene" aria-labelledby="topics-title">
      <CurvedEdge color="#f6f0df" still={still} />
      <header>
        <h2 id="topics-title">
          The research, <em>in your hands</em>
        </h2>
        <div>
          <ul className="topics-key">
            <li className="is-interest">Research interests</li>
            <li className="is-course">Courses completed</li>
            <li className="is-tag">Where the work appears</li>
          </ul>
          {!still && <p>Drag a ball and throw it.</p>}
        </div>
      </header>
      <ul className="topics-box" ref={boxRef}>
        {topics.map((topic, index) => (
          <li
            key={`${topic.kind}-${topic.label}`}
            ref={(node) => (nodesRef.current[index] = node)}
            className={`topic-ball is-${topic.kind}`}
            onPointerDown={(event) => grab(event, index)}
          >
            {topic.label}
          </li>
        ))}
      </ul>
    </section>
  );
}
