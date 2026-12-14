import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './Pages/HomePage.tsx';
import MainLayout from './Layout/MainLayout.tsx';
import Goats from './Pages/goats.jsx';
import ImageGalleryComponent from './Pages/DesignGallery.tsx';
import SubmitArt from './Pages/SubmitArt.tsx';
import TvArtReview from './Pages/TvArtReview.tsx';
import Flyers from './Pages/Flyers.tsx';
import FlyerOrders from './Pages/FlyerOrders.tsx';
import './App.css';

// Shared by the browser (BrowserRouter) and the build-time prerender (StaticRouter).
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        <Route index element={<HomePage />} />
        <Route path="/people" element={<Goats />} />
        <Route path="/art" element={<ImageGalleryComponent />} />
        <Route path="/submit" element={<SubmitArt />} />
        <Route path="/tv-art" element={<TvArtReview />} />
        <Route path="/flyers" element={<Flyers />} />
        <Route path="/flyer-orders" element={<FlyerOrders />} />
        <Route path="/:toolSlug" element={<HomePage />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
