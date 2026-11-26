import { createContext, useContext } from 'react'
import type { AuthUser, RegisterInput } from '../../api/auth'

export type AuthContextValue = { user: AuthUser | null; ready: boolean; signIn: (email: string, password: string) => Promise<void>; signUp: (input: RegisterInput) => Promise<void>; signOut: () => Promise<void> }
export const AuthContext = createContext<AuthContextValue>({ user: null, ready: false, signIn: async () => {}, signUp: async () => {}, signOut: async () => {} })
export function useAuth() { return useContext(AuthContext) }
