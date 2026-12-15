import { Incident } from '../models/Incident.js';
import { SEVERITIES, STATUSES } from './incidentWorkflow.js';

const ACTIVE_STATUSES = ['open', 'investigating'];

/** Turns [{ _id: 'high', count: 2 }] into { critical: 0, high: 2, ... }. */
function countsFor(keys, groups) {
  const found = new Map(groups.map(({ _id, count }) => [_id, count]));
  return Object.fromEntries(keys.map((key) => [key, found.get(key) ?? 0]));
}

export async function getDashboard() {
  const [byStatus, activeBySeverity, resolution] = await Promise.all([
    Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Incident.aggregate([
      { $match: { status: { $in: ACTIVE_STATUSES } } },
      { $group: { _id: '$severity', count: { $sum: 1 } } },
    ]),
    Incident.aggregate([
      { $match: { resolvedAt: { $ne: null } } },
      // Subtracting two dates gives milliseconds.
      { $group: { _id: null, meanMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } } } },
    ]),
  ]);

  return {
    byStatus: countsFor(STATUSES, byStatus),
    activeBySeverity: countsFor(SEVERITIES, activeBySeverity),
    meanTimeToResolveMs: resolution[0]?.meanMs ?? null,
  };
}
