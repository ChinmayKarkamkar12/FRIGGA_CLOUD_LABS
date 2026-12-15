import { conflict, forbidden, validationFailed } from '../utils/httpError.js';

export const STATUSES = ['open', 'investigating', 'resolved', 'closed'];
export const SEVERITIES = ['critical', 'high', 'medium', 'low'];

// Each status can move only to the one after it. Closed is the end.
const NEXT_STATUS = {
  open: 'investigating',
  investigating: 'resolved',
  resolved: 'closed',
};

/**
 * The single home of the workflow rules. Throws the error to send back when a
 * change is not allowed, and returns nothing when it is.
 */
export function assertCanChangeStatus({ from, to, role, rootCause }) {
  if (NEXT_STATUS[from] !== to) {
    throw conflict(`An incident cannot move from ${from} to ${to}`);
  }
  if (to === 'closed' && role !== 'admin') {
    throw forbidden('Only an admin can close an incident');
  }
  if (to === 'resolved' && !rootCause?.trim()) {
    throw validationFailed({ rootCause: 'Describe the root cause before resolving' });
  }
}

// MongoDB limits a document to 16 MB, so the embedded timeline needs a limit.
// Status changes are exempt: a full timeline must never stop an incident closing.
export const MAX_TIMELINE_ENTRIES = 500;

/** Covers edits and notes. */
export function assertCanEdit({ status, timeline }) {
  if (status === 'closed') throw conflict('A closed incident cannot be changed');
  if (timeline.length >= MAX_TIMELINE_ENTRIES) {
    throw conflict('This incident has reached its limit for notes and edits');
  }
}
