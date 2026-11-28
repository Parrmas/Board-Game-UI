import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { Placeholder } from "./routes/Placeholder";
import { StylesPage } from "./routes/StylesPage";
import { GamesPage } from "./features/games/GamesPage";
import { GameDetailPage } from "./features/games/GameDetailPage";
import { AuthProvider } from "./features/auth/AuthProvider";
import { SignInPage } from "./features/auth/SignInPage";
import { ShelfPage } from "./features/auth/ShelfPage";
import { HomePage } from "./features/home/HomePage";
import { StatsPage } from "./features/stats/StatsPage";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

function NotFound() {
  return (
    <Placeholder
      title="Page not found"
      description="That page isn’t in this library."
    />
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<HomePage />} />
              <Route path="games" element={<GamesPage />} />
              <Route path="games/:id" element={<GameDetailPage />} />
              <Route path="stats" element={<StatsPage />} />
              <Route
                path="developers"
                element={<Placeholder title="For developers" />}
              />
              <Route path="sign-in" element={<SignInPage />} />
              <Route path="shelf" element={<ShelfPage />} />
              <Route path="_styles" element={<StylesPage />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
