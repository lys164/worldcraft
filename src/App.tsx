import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useWorldStore } from './store/useWorldStore';
import HomePage from './pages/HomePage';
import WorldMapPage from './pages/WorldMapPage';
import StoryPage from './pages/StoryPage';
import AdminPage from './pages/AdminPage';
import WorldMusicPlayer from './components/WorldMusicPlayer';

function AppContent() {
  const fetchWorlds = useWorldStore(s => s.fetchWorlds);

  useEffect(() => {
    fetchWorlds();
  }, [fetchWorlds]);

  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/world/:worldId" element={<WorldMapPage />} />
        <Route path="/world/:worldId/story/:storyId" element={<StoryPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
      <WorldMusicPlayer />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
