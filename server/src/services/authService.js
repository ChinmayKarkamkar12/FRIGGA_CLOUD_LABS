import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { conflict, unauthorized } from '../utils/httpError.js';

const HASH_ROUNDS = 10;
const ALGORITHM = 'HS256';
const DUPLICATE_KEY = 11000;

export const SESSION_SECONDS = 8 * 60 * 60;

// Compared against when the email is unknown, so both failures take as long.
const PLACEHOLDER_HASH = bcrypt.hashSync('placeholder-password', HASH_ROUNDS);

export const hashPassword = (password) => bcrypt.hash(password, HASH_ROUNDS);

export function toPublicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export async function registerUser({ name, email, password }) {
  const passwordHash = await hashPassword(password);
  try {
    // The role is never taken from the request: everyone starts as a member.
    return await User.create({ name, email, passwordHash, role: 'member' });
  } catch (err) {
    if (err.code === DUPLICATE_KEY) throw conflict('An account with this email already exists');
    throw err;
  }
}

export async function verifyLogin({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const matches = await bcrypt.compare(password, user?.passwordHash ?? PLACEHOLDER_HASH);
  if (!user || !matches) throw unauthorized('Email or password is incorrect');
  return user;
}

export function createToken(user, secret) {
  return jwt.sign({}, secret, {
    subject: user.id,
    expiresIn: SESSION_SECONDS,
    algorithm: ALGORITHM,
  });
}

/** Returns the user a token belongs to, or null if the token is no longer good. */
export async function findUserByToken(token, secret) {
  let payload;
  try {
    payload = jwt.verify(token, secret, { algorithms: [ALGORITHM] });
  } catch {
    return null;
  }
  return User.findById(payload.sub);
}
