import type { ITheme } from '@xterm/xterm';

/** Shared dark canvas and ANSI palette for the Instabox SSH and Docker consoles. */
export const INSTABOX_TERMINAL_THEME = {
  background: '#0b1019',
  foreground: '#dbe5f0',
  cursor: '#7dd3fc',
  cursorAccent: '#0b1019',
  selectionBackground: '#24496a',
  selectionInactiveBackground: '#29394b',
  black: '#111827',
  red: '#f87171',
  green: '#4ade80',
  yellow: '#fbbf24',
  blue: '#60a5fa',
  magenta: '#c084fc',
  cyan: '#67e8f9',
  white: '#e2e8f0',
  brightBlack: '#64748b',
  brightRed: '#fca5a5',
  brightGreen: '#86efac',
  brightYellow: '#fde68a',
  brightBlue: '#93c5fd',
  brightMagenta: '#d8b4fe',
  brightCyan: '#a5f3fc',
  brightWhite: '#f8fafc',
} satisfies ITheme;

export const INSTABOX_TERMINAL_FONT =
  "'JetBrains Mono', 'Cascadia Mono', Consolas, Menlo, 'Liberation Mono', monospace";

export const INSTABOX_TERMINAL_LINE_HEIGHT = 1.15;
