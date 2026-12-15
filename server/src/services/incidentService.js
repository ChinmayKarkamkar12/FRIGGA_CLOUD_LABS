import { Incident } from '../models/Incident.js';
import { User } from '../models/User.js';
import { conflict, notFound, validationFailed } from '../utils/httpError.js';
import { assertCanChangeStatus, assertCanEdit } from './incidentWorkflow.js';

const PEOPLE = [
  { path: 'owner', select: 'name' },
  { path: 'createdBy', select: 'name' },
];
const PEOPLE_AND_TIMELINE = [...PEOPLE, { path: 'timeline.by', select: 'name' }];

const toPerson = (user) => (user ? { id: user.id, name: user.name } : null);

function toSummary(incident) {
  return {
    id: incident.id,
    title: incident.title,
    service: incident.service,
    severity: incident.severity,
    status: incident.status,
    owner: toPerson(incident.owner),
    createdAt: incident.createdAt,
  };
}

function toDetail(incident) {
  return {
    ...toSummary(incident),
    description: incident.description,
    rootCause: incident.rootCause,
    createdBy: toPerson(incident.createdBy),
    updatedAt: incident.updatedAt,
    resolvedAt: incident.resolvedAt,
    closedAt: incident.closedAt,
    timeline: incident.timeline.map((entry) => ({
      id: entry.id,
      type: entry.type,
      message: entry.message,
      by: toPerson(entry.by),
      at: entry.at,
    })),
  };
}

// Without this, characters such as "(" or ".*" would act as regular expressions.
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function findIncident(id) {
  const incident = await Incident.findById(id).populate(PEOPLE_AND_TIMELINE);
  if (!incident) throw notFound('Incident not found');
  return incident;
}

async function findOwner(id) {
  if (!id) return null;
  const owner = await User.findById(id);
  if (!owner) throw validationFailed({ owner: 'This user does not exist' });
  return owner;
}

/**
 * Saves a change together with its timeline entry, but only if the incident
 * still has the status the rules were checked against. If someone else moved it
 * in the meantime nothing is written.
 */
async function saveIfStatusUnchanged(incident, changes, entry) {
  const updated = await Incident.findOneAndUpdate(
    { _id: incident._id, status: incident.status },
    { $set: changes, $push: { timeline: entry } },
    { returnDocument: 'after' },
  ).populate(PEOPLE_AND_TIMELINE);

  if (!updated) throw conflict('Someone else just changed this incident. Refresh and try again.');
  return toDetail(updated);
}

export async function listIncidents({ search, status, severity, owner, page, limit }) {
  const filter = {};
  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (owner) filter.owner = owner;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: pattern }, { service: pattern }, { description: pattern }];
  }

  const [incidents, total] = await Promise.all([
    Incident.find(filter)
      .select('-timeline')
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(PEOPLE),
    Incident.countDocuments(filter),
  ]);

  return {
    incidents: incidents.map(toSummary),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getIncident(id) {
  return toDetail(await findIncident(id));
}

export async function createIncident(fields, user) {
  await findOwner(fields.owner);
  const incident = await Incident.create({
    ...fields,
    createdBy: user._id,
    timeline: [{ type: 'created', message: 'Reported the incident', by: user._id }],
  });
  return getIncident(incident._id);
}

/** Describes what really changed; null when the new values match the old ones. */
function describeChanges(incident, changes, newOwner) {
  const parts = [];
  for (const field of ['title', 'service', 'severity']) {
    if (changes[field] !== undefined && changes[field] !== incident[field]) {
      parts.push(`${field} from "${incident[field]}" to "${changes[field]}"`);
    }
  }
  if (changes.description !== undefined && changes.description !== incident.description) {
    parts.push('the description');
  }
  if (changes.owner !== undefined && (newOwner?.id ?? null) !== (incident.owner?.id ?? null)) {
    parts.push(
      `owner from ${incident.owner?.name ?? 'unassigned'} to ${newOwner?.name ?? 'unassigned'}`,
    );
  }
  return parts.length > 0 ? `Changed ${parts.join(', ')}` : null;
}

export async function updateIncident(id, changes, user) {
  const incident = await findIncident(id);
  assertCanEdit(incident);
  const newOwner = await findOwner(changes.owner);

  const message = describeChanges(incident, changes, newOwner);
  if (!message) return toDetail(incident);

  return saveIfStatusUnchanged(incident, changes, { type: 'edited', message, by: user._id });
}

export async function changeStatus(id, { status, rootCause }, user) {
  const incident = await findIncident(id);
  assertCanChangeStatus({ from: incident.status, to: status, role: user.role, rootCause });

  const changes = { status };
  if (status === 'resolved') Object.assign(changes, { rootCause, resolvedAt: new Date() });
  if (status === 'closed') changes.closedAt = new Date();

  return saveIfStatusUnchanged(incident, changes, {
    type: 'status',
    message: `Moved from ${incident.status} to ${status}`,
    by: user._id,
  });
}

export async function addNote(id, message, user) {
  const incident = await findIncident(id);
  assertCanEdit(incident);
  return saveIfStatusUnchanged(incident, {}, { type: 'note', message, by: user._id });
}

export async function deleteIncident(id) {
  const deleted = await Incident.findByIdAndDelete(id);
  if (!deleted) throw notFound('Incident not found');
}
