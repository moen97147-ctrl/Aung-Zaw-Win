import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppProvider } from './contexts/AppContext';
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

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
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
