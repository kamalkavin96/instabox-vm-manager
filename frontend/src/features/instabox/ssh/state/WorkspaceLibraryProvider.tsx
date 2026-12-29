import { useState, type ReactNode } from 'react';
import { useAuth } from '@/features/auth/context/AuthContext';
import { workspaceLibraryApi, libraryError } from '../services/workspaceLibraryApi';
import { WorkspaceLibraryContext } from './WorkspaceLibraryContext';
import { createWorkspaceLibraryStore } from './workspaceLibraryStore';

function LibraryScope({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  // Creating the store has no side effects. The first actual consumer loads
  // it, and closing/reopening a terminal does not destroy this provider.
  const [store] = useState(() => createWorkspaceLibraryStore(workspaceLibraryApi, libraryError, enabled));
  return <WorkspaceLibraryContext.Provider value={store}>{children}</WorkspaceLibraryContext.Provider>;
}

export default function WorkspaceLibraryProvider({ children }: { children: ReactNode }) {
  const { state } = useAuth();
  const authenticated = state.status === 'authenticated';
  // The key discards cached contents and pending terminal UI if account changes.
  // AuthProvider also reloads the document on logout/session expiration.
  const scope = state.status === 'authenticated' ? 'user:' + state.user.email : 'signed-out';
  return <LibraryScope key={scope} enabled={authenticated}>{children}</LibraryScope>;
}
