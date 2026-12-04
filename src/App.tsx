// src/App.tsx
import { BrowserRouter, Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { AppProvider } from './context/ComparisonContext';
import { ComparePage } from './pages/ComparePage';
import { CountryDetailPage } from './pages/CountryDetailPage';
import { ExplorerPage } from './pages/ExplorerPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ShortlistPage } from './pages/ShortlistPage';

export function AppRoutes() {
  return (
    <AppProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<ExplorerPage />} />
          <Route path="country/:code" element={<CountryDetailPage />} />
          <Route path="compare" element={<ComparePage />} />
          <Route path="shortlist" element={<ShortlistPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AppProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}