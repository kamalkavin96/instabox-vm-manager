/** Only accept the provider-hosted Space origin from metadata, never a guessed slug. */
export function getSpaceAppUrl(host?: string | null, subdomain?: string | null): string | null {
  for (const candidate of (host ?? '').split(',')) {
    const value = candidate.trim();
    if (!value) continue;
    try {
      const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
      if (url.protocol === 'https:' && !url.username && !url.password && !url.port &&
          /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.hf\.space$/i.test(url.hostname)) {
        return url.origin;
      }
    } catch { /* Try the next reported host. */ }
  }
  const label = subdomain?.trim();
  if (label && /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label)) {
    return `https://${label.toLowerCase()}.hf.space`;
  }
  return null;
}
