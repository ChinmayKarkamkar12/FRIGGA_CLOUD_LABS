import { Router } from 'express';
import * as controller from '../controllers/incidentController.js';
import { requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { notFound } from '../utils/httpError.js';
import {
  addNoteSchema,
  changeStatusSchema,
  createIncidentSchema,
  listIncidentsSchema,
  updateIncidentSchema,
} from '../validation/incidentSchemas.js';

export const incidentRoutes = Router();

// A malformed id cannot match anything, so it is a 404 rather than a crash.
incidentRoutes.param('id', (_req, _res, next, id) => {
  next(/^[a-f\d]{24}$/i.test(id) ? undefined : notFound('Incident not found'));
});

incidentRoutes.get('/', validate(listIncidentsSchema, 'query'), controller.list);
incidentRoutes.post('/', validate(createIncidentSchema), controller.create);
incidentRoutes.get('/:id', controller.get);
incidentRoutes.patch('/:id', validate(updateIncidentSchema), controller.update);
incidentRoutes.delete('/:id', requireRole('admin'), controller.remove);
incidentRoutes.post('/:id/status', validate(changeStatusSchema), controller.changeStatus);
incidentRoutes.post('/:id/notes', validate(addNoteSchema), controller.addNote);
