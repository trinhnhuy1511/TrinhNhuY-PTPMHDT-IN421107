export function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export function listQueryParams(searchParams, allowedFilters) {
  const params = new URLSearchParams();
  for (const key of allowedFilters) {
    const value = firstQueryValue(searchParams?.[key]).trim();
    if (value) params.set(key, value);
  }
  const parsedPage = Number(firstQueryValue(searchParams?.page));
  params.set("page", String(Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1));
  return Object.fromEntries(params.entries());
}

export function filterAndPaginate(items, query, searchableFields, filter) {
  const needle = query.q?.toLocaleLowerCase("vi") || "";
  const filtered = items.filter((item) => {
    const matchesText = !needle || searchableFields
      .some((field) => String(item[field] || "").toLocaleLowerCase("vi").includes(needle));
    return matchesText && (!filter || filter(item, query));
  });
  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(Number(query.page) || 1, totalPages);
  return {
    items: filtered.slice((page - 1) * pageSize, page * pageSize),
    page,
    pageSize,
    total: filtered.length,
    totalPages,
  };
}

export function matchesDateRange(value, query) {
  const date = String(value || "").slice(0, 10);
  if (!date) return !query.date_from && !query.date_to;
  return (!query.date_from || date >= query.date_from)
    && (!query.date_to || date <= query.date_to);
}

export function pageHref(path, params, page) {
  const next = new URLSearchParams(params);
  next.set("page", String(page));
  return `${path}?${next.toString()}`;
}
