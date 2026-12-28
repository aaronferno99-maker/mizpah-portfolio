/** "1,234 visitors since 29 December 2026". Shows nothing until there is a number. */
export default function VisitorCount({ count, className }) {
  if (!count?.total) return null;
  const since = new Date(`${count.since}T00:00:00Z`).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return (
    <p className={className}>
      {count.total.toLocaleString('en-IN')} {count.total === 1 ? 'visitor' : 'visitors'} since {since}
    </p>
  );
}
