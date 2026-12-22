export function isPrivateTransport(
  url: string,
  base: string = window.location.href
) {
  const target = new URL(url, base);
  if (target.username || target.password) return false;
  // Prevent sending the export key or database URI via unencrypted remote HTTP.
  return (
    target.protocol === 'https:' ||
    (target.protocol === 'http:' &&
      ['localhost', '127.0.0.1', '[::1]'].includes(target.hostname))
  );
}
