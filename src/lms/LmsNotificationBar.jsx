import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CheckCheck, Pause, Play, Send, X } from 'lucide-react';

export function LmsNotificationDrawer({
  open,
  notifications,
  isInstructor,
  onClose,
  onMarkAllRead,
  onDismiss,
  onSendBroadcast,
  onOpen,
}) {
  const [broadcastText, setBroadcastText] = useState('');

  if (!open) return null;

  const handlePost = (e) => {
    e.preventDefault();
    if (!broadcastText.trim()) return;
    onSendBroadcast(broadcastText.trim());
    setBroadcastText('');
  };

  return (
    <motion.div
      role="region"
      aria-label="Notifications panel"
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
      className="clay-card fixed inset-x-3 top-32 z-50 max-h-[calc(100dvh-9rem)] overflow-y-auto p-4 sm:absolute sm:inset-x-auto sm:right-0 sm:top-14 sm:z-40 sm:max-h-none sm:w-[24rem] sm:overflow-visible sm:p-5"
    >
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-violet-100">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-violet-700" aria-hidden="true" />
          <h3 className="text-sm font-extrabold text-indigo-950">Notifications</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-bold text-violet-700 hover:bg-violet-100 cursor-pointer"
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Mark read
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="rounded-full p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {isInstructor && (
        <form onSubmit={handlePost} className="mt-3 flex gap-2">
          <label htmlFor="notif-broadcast" className="visually-hidden">
            Post announcement to notification bar
          </label>
          <input
            id="notif-broadcast"
            type="text"
            value={broadcastText}
            onChange={(e) => setBroadcastText(e.target.value)}
            placeholder="Post a notice to students"
            className="clay-input min-h-10! py-1.5! text-xs!"
          />
          <button
            type="submit"
            aria-label="Send notification"
            className="clay-pill-purple flex h-10 w-10 shrink-0 items-center justify-center cursor-pointer"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      )}

      <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto" role="list">
        <AnimatePresence initial={false}>
          {notifications.length === 0 ? (
            <li className="py-6 text-center text-xs text-slate-500">You are up to date</li>
          ) : (
            notifications.map((n) => (
              <motion.li
                key={n.id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className={`flex items-start justify-between gap-2 rounded-2xl p-3 text-xs ${
                  n.unread ? 'bg-violet-50 border border-violet-200' : 'bg-slate-50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onOpen?.(n)}
                  className="min-w-0 flex-1 rounded-xl text-start hover:bg-white/60 cursor-pointer"
                >
                  <p className="font-extrabold text-indigo-950">{n.title}</p>
                  <p className="mt-0.5 text-slate-600">{n.message}</p>
                  <span className="mt-1 inline-block text-[10px] font-semibold text-violet-600">
                    {n.time}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onDismiss(n.id)}
                  aria-label={`Dismiss notification ${n.title}`}
                  className="shrink-0 rounded-full p-1 text-slate-400 hover:bg-white hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </motion.li>
            ))
          )}
        </AnimatePresence>
      </ul>
    </motion.div>
  );
}

export default function LmsNotificationBar({ notifications, onOpenDrawer, onOpenItem }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const items = notifications.length > 0
    ? notifications
    : [
        {
          id: 'default',
          title: 'LMS Live',
          message: 'All quizzes, video lectures, PPT decks & materials are up to date.',
          time: 'Now',
        },
      ];

  const activeIndex = index % items.length;
  const current = items[activeIndex];

  useEffect(() => {
    if (paused || items.length <= 1) return undefined;
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, 4500);
    return () => clearInterval(id);
  }, [paused, items.length]);

  return (
    <section
      aria-label="Latest notice"
      className="clay-card relative flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--lms-margin)]" aria-hidden="true" />
        <div className="relative min-h-6 min-w-0 flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.button
              type="button"
              key={current.id}
              onClick={() => onOpenItem?.(current)}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
              className="block w-full truncate text-start text-sm text-[var(--lms-ink)] hover:underline cursor-pointer"
            >
              <span className="font-medium">{current.title}</span>
              <span className="text-[var(--lms-ink-2)]"> · {current.message}</span>
              <span className="ms-2 font-mono text-xs text-[var(--lms-ink-3)]">{current.time}</span>
            </motion.button>
          </AnimatePresence>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {/* WCAG 2.2.2 Pause/Play control for auto-advancing banner */}
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Play notification ticker' : 'Pause notification ticker'}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--lms-ink-3)] transition-colors hover:bg-[var(--lms-sunken)] cursor-pointer"
        >
          {paused ? (
            <Play className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Pause className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenDrawer}
          className="h-8 rounded-lg px-3 text-sm text-[var(--lms-accent)] transition-colors hover:bg-[var(--lms-accent-soft)] cursor-pointer"
        >
          All notices <span className="font-mono text-xs tabular-nums">{notifications.length}</span>
        </button>
      </div>
    </section>
  );
}
