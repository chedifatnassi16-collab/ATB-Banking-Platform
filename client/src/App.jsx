import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider, ClientSessionGuard } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import About from './pages/About';
import Services from './pages/Services';
import Dashboard from './pages/Dashboard';
import Branches from './pages/Branches';
import Contact from './pages/Contact';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import EspaceBancaire from './pages/EspaceBancaire';
import ClientLayout from './layouts/ClientLayout';
import AdminLayout from './layouts/AdminLayout';
import ClientHome from './pages/client/ClientHome';
import AccountPage from './pages/client/AccountPage';
import CardPage from './pages/client/CardPage';
import TransfersPage from './pages/client/TransfersPage';
import LoansPage from './pages/client/LoansPage';
import NotificationsPage from './pages/client/NotificationsPage';
import ProfilePage from './pages/client/ProfilePage';
import DemandesPage from './pages/client/DemandesPage';
import CompteCourantPage from './pages/client/CompteCourantPage';
import AdminHome from './pages/admin/AdminHome';
import AdminClients from './pages/admin/AdminClients';
import AdminRules from './pages/admin/AdminRules';
import AdminStats from './pages/admin/AdminStats';
import AdminRequests from './pages/admin/AdminRequests';

function PublicLayout({ children }) {
  return (
    <>
      <Navbar />
      <main>{children}</main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ClientSessionGuard />
        <Routes>
          <Route
            path="/"
            element={
              <PublicLayout>
                <Home />
              </PublicLayout>
            }
          />
          <Route
            path="/about"
            element={
              <PublicLayout>
                <About />
              </PublicLayout>
            }
          />
          <Route
            path="/services"
            element={
              <PublicLayout>
                <Services />
              </PublicLayout>
            }
          />
          <Route
            path="/dashboard"
            element={
              <PublicLayout>
                <Dashboard />
              </PublicLayout>
            }
          />
          <Route
            path="/branches"
            element={
              <PublicLayout>
                <Branches />
              </PublicLayout>
            }
          />
          <Route
            path="/contact"
            element={
              <PublicLayout>
                <Contact />
              </PublicLayout>
            }
          />

          <Route path="/login" element={<Login />} />
          <Route path="/espace-bancaire" element={<EspaceBancaire />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          <Route path="/client" element={<ClientLayout />}>
            <Route index element={<ClientHome />} />
            <Route path="compte" element={<AccountPage />} />
            <Route path="carte" element={<CardPage />} />
            <Route path="virements" element={<TransfersPage />} />
            <Route path="prets" element={<LoansPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="profil" element={<ProfilePage />} />
            <Route path="demandes" element={<DemandesPage />} />
            <Route path="compte-courant" element={<CompteCourantPage />} />
          </Route>

          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminHome />} />
            <Route path="demandes" element={<AdminRequests />} />
            <Route path="clients" element={<AdminClients />} />
            <Route path="regles" element={<AdminRules />} />
            <Route path="stats" element={<AdminStats />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
