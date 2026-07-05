// App.tsx — Router setup

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from './components/Layout/AppShell';
import { HomePage } from './pages/HomePage';
import { UploadPage } from './pages/UploadPage';
import { ResultPage } from './pages/ResultPage';
import { DashboardPage } from './pages/DashboardPage';
import { WERReportPage } from './pages/WERReportPage';
import { LiveFeedPage } from './pages/LiveFeedPage';
import { PrivacyAuditPage } from './pages/PrivacyAuditPage';

export default function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/result/:jobId" element={<ResultPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/live-feed" element={<LiveFeedPage />} />
          <Route path="/privacy-audit" element={<PrivacyAuditPage />} />
          <Route path="/wer" element={<WERReportPage />} />
          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
