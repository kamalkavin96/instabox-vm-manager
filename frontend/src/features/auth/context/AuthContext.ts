import { createContext, useContext } from 'react';
import type { AuthUser } from '../api/authApi';

export type AuthState =
  | { status: 'checking' }
  | { status: 'anonymous' }
  | { status: 'error' }
  | { status: 'authenticated'; user: AuthUser };

export interface AuthContextValue {
  state: AuthState;
  retry: () => void;
  logout: () => Promise<void>;
}
export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('AuthProvider is required');
  return context;
}
