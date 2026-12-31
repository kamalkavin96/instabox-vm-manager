export const SECRET_MASK = '••••••••••••';
export const REVEAL_TIMEOUT_MS = 30_000;

export function connectionPath(id: string): string {
  return 'aiven/services/' + encodeURIComponent(id) + '/connection';
}

/** Do not use metadata as a secret source even if a future backend includes a value. */
export function displayedValue(field: { value: string | null; sensitive: boolean; available: boolean }, revealed: string | null = null): string {
  if (!field.available) return 'Not synchronized';
  return field.sensitive ? (revealed ?? SECRET_MASK) : (field.value ?? 'Not synchronized');
}
