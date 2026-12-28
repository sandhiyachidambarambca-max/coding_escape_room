export function formatDuration(totalSeconds) {
  const secs = Math.max(0, Number(totalSeconds) || 0);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function statusBadgeClass(status) {
  switch (status) {
    case 'Escaped':
    case 'Cleared':
      return 'badge badge-emerald';
    case 'In Progress':
    case 'Active':
      return 'badge badge-cyan';
    case 'Under Review':
    case 'Not Started':
      return 'badge badge-amber';
    case 'Locked Out':
      return 'badge badge-rose';
    default:
      return 'badge badge-slate';
  }
}

export function difficultyBadgeClass(diff) {
  switch (diff) {
    case 'Easy':
      return 'badge badge-emerald';
    case 'Medium':
      return 'badge badge-amber';
    case 'Hard':
      return 'badge badge-rose';
    default:
      return 'badge badge-slate';
  }
}
