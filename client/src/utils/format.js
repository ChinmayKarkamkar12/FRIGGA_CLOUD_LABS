const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export const formatDate = (value) => dateTime.format(new Date(value));

const MINUTE = 60_000;

/** 5400000 becomes "1 h 30 min". */
export function formatDuration(ms) {
  const minutes = Math.round(ms / MINUTE);
  if (minutes < 1) return 'Under a minute';
  if (minutes < 60) return `${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 48) return minutes % 60 ? `${hours} h ${minutes % 60} min` : `${hours} h`;

  const days = Math.floor(hours / 24);
  return hours % 24 ? `${days} d ${hours % 24} h` : `${days} d`;
}
