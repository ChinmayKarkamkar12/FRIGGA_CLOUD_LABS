import mongoose from 'mongoose';

export const ROLES = ['member', 'admin'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Left out of every query unless asked for explicitly.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'member' },
  },
  { timestamps: true },
);

export const User = mongoose.model('User', userSchema);
