import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { Mascot } from "@/components/ui/Brand";
import AboutPage from "@/pages/AboutPage";
import ArtPage from "@/pages/ArtPage";
import GameDetailPage from "@/pages/GameDetailPage";
import GamesPage from "@/pages/GamesPage";
import HomePage from "@/pages/HomePage";
import NotFoundPage from "@/pages/NotFoundPage";
import PlayPage from "@/pages/PlayPage";

// The admin panel is its own chunk: visitors never download it.
const AdminApp = lazy(() => import("@/admin/AdminApp"));

function AdminFallback() {
  return (
    <div className="grid min-h-dvh place-items-center bg-royal-600">
      <Mascot hop className="h-28 w-auto" />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="games" element={<GamesPage />} />
        <Route path="games/:gameId" element={<GameDetailPage />} />
        <Route path="art" element={<ArtPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="play/:gameId" element={<PlayPage />} />
      <Route
        path="admin/*"
        element={
          <Suspense fallback={<AdminFallback />}>
            <AdminApp />
          </Suspense>
        }
      />
    </Routes>
  );
}
