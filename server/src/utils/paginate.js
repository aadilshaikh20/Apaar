module.exports = async (query, { page = 1, limit = 20 }, mapFn = (x) => x) => {
  page = Math.max(1, parseInt(page) || 1);
  limit = Math.min(100, Math.max(1, parseInt(limit) || 20));
  const filter = query.getFilter();
  const [rows, total] = await Promise.all([query.skip((page - 1) * limit).limit(limit), query.model.countDocuments(filter)]);
  return { data: rows.map(mapFn), total, page, pages: Math.ceil(total / limit) };
};
