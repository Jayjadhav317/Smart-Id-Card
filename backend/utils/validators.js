import mongoose from 'mongoose';
import ApiError from './ApiError.js';

export const isObjectId = (value) =>
  typeof value === 'string' && mongoose.Types.ObjectId.isValid(value) && /^[a-f\d]{24}$/i.test(value);

/** Throw 400 unless `value` is a valid ObjectId string. */
export function assertObjectId(value, label = 'id') {
  if (!isObjectId(value)) throw ApiError.badRequest(`Invalid ${label}`);
  return value;
}

/** Read ?page & ?limit safely; limit is capped to keep queries bounded. */
export function getPagination(query, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export const paginationMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  pages: Math.max(1, Math.ceil(total / limit)),
});

/** Escape user text before putting it into a RegExp (prevents ReDoS / regex injection). */
export const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Parse an optional date query value. Returns undefined when empty, throws 400 when invalid. */
export function parseOptionalDate(value, label) {
  if (value === undefined || value === null || value === '') return undefined;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw ApiError.badRequest(`Invalid ${label} date`);
  return d;
}

/** Copy only the listed keys from `source` (protects against mass assignment). */
export function pick(source, keys) {
  const out = {};
  for (const key of keys) {
    if (source && Object.prototype.hasOwnProperty.call(source, key)) out[key] = source[key];
  }
  return out;
}
