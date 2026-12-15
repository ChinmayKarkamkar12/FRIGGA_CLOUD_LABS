import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ENV_FILE = fileURLToPath(new URL('../../.env', import.meta.url));
const MIN_SECRET_LENGTH = 32;

export function loadEnvFile() {
  if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);
}

/** Reads settings and fails early, listing every problem at once. */
export function readConfig(env = process.env) {
  const problems = [];
  const port = Number(env.PORT || 5000);

  if (!env.MONGODB_URI) problems.push('MONGODB_URI is required');
  if (!env.JWT_SECRET || env.JWT_SECRET.length < MIN_SECRET_LENGTH) {
    problems.push(`JWT_SECRET must be at least ${MIN_SECRET_LENGTH} characters`);
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    problems.push('PORT must be a number between 1 and 65535');
  }

  if (problems.length > 0) {
    throw new Error(`Invalid configuration (see server/.env.example):\n- ${problems.join('\n- ')}`);
  }

  return {
    mongoUri: env.MONGODB_URI,
    jwtSecret: env.JWT_SECRET,
    port,
    isProduction: env.NODE_ENV === 'production',
  };
}
