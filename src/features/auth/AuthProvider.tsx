import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getCurrentUser, login, logout, register } from '../../api/auth'
import { ApiError, refreshAccessToken, setAccessToken } from '../../api/client'
import { authUserQueryKey } from './authKeys'
import { AuthContext, type AuthContextValue } from './authContext'

const userKey = authUserQueryKey

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [restored, setRestored] = useState(false)
  const userQuery = useQuery({ queryKey: userKey, queryFn: getCurrentUser, enabled: restored, retry: false })

  useEffect(() => {
    const onExpired = () => { queryClient.setQueryData(userKey, null); setRestored(true) }
    window.addEventListener('auth:expired', onExpired)
    void refreshAccessToken().then(() => setRestored(true))
    return () => window.removeEventListener('auth:expired', onExpired)
  }, [queryClient])
  useEffect(() => {
    if (userQuery.error instanceof ApiError && [401, 403].includes(userQuery.error.status)) {
      setAccessToken(null)
      queryClient.setQueryData(userKey, null)
    }
  }, [queryClient, userQuery.error])

  const value = useMemo<AuthContextValue>(() => ({
    user: userQuery.data ?? null,
    ready: restored && !userQuery.isPending,
    signIn: async (email, password) => {
      queryClient.removeQueries({ queryKey: ['profileGames'] })
      await login(email, password)
      await queryClient.invalidateQueries({ queryKey: userKey })
      const user = await queryClient.fetchQuery({ queryKey: userKey, queryFn: getCurrentUser, staleTime: 0 })
      queryClient.setQueryData(userKey, user)
    },
    signUp: async (input) => { queryClient.removeQueries({ queryKey: ['profileGames'] }); await register(input); await login(input.email, input.password); await queryClient.invalidateQueries({ queryKey: userKey }); const user = await getCurrentUser(); queryClient.setQueryData(userKey, user) },
    signOut: async () => { try { await logout() } catch { setAccessToken(null) } queryClient.setQueryData(userKey, null); queryClient.removeQueries({ queryKey: ['profileGames'] }) },
  }), [queryClient, restored, userQuery.data, userQuery.isPending])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

