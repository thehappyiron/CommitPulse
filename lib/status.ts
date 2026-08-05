/**
 * Calculates dynamic status based on last push ISO string.
 * - Active: push within last 30 minutes
 * - Idle: push within last 1 hour (60 minutes)
 * - Inactive: push over 1 hour ago
 */
export function calculateStatus(lastPushIso: string | null): 'active' | 'idle' | 'inactive' {
  if (!lastPushIso) return 'inactive';
  const lastPush = new Date(lastPushIso).getTime();
  const now = Date.now();
  const diffMins = (now - lastPush) / (1000 * 60);

  if (diffMins <= 30) return 'active';
  if (diffMins <= 60) return 'idle';
  return 'inactive';
}
