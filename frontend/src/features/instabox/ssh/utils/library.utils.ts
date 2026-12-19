import type { LibraryDraft, LibraryKind, LibraryItem } from '../types/library.types';

// Limit single-line shell paste to under typical Linux canonical input capacity.
// The current transport has no transfer acknowledgement or remote script uploader.
export const MAX_RECIPE_WIRE_BYTES = 3500;
const encoder = new TextEncoder();

export function shortcutSequence(combo: string): string {
  const raw = combo.trim();
  const regular: Record<string, string> = {
    enter: '\r', tab: '\t', esc: '\x1b', escape: '\x1b', backspace: '\x7f',
    space: ' ', up: '\x1b[A', down: '\x1b[B', right: '\x1b[C', left: '\x1b[D',
    home: '\x1b[H', end: '\x1b[F', insert: '\x1b[2~', delete: '\x1b[3~',
    pageup: '\x1b[5~', pagedown: '\x1b[6~', 'shift+tab': '\x1b[Z',
    f1: '\x1bOP', f2: '\x1bOQ', f3: '\x1bOR', f4: '\x1bOS', f5: '\x1b[15~',
    f6: '\x1b[17~', f7: '\x1b[18~', f8: '\x1b[19~', f9: '\x1b[20~',
    f10: '\x1b[21~', f11: '\x1b[23~', f12: '\x1b[24~',
  };
  const key = raw.toLowerCase().replace(/\s+/g, '');
  if (Object.prototype.hasOwnProperty.call(regular,key)) return regular[key];
  const ctrl = /^(?:ctrl|control)\+([a-z])$/.exec(key);
  if (ctrl) return String.fromCharCode(ctrl[1].charCodeAt(0) - 96);
  const alt = /^alt\+([a-z0-9])$/.exec(key);
  if (alt) return '\x1b' + alt[1];
  const ctrlAlt = /^(?:ctrl|control)\+alt\+([a-z])$/.exec(key);
  if (ctrlAlt) return '\x1b' + String.fromCharCode(ctrlAlt[1].charCodeAt(0) - 96);
  const arrow = /^(ctrl|alt|shift)\+(up|down|left|right)$/.exec(key);
  if (arrow) {
    const modifier = {ctrl: 5, alt: 3, shift: 2}[arrow[1] as 'ctrl'|'alt'|'shift'];
    return '\x1b[1;' + modifier + regular[arrow[2]].slice(-1);
  }
  throw new Error('Unsupported key combination. Use Ctrl+A–Z, Alt+A–Z/0–9, Ctrl+Alt+A–Z, arrows (optionally with Ctrl/Alt/Shift), F1–F12 or named keys.');
}

export function recipeSource(item: LibraryItem, stepIndex?: number): string {
  if (item.mode === 'plain') return item.content;
  if (stepIndex !== undefined) {
    const step = item.steps[stepIndex];
    if (!step) throw new Error('Step not found');
    return step.script;
  }
  return item.steps.map((s) => s.script).join('\n\n');
}

export function recipeInput(source: string): string {
  if (!source.trim()) throw new Error('Script is empty');
  if (Array.from(source).some(c=>{const n=c.charCodeAt(0);return (n<32&&n!==9&&n!==10&&n!==13)||(n>=127&&n<=159);})) throw new Error('Script contains unexpected control characters');
  const bytes = encoder.encode(source.replace(/\r\n?/g,'\n'));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const command = "bash -e -c \"$(printf '%s' '" + btoa(binary) + "' | base64 -d)\"\r";
  if (encoder.encode(command).length > MAX_RECIPE_WIRE_BYTES)
    throw new Error('Script exceeds the safe live-shell paste limit. Split it into smaller steps and run each step separately.');
  return command;
}

export function newDraft(kind: LibraryKind): LibraryDraft {
  return { kind, name:'', category:'', icon:kind === 'software' ? 'package' : kind === 'shortcut' ? 'keyboard' : 'terminal',
    description:'', version:'1.0.0', mode:'plain', content:'', pinned:true, steps:[] };
}

export function validateDraft(draft: LibraryDraft): void {
  if (!draft.name.trim()) throw new Error('Name is required');
  if (!/^\d{1,7}\.\d{1,7}\.\d{1,7}$/.test(draft.version)) throw new Error('Version must be major.minor.patch');
  if (draft.kind === 'shortcut') { shortcutSequence(draft.content); return; }
  if (draft.kind === 'software' && draft.mode === 'steps') {
    if (!draft.steps.length || draft.steps.some(s => !s.title.trim() || !s.script.trim())) throw new Error('Every step needs a name and script');
    if (draft.steps.reduce((n,s) => n+s.script.length,0) > 24000) throw new Error('Combined scripts exceed 24000 characters');
  } else if (!draft.content.trim()) throw new Error('Command or script is empty');
}
