import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import ProjectPage from './pages/ProjectPage';
import NotFound from './pages/NotFound';

const FractolPage = lazy(() => import('./pages/FractolPage'));
const PushSwapPage = lazy(() => import('./pages/PushSwapPage'));
const WebservPage = lazy(() => import('./pages/WebservPage'));

function ScrollToTop() {
  const { pathname, state } = useLocation();
  useEffect(() => {
    if (!state?.scrollTo) window.scrollTo(0, 0);
  }, [pathname, state]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Navbar />
      <main>
        <Suspense fallback={<div className="page-loading" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/proje/:slug" element={<ProjectPage />} />
            <Route path="/demo/fractol" element={<FractolPage />} />
            <Route path="/demo/push-swap" element={<PushSwapPage />} />
            <Route path="/demo/webserv" element={<WebservPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </BrowserRouter>
  );
}
