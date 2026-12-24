/** Return the provider-reported URL, including its path, query and fragment.
 * Never infer a host from the repository name or subdomain. */
export function getSpaceAppUrl(host?: string | null): string | null {
  const raw = host?.trim();
  if (!raw) return null;
  const parse = (value: string): string | null => {
    if (!value || /[\u0000-\u0020\u007f\\]/.test(value)) return null;
    try {
      const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
      if (url.protocol !== 'https:' || url.username || url.password || url.port ||
          !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.(?:static\.)?hf\.space$/i.test(url.hostname)) return null;
      return url.href;
    } catch { return null; }
  };
  // Prefer the complete URL (commas can legitimately occur in paths/queries).
  const direct = parse(raw);
  if (direct) return direct;
  // Some provider host fields contain more than one hostname.
  for (const candidate of raw.split(',')) {
    const url = parse(candidate.trim());
    if (url) return url;
  }
  return null;
}
