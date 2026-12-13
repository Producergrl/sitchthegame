import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";
import ErrorBoundary from "@/components/ErrorBoundary";
import UnlockGate from "@/components/UnlockGate";
import Index from "./pages/Index";
import BrowseDecks from "./pages/BrowseDecks";
import DeckDetail from "./pages/DeckDetail";
import SessionSetup from "./pages/SessionSetup";
import PlaySessionRoute from "./components/PlaySessionRoute";
import Resources from "./pages/Resources";
import AdminPage from "./pages/AdminPage";
import StickerCollection from "./pages/StickerCollection";
import HowToPlay from "./pages/HowToPlay";
import AccessHelp from "./pages/AccessHelp";
import Legal from "./pages/Legal";
import Holiday from "./pages/Holiday";

import Demo from "./pages/Demo";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/demo" element={<Demo />} />
            <Route path="/legal" element={<Legal />} />
            <Route path="/privacy" element={<Legal />} />
            <Route path="/terms" element={<Legal />} />
            <Route path="/access-help" element={<AccessHelp />} />
            <Route path="/holiday" element={<Holiday />} />
            <Route element={<UnlockGate><Outlet /></UnlockGate>}>
              <Route path="/" element={<Index />} />
              <Route path="/decks" element={<BrowseDecks />} />
              <Route path="/decks/:deckId" element={<DeckDetail />} />
              <Route path="/session/setup" element={<SessionSetup />} />
              <Route path="/play" element={<PlaySessionRoute />} />
              <Route path="/resources" element={<Resources />} />
              <Route path="/stickers" element={<StickerCollection />} />
              <Route path="/how-to-play" element={<HowToPlay />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
