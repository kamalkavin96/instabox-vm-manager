export const MACHINE_NOTE_MAX_LENGTH = 1_000_000;

export function normalizeMachineNote(text: string): string {
  return text.trim() ? text : '';
}

export function countMachineNoteLines(text: string): number {
  return text ? text.split(/\r\n|\r|\n/).length : 0;
}

export function noteRevisionMatches(expected: number | null, current: number | null): boolean {
  return expected === current;
}
