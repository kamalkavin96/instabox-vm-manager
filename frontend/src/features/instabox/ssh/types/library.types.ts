export type LibraryKind = 'command' | 'shortcut' | 'software';
export type ScriptMode = 'plain' | 'steps';
export interface RecipeStep { title: string; script: string }
export interface LibraryDraft {
  kind: LibraryKind;
  name: string;
  category: string;
  icon: string;
  description: string;
  version: string;
  mode: ScriptMode;
  content: string;
  pinned: boolean;
  steps: RecipeStep[];
  revision?: number;
}
export interface LibraryItem extends LibraryDraft {
  id: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
}
