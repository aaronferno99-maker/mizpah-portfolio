// The LMS state is kept in two places:
//   shared - quizzes, materials, flashcards and announcements, saved in the database by the professor
//   local  - quiz progress and which notifications were read, kept in this browser

export const EMPTY_LOCAL = {
  students: [],
  ownNotifications: [],
  readIds: [],
  dismissedIds: [],
};

function formatTime(createdAt) {
  if (!createdAt) return '';
  return new Date(createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export function mergeLmsState(shared, local) {
  const sharedNotifications = (shared.notifications || [])
    .filter((n) => !local.dismissedIds.includes(n.id))
    .map((n) => ({
      ...n,
      time: formatTime(n.createdAt) || n.time,
      unread: !local.readIds.includes(n.id),
    }));
  return {
    ...shared,
    students: local.students,
    notifications: [...local.ownNotifications, ...sharedNotifications],
  };
}

export function splitLmsState(next, shared, local, isProfessor) {
  const sharedIds = new Set((shared.notifications || []).map((n) => n.id));
  const keptIds = new Set(next.notifications.map((n) => n.id));
  const readIds = next.notifications.filter((n) => sharedIds.has(n.id) && !n.unread).map((n) => n.id);

  if (!isProfessor) {
    return {
      shared,
      local: {
        students: next.students,
        ownNotifications: next.notifications.filter((n) => !sharedIds.has(n.id)),
        readIds,
        dismissedIds: [...sharedIds].filter((id) => !keptIds.has(id)),
      },
    };
  }

  const added = next.notifications
    .filter((n) => !sharedIds.has(n.id))
    .map(({ time: _time, unread: _unread, ...n }) => ({ ...n, createdAt: new Date().toISOString() }));
  const kept = (shared.notifications || []).filter((n) => keptIds.has(n.id));
  const { students, notifications: _notifications, pendingStudents: _pending, ...content } = next;
  return {
    shared: { ...content, notifications: [...added, ...kept].slice(0, 50) },
    local: { ...local, students, ownNotifications: [], readIds, dismissedIds: [] },
  };
}
