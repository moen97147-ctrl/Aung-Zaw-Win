import { useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppProvider, useApp } from './contexts/AppContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ComparePage } from './pages/ComparePage';
import { SolutionsPage } from './pages/SolutionsPage';
import { SolutionDetailPage } from './pages/SolutionDetailPage';
import { ServicesPage } from './pages/ServicesPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { DownloadsPage } from './pages/DownloadsPage';
import { CalculatorsPage } from './pages/CalculatorsPage';
import { AboutPage } from './pages/AboutPage';
import { NewsPage } from './pages/NewsPage';
import { ArticleDetailPage } from './pages/ArticleDetailPage';
import { QuotePage } from './pages/QuotePage';
import { ContactPage } from './pages/ContactPage';
import { CareersPage } from './pages/CareersPage';
import { JobDetailPage } from './pages/JobDetailPage';
import { CareerApplyPage } from './pages/CareerApplyPage';
import { CareerSuccessPage } from './pages/CareerSuccessPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { trackPageVisit } from './services/api';

const VISITOR_ID_KEY = 'xt_visitor_id';
let fallbackVisitorId = '';

function getOrCreateVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const created = `v_${Date.now().toString(36)}_${Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 10)}`;
    localStorage.setItem(VISITOR_ID_KEY, created);
    return created;
  } catch {
    if (!fallbackVisitorId) {
      fallbackVisitorId = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    }
    return fallbackVisitorId;
  }
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function VisitTracker() {
  const { pathname } = useLocation();
  const { lang } = useApp();
  const lastTrackedRef = useRef<{ path: string; ts: number }>({ path: '', ts: 0 });
  const langRef = useRef(lang);
  langRef.current = lang;

  useEffect(() => {
    if (pathname.startsWith('/admin')) return;

    const now = Date.now();
    if (lastTrackedRef.current.path === pathname && now - lastTrackedRef.current.ts < 15000) {
      return;
    }

    const timer = window.setTimeout(() => {
      lastTrackedRef.current = { path: pathname, ts: Date.now() };
      void trackPageVisit({
        visitorId: getOrCreateVisitorId(),
        pagePath: pathname || '/',
        pageTitle: document.title || '',
        referrer: document.referrer || '',
        lang: langRef.current,
      });
    }, 450);

    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <ScrollToTop />
          <VisitTracker />
          <Routes>
            <Route path="/" element={<PublicRoute><HomePage /></PublicRoute>} />
            <Route path="/products" element={<PublicRoute><ProductsPage /></PublicRoute>} />
            <Route path="/products/:slug" element={<PublicRoute><ProductDetailPage /></PublicRoute>} />
            <Route path="/compare" element={<PublicRoute><ComparePage /></PublicRoute>} />
            <Route path="/solutions" element={<PublicRoute><SolutionsPage /></PublicRoute>} />
            <Route path="/solutions/:slug" element={<PublicRoute><SolutionDetailPage /></PublicRoute>} />
            <Route path="/services" element={<PublicRoute><ServicesPage /></PublicRoute>} />
            <Route path="/services/:slug" element={<PublicRoute><ServicesPage /></PublicRoute>} />
            <Route path="/projects" element={<PublicRoute><ProjectsPage /></PublicRoute>} />
            <Route path="/downloads" element={<PublicRoute><DownloadsPage /></PublicRoute>} />
            <Route path="/calculators" element={<PublicRoute><CalculatorsPage /></PublicRoute>} />
            <Route path="/about" element={<PublicRoute><AboutPage /></PublicRoute>} />
            <Route path="/news" element={<PublicRoute><NewsPage /></PublicRoute>} />
            <Route path="/news/:slug" element={<PublicRoute><ArticleDetailPage /></PublicRoute>} />
            <Route path="/quote" element={<PublicRoute><QuotePage /></PublicRoute>} />
            <Route path="/contact" element={<PublicRoute><ContactPage /></PublicRoute>} />
            <Route path="/careers" element={<PublicRoute><CareersPage /></PublicRoute>} />
            <Route path="/careers/positions" element={<PublicRoute><CareersPage /></PublicRoute>} />
            <Route path="/careers/positions/:id" element={<PublicRoute><JobDetailPage /></PublicRoute>} />
            <Route path="/careers/apply" element={<PublicRoute><CareerApplyPage /></PublicRoute>} />
            <Route path="/careers/apply/:positionId" element={<PublicRoute><CareerApplyPage /></PublicRoute>} />
            <Route path="/careers/success" element={<PublicRoute><CareerSuccessPage /></PublicRoute>} />
            <Route path="/admin/*" element={<AdminDashboardPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
