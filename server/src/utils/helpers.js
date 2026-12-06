export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const slugify = (s) =>
  String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export const toInt = (v, fallback, { min = 1, max = 100 } = {}) => {
  const n = parseInt(v, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.min(Math.max(n, min), max);
};

export const paginate = (query) => {
  const page = toInt(query.page, 1, { min: 1, max: 100000 });
  const limit = toInt(query.limit, 12, { min: 1, max: 60 });
  return { page, limit, skip: (page - 1) * limit };
};
