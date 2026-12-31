export function hasServiceNotes(notes?: string | null): boolean {
  return Boolean(notes?.trim());
}

// This limit is only for the table preview, never for the stored note.
export function serviceNotesPreview(notes?: string | null): string {
  if (!hasServiceNotes(notes)) return '';
  const preview = notes!.trim().replace(/\s+/g, ' ');
  return preview.length > 120 ? preview.slice(0, 119) + '…' : preview;
}
