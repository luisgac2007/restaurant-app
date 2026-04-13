import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { ChefHat, ClipboardList } from 'lucide-react';
import CustomerMenu from './pages/CustomerMenu';
import WaiterDashboard from './pages/WaiterDashboard';
import KitchenKDS from './pages/KitchenKDS';
import CashierView from './pages/CashierView';
import LandingPage from './pages/LandingPage';
import AdminSecretPanel from './pages/AdminSecretPanel';
import AuthRoute from './components/AuthRoute';

function App() {
  const location = useLocation();
  const isCustomerRoute = location.pathname.startsWith('/menu');
  const isLandingPage = location.pathname === '/';

  return (
    <>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/menu/:tableId" element={<CustomerMenu />} />
        <Route path="/garzon" element={<WaiterDashboard />} />
        <Route path="/cocina" element={<AuthRoute roleName="kitchenPin"><KitchenKDS /></AuthRoute>} />
        <Route path="/caja" element={<AuthRoute roleName="cashierPin"><CashierView /></AuthRoute>} />
        <Route path="/admin-resto" element={<AuthRoute roleName="adminPin"><AdminSecretPanel /></AuthRoute>} />
      </Routes>

      {(!isCustomerRoute && !isLandingPage) && (
        <nav className="bottom-nav">
          <Link to="/garzon" className={`nav-item ${location.pathname === '/garzon' ? 'active' : ''}`}>
            <ClipboardList size={24} />
            <span>Garzón</span>
          </Link>
          <Link to="/cocina" className={`nav-item ${location.pathname === '/cocina' ? 'active' : ''}`}>
            <ChefHat size={24} />
            <span>Cocina</span>
          </Link>
          <Link to="/caja" className={`nav-item ${location.pathname === '/caja' ? 'active' : ''}`}>
            <ClipboardList size={24} />
            <span>Caja</span>
          </Link>
        </nav>
      )}
    </>
  );
}

export default App;
