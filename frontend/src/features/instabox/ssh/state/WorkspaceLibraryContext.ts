import { createContext } from 'react';
import type { WorkspaceLibraryStore } from './workspaceLibraryStore';

export const WorkspaceLibraryContext = createContext<WorkspaceLibraryStore | null>(null);
