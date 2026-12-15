import crypto from 'node:crypto';

/**
 * Device API keys authenticate hardware (ESP32-C3 + SIM800L) separately
 * from admin JWTs. Only a SHA-256 hash is stored; the plain key is shown once.
 */
export const generateDeviceKey = () => crypto.randomBytes(24).toString('hex');

export const hashDeviceKey = (key) => crypto.createHash('sha256').update(String(key)).digest('hex');

export function deviceKeyMatches(plainKey, storedHash) {
  if (!plainKey || !storedHash) return false;
  const a = Buffer.from(hashDeviceKey(plainKey), 'hex');
  const b = Buffer.from(storedHash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
