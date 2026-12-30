export function normalizeBasePath(basePath = '') {
  const trimmed = String(basePath).trim();
  if (!trimmed || trimmed === '/') {
    return '';
  }
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeadingSlash.replace(/\/+$/, '');
}

export function withBasePath(basePath, relativePath = '/') {
  const normalizedBase = normalizeBasePath(basePath);
  const cleanedPath = String(relativePath).replace(/^\/+/, '');
  if (!cleanedPath) {
    return normalizedBase ? `${normalizedBase}/` : '/';
  }
  return `${normalizedBase}/${cleanedPath}`;
}
