// Match the lists in server/src/services/incidentWorkflow.js.
export const STATUSES = ['open', 'investigating', 'resolved', 'closed'];
export const SEVERITIES = ['critical', 'high', 'medium', 'low'];

export const capitalize = (word) => word[0].toUpperCase() + word.slice(1);
