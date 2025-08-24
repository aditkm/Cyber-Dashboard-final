import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './app/store';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { Layout } from './components/layout/Layout';
import { LoginPage } from './pages/auth/LoginPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { GRCPage } from './pages/grc/GRCPage';
import { SIEMPage } from './pages/siem/SIEMPage';
import { EDRPage } from './pages/edr/EDRPage';
import { VulnerabilityPage } from './pages/vuln/VulnerabilityPage';
import { PrivacyPage } from './pages/privacy/PrivacyPage';
import { AuditPage } from './pages/audit/AuditPage';
import { AdminPage } from './pages/admin/AdminPage';
import { Toaster } from './components/ui/Toaster';
import './index.css';

function App() {
  return (
    <Provider store={store}>
      <AuthProvider>
        <Router>
          <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/*"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Routes>
                        <Route path="/" element={<Navigate to="/dashboard" replace />} />
                        <Route path="/dashboard" element={<DashboardPage />} />
                        <Route path="/grc/*" element={<GRCPage />} />
                        <Route path="/siem" element={<SIEMPage />} />
                        <Route path="/edr" element={<EDRPage />} />
                        <Route path="/vulnerabilities" element={<VulnerabilityPage />} />
                        <Route path="/privacy/*" element={<PrivacyPage />} />
                        <Route path="/audit" element={<AuditPage />} />
                        <Route 
                          path="/admin/*" 
                          element={
                            <ProtectedRoute requiredPermissions={['users:read']}>
                              <AdminPage />
                            </ProtectedRoute>
                          } 
                        />
                      </Routes>
                    </Layout>
                  </ProtectedRoute>
                }
              />
            </Routes>
            <Toaster />
          </div>
        </Router>
      </AuthProvider>
    </Provider>
  );
}

export default App;