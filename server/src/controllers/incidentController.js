import * as incidents from '../services/incidentService.js';

export async function list(req, res) {
  res.json(await incidents.listIncidents(req.validated));
}

export async function get(req, res) {
  res.json({ incident: await incidents.getIncident(req.params.id) });
}

export async function create(req, res) {
  res.status(201).json({ incident: await incidents.createIncident(req.validated, req.user) });
}

export async function update(req, res) {
  res.json({ incident: await incidents.updateIncident(req.params.id, req.validated, req.user) });
}

export async function changeStatus(req, res) {
  res.json({ incident: await incidents.changeStatus(req.params.id, req.validated, req.user) });
}

export async function addNote(req, res) {
  const incident = await incidents.addNote(req.params.id, req.validated.message, req.user);
  res.status(201).json({ incident });
}

export async function remove(req, res) {
  await incidents.deleteIncident(req.params.id);
  res.status(204).end();
}
