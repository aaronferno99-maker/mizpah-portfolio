import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CheckCheck, Pause, Play, Send, Sparkles, Star, X } from 'lucide-react';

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
      initial={{ opacity: 0, y: -12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.97 }}
      transition={{ duration: 0.22 }}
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
            placeholder="Post live student alert..."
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
            <li className="py-6 text-center text-xs text-slate-500">All caught up!</li>
          ) : (
            notifications.map((n) => (
              <motion.li
                key={n.id}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 14 }}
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
      aria-label="Live LMS notification bar"
      className="clay-banner relative flex flex-col gap-3 overflow-hidden px-5 py-3.5 text-white sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <motion.div
          aria-hidden="true"
          animate={paused ? undefined : { rotate: [-6, 6, -6], scale: [1, 1.07, 1] }}
          transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-300 shadow-lg"
        >
          <Star className="h-6 w-6 fill-amber-500 text-amber-600" />
        </motion.div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-purple-100">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Live Notification Bar</span>
            <span>•</span>
            <span>{current.time}</span>
          </div>

          <div className="relative mt-0.5 min-h-6 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.button
                type="button"
                key={current.id}
                onClick={() => onOpenItem?.(current)}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.28 }}
                className="block w-full truncate text-start text-sm font-bold text-white hover:underline cursor-pointer"
              >
                {current.title}: <span className="font-medium text-purple-50">{current.message}</span>
              </motion.button>
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {/* WCAG 2.2.2 Pause/Play control for auto-advancing banner */}
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Play notification ticker' : 'Pause notification ticker'}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 cursor-pointer"
        >
          {paused ? (
            <Play className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Pause className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenDrawer}
          className="rounded-full bg-white px-4 py-2 text-xs font-extrabold text-violet-800 shadow-md transition-transform hover:scale-[1.03] cursor-pointer"
        >
          View All ({notifications.length})
        </button>
      </div>
    </section>
  );
}
