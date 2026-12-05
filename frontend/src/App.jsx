import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import WhatsAppButton from './components/WhatsAppButton';
import LiveToast from './components/LiveToast';
import HomePage from './pages/HomePage';
import RegisterSolarPage from './pages/RegisterSolarPage';
import SubsidyPage from './pages/SubsidyPage';
import CalculatorPage from './pages/CalculatorPage';
import ServicesPage from './pages/ServicesPage';
import TrackApplicationPage from './pages/TrackApplicationPage';
import AuthPage from './pages/AuthPage';
import AdminLoginPage from './pages/AdminLoginPage';
import CustomerDashboard from './pages/CustomerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import { PrivacyPolicyPage, TermsPage } from './pages/LegalPages';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-slate-50">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/register-solar" element={<RegisterSolarPage />} />
              <Route path="/subsidy" element={<SubsidyPage />} />
              <Route path="/calculator" element={<CalculatorPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/track" element={<TrackApplicationPage />} />
              <Route path="/login" element={<AuthPage initialMode="login" />} />
              <Route path="/register" element={<AuthPage initialMode="register" />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/dashboard" element={<CustomerDashboard />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/terms" element={<TermsPage />} />
            </Routes>
          </main>
          <Footer />
          <WhatsAppButton />
          <LiveToast />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
