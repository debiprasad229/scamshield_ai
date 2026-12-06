import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "@/components/common/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { AuthProvider } from "@/contexts/AuthContext";
import { DashboardPage } from "@/pages/DashboardPage";
import { EmailAnalyzerPage } from "@/pages/EmailAnalyzerPage";
import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";
import { LandingPage } from "@/pages/LandingPage";
import { LoginPage } from "@/pages/LoginPage";
import { MessageScannerPage } from "@/pages/MessageScannerPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PreventionCenterPage } from "@/pages/PreventionCenterPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { ReportsPage } from "@/pages/ReportsPage";
import { ScanHistoryPage } from "@/pages/ScanHistoryPage";
import { ScreenshotAnalyzerPage } from "@/pages/ScreenshotAnalyzerPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { UrlScannerPage } from "@/pages/UrlScannerPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            <Route element={<AppLayout />}>
              <Route path="/scanner/message" element={<MessageScannerPage />} />
              <Route path="/scanner/url" element={<UrlScannerPage />} />
              <Route path="/scanner/email" element={<EmailAnalyzerPage />} />
              <Route path="/scanner/screenshot" element={<ScreenshotAnalyzerPage />} />
              <Route path="/prevention" element={<PreventionCenterPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/history" element={<ScanHistoryPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
