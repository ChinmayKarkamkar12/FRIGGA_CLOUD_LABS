import { z } from 'zod';
import { SEVERITIES, STATUSES } from '../services/incidentWorkflow.js';

const requiredText = (label, max) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be ${max} characters or fewer`);

const userId = z.string().regex(/^[a-f\d]{24}$/i, 'Choose a valid user');
const severity = z.enum(SEVERITIES, { error: `Severity must be one of: ${SEVERITIES.join(', ')}` });
const status = z.enum(STATUSES, { error: `Status must be one of: ${STATUSES.join(', ')}` });

export const createIncidentSchema = z.object({
  title: requiredText('Title', 120),
  description: z
    .string()
    .trim()
    .max(5000, 'Description must be 5000 characters or fewer')
    .optional(),
  service: requiredText('Service', 80),
  severity,
  owner: userId.nullable().optional(),
});

export const updateIncidentSchema = createIncidentSchema
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Send at least one field to change');

export const changeStatusSchema = z.object({
  status,
  rootCause: z.string().trim().max(5000, 'Root cause must be 5000 characters or fewer').optional(),
});

export const addNoteSchema = z.object({ message: requiredText('Note', 2000) });

export const listIncidentsSchema = z.object({
  search: z.string().trim().max(100, 'Search must be 100 characters or fewer').optional(),
  status: status.optional(),
  severity: severity.optional(),
  owner: userId.optional(),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
