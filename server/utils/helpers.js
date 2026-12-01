export function cryptoRandomId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

export function calculateNextReminder(mode, intervalHours, currentDue) {
  const base = currentDue ? new Date(currentDue) : new Date();
  if (!intervalHours || intervalHours <= 0) {
    if (mode === 'PERSISTENT' || mode === 'FOLLOW_UP') {
      intervalHours = 6; // default 6 hours for persistent tasks if unassigned
    } else {
      return null;
    }
  }

  return new Date(base.getTime() + intervalHours * 3600 * 1000).toISOString();
}
