import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { Placeholder } from './routes/Placeholder'
import { StylesPage } from './routes/StylesPage'
import { GamesPage } from './features/games/GamesPage'
import { GameDetailPage } from './features/games/GameDetailPage'

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
})

function NotFound() {
  return <Placeholder title="Page not found" description="That page isn’t in this library." />
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Navigate to="/games" replace />} />
            <Route path="games" element={<GamesPage />} />
            <Route path="games/:id" element={<GameDetailPage />} />
            <Route path="stats" element={<Placeholder title="Collection stats" />} />
            <Route path="developers" element={<Placeholder title="For developers" />} />
            <Route path="sign-in" element={<Placeholder title="Sign in" />} />
            <Route path="shelf" element={<Placeholder title="Your shelf" />} />
            <Route path="_styles" element={<StylesPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
