import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { loadEnvFile, readConfig } from './config/env.js';
import { Incident } from './models/Incident.js';
import { User } from './models/User.js';
import { hashPassword } from './services/authService.js';

const MIN_PASSWORD_LENGTH = 8;
const HOUR = 60 * 60 * 1000;

export const DEMO_ADMIN_EMAIL = 'admin@example.com';
export const DEMO_MEMBER_EMAIL = 'member@example.com';

async function findOrCreateUser({ name, email, role, password }) {
  const existing = await User.findOne({ email });
  if (existing) {
    // Someone may have registered this address before the script first ran.
    if (existing.role !== role) {
      throw new Error(`${email} already exists as a ${existing.role}, not as the demo ${role}`);
    }
    return existing;
  }
  return User.create({ name, email, role, passwordHash: await hashPassword(password) });
}

function buildSamples(admin, member) {
  const hoursAgo = (hours) => new Date(Date.now() - hours * HOUR);
  const entry = (type, message, by, at) => ({ type, message, by: by._id, at });
  const reported = (at) => entry('created', 'Reported the incident', member, at);
  const investigating = (at) =>
    entry('status', 'Moved from open to investigating', member, at);
  const resolved = (at) =>
    entry('status', 'Moved from investigating to resolved', member, at);

  return [
    {
      title: 'Checkout returns a 500 error',
      description: 'About one in ten payments fails at the last step.',
      service: 'payments',
      severity: 'critical',
      status: 'investigating',
      owner: admin._id,
      createdAt: hoursAgo(3),
      timeline: [
        reported(hoursAgo(3)),
        investigating(hoursAgo(2.5)),
        entry('note', 'Failures began after the latest release.', admin, hoursAgo(2)),
      ],
    },
    {
      title: 'Search results load slowly',
      description: 'Searches take over five seconds at busy times.',
      service: 'catalog',
      severity: 'medium',
      status: 'open',
      createdAt: hoursAgo(1),
      timeline: [reported(hoursAgo(1))],
    },
    {
      title: 'Password reset emails arrive late',
      description: 'Emails take up to an hour to arrive.',
      service: 'notifications',
      severity: 'high',
      status: 'resolved',
      owner: member._id,
      rootCause: 'The email queue had one worker, and it stalled on large attachments.',
      createdAt: hoursAgo(30),
      resolvedAt: hoursAgo(24),
      timeline: [reported(hoursAgo(30)), investigating(hoursAgo(29)), resolved(hoursAgo(24))],
    },
    {
      title: 'Profile pictures missing',
      description: 'New uploads show a broken image.',
      service: 'media',
      severity: 'low',
      status: 'closed',
      owner: member._id,
      rootCause: 'The storage access key had expired.',
      createdAt: hoursAgo(72),
      resolvedAt: hoursAgo(70),
      closedAt: hoursAgo(48),
      timeline: [
        reported(hoursAgo(72)),
        investigating(hoursAgo(71)),
        resolved(hoursAgo(70)),
        entry('status', 'Moved from resolved to closed', admin, hoursAgo(48)),
      ],
    },
  ];
}

/** Adds whatever demo data is missing. Never changes or deletes existing data. */
export async function seed({ adminPassword, memberPassword }) {
  for (const password of [adminPassword, memberPassword]) {
    if (!password || password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(
        `SEED_ADMIN_PASSWORD and SEED_MEMBER_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters`,
      );
    }
  }

  const admin = await findOrCreateUser({
    name: 'Demo Admin',
    email: DEMO_ADMIN_EMAIL,
    role: 'admin',
    password: adminPassword,
  });
  const member = await findOrCreateUser({
    name: 'Demo Member',
    email: DEMO_MEMBER_EMAIL,
    role: 'member',
    password: memberPassword,
  });

  let added = 0;
  for (const sample of buildSamples(admin, member)) {
    if (await Incident.exists({ title: sample.title, createdBy: member._id })) continue;
    await Incident.create({ ...sample, createdBy: member._id });
    added += 1;
  }
  return { added };
}

async function run() {
  loadEnvFile();
  await mongoose.connect(readConfig().mongoUri, { serverSelectionTimeoutMS: 10_000 });
  try {
    const { added } = await seed({
      adminPassword: process.env.SEED_ADMIN_PASSWORD,
      memberPassword: process.env.SEED_MEMBER_PASSWORD,
    });
    console.log(`Accounts ready: ${DEMO_ADMIN_EMAIL}, ${DEMO_MEMBER_EMAIL}`);
    console.log(`Sample incidents added: ${added}`);
  } finally {
    await mongoose.disconnect();
  }
}

// Run only as a script, not when a test imports this file.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  run().catch((err) => {
    console.error(`Could not add sample data: ${err.message}`);
    process.exitCode = 1;
  });
}
