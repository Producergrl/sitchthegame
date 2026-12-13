/** Select isolated preview content, never authorise access. Both services verify purchases. */
export function isPreviewHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === 'localhost' || host === '127.0.0.1') return true;
  if (/(^|\.)lovableproject(?:-dev)?\.com$/.test(host)) return true;
  if (!/\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host)) return false;
  const label = host.split('.')[0];
  return /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label) || /^project--[0-9a-f-]{36}-dev$/.test(label) || /^live--[0-9a-f-]{36}(?:-thr[_-][a-z0-9]+)?$/.test(label) && host.split('.').length === 4;
}
