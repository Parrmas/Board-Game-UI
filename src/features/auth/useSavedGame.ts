import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router-dom'
import { removeProfileGame, saveProfileGame } from '../../api/auth'
import { getAccessToken } from '../../api/client'
import { useAuth } from './authContext'
import { authUserQueryKey } from './authKeys'

export function useSavedGame(gameId: number) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const mutation = useMutation({
    mutationFn: (nextSaved: boolean) => nextSaved ? saveProfileGame(gameId) : removeProfileGame(gameId),
    onMutate: async (nextSaved) => {
      await queryClient.cancelQueries({ queryKey: authUserQueryKey })
      const previous = queryClient.getQueryData<typeof user>(authUserQueryKey)
      const previousGames = queryClient.getQueryData<Awaited<ReturnType<typeof saveProfileGame>>>(['profileGames'])
      if (previous) queryClient.setQueryData(authUserQueryKey, { ...previous, savedGameIds: nextSaved ? [...new Set([...previous.savedGameIds, gameId])] : previous.savedGameIds.filter((id) => id !== gameId) })
      if (previousGames) queryClient.setQueryData(['profileGames'], nextSaved ? [...previousGames] : previousGames.filter((game) => game.bgg_id !== gameId))
      return { previous, previousGames }
    },
    onError: (_error, _nextSaved, context) => {
      if (getAccessToken() && context?.previous) queryClient.setQueryData(authUserQueryKey, context.previous)
      if (context?.previousGames) queryClient.setQueryData(['profileGames'], context.previousGames)
    },
    onSuccess: (games) => {
      queryClient.setQueryData(authUserQueryKey, (current: typeof user) => current ? { ...current, savedGameIds: games.map((game) => game.bgg_id) } : current)
      queryClient.setQueryData(['profileGames'], games)
    },
  })
  const saved = user?.savedGameIds.includes(gameId) ?? false
  return { saved, pending: mutation.isPending, toggle: () => {
    if (!user) { navigate('/sign-in', { state: { returnTo: `${location.pathname}${location.search}` } }); return }
    mutation.mutate(!saved)
  }, error: mutation.isError ? 'Could not update your shelf. Try again.' : '' }
}
