import mongoose from 'mongoose';
import { SEVERITIES, STATUSES } from '../services/incidentWorkflow.js';

const userRef = { type: mongoose.Schema.Types.ObjectId, ref: 'User' };

const timelineEntrySchema = new mongoose.Schema({
  type: { type: String, enum: ['created', 'status', 'edited', 'note'], required: true },
  message: { type: String, required: true },
  by: { ...userRef, required: true },
  at: { type: Date, default: Date.now },
});

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    service: { type: String, required: true },
    severity: { type: String, enum: SEVERITIES, required: true },
    status: { type: String, enum: STATUSES, default: 'open' },
    owner: { ...userRef, default: null },
    createdBy: { ...userRef, required: true },
    rootCause: { type: String, default: '' },
    resolvedAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
    // Embedded so a change and its history entry are saved in one write.
    timeline: [timelineEntrySchema],
  },
  { timestamps: true },
);

incidentSchema.index({ createdAt: -1 });
incidentSchema.index({ status: 1, createdAt: -1 });
incidentSchema.index({ severity: 1, createdAt: -1 });

export const Incident = mongoose.model('Incident', incidentSchema);
