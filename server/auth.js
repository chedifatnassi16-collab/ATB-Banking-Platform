// Sécurité : jetons signés (HMAC-SHA256) et mots de passe hachés (scrypt).
import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

let secret = process.env.TOKEN_SECRET;
if (!secret) {
  secret = crypto.randomBytes(32).toString('hex');
  console.warn(
    'TOKEN_SECRET absent du .env : clé temporaire générée (les sessions seront perdues au redémarrage).'
  );
}

const TOKEN_TTL_MS = 1000 * 60 * 60 * 8; // 8 h

const b64url = (buf) => Buffer.from(buf).toString('base64url');

function sign(data) {
  return crypto.createHmac('sha256', secret).update(data).digest('base64url');
}

/**
 * Jeton = base64url(payload).signature
 * payload : { uid, role, acc (compte actif ou null), ver (version de session), exp }
 */
export function createToken({ uid, role, acc = null, ver = 0 }) {
  const payload = b64url(JSON.stringify({ uid, role, acc, ver, exp: Date.now() + TOKEN_TTL_MS }));
  return `${payload}.${sign(payload)}`;
}

export function verifyToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, signature] = token.split('.');
  const expected = sign(payload);
  const a = Buffer.from(signature || '');
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

export function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(plain), salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(plain, stored) {
  if (!stored || !stored.startsWith('scrypt$')) return false;
  const [, salt, hash] = stored.split('$');
  const candidate = crypto.scryptSync(String(plain), salt, 64);
  const known = Buffer.from(hash, 'hex');
  return known.length === candidate.length && crypto.timingSafeEqual(known, candidate);
}
