import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import './App.css';
import Navbar from './components/Navbar/Navbar';
import Footer from './components/Footer/Footer';
import GlobalTranslator from './components/GlobalTranslator/GlobalTranslator';
import PrivateRoute from './components/PrivateRoute';
import Home from './pages/Home/Home';
import About from './pages/About/About';
import Dashboard from './pages/Dashboard/Dashboard';
import FarmerDashboard from './pages/Dashboard/FarmerDashboard';
import BuyerDashboard from './pages/BuyerDashboard/BuyerDashboard';
import StoreDashboard from './pages/StoreDashboard/StoreDashboard';
import TransporterDashboard from './pages/TransporterDashboard/TransporterDashboard';
import LivePrice from './pages/LivePrice/LivePrice';
import Prediction from './pages/Prediction/Prediction';
import AgenticYield from './pages/AgenticYield/AgenticYield';
import WeatherCenter from './pages/WeatherCenter/WeatherCenter';
import FarmingAdvisor from './pages/FarmingAdvisor/FarmingAdvisor';
import Storage from './pages/Storage/Storage';
import Transport from './pages/Transport/Transport';
import Buyers from './pages/Buyers/Buyers';
import Analysis from './pages/Analysis/Analysis';
import PriceAlert from './pages/PriceAlert/PriceAlert';
import AdminPanel from './pages/AdminPanel/AdminPanel';
import QualityDetector from './pages/QualityDetector/QualityDetector';
import SoilAdvisor from './pages/SoilAdvisor/SoilAdvisor';
import FeatureHub from './pages/FeatureHub/FeatureHub';
import SDG from './pages/SDG/SDG';
import WorkerHub from './pages/WorkerHub';
import EquipmentHub from './pages/EquipmentHub';
import LocalCropProducts from './pages/LocalCropProducts';
import LocalShopDashboard from './pages/LocalShopDashboard';
import AccountNetwork from './pages/AccountNetwork/AccountNetwork';
import FarmerNews from './pages/FarmerNews/FarmerNews';
// role-specific placeholders
import SearchCrops from './pages/SearchCrops';
import Orders from './pages/Orders';
import TransportRequests from './pages/TransportRequests';
import MyBookings from './pages/MyBookings';
import MyWarehouse from './pages/MyWarehouse';
import StorageRequests from './pages/StorageRequests';
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import StoreRegister from './pages/Auth/StoreRegister';
import Profile from './pages/Profile/Profile';
import AIAssistantWidget from './components/AIAssistantWidget/AIAssistantWidget';
import { FEATURE_CATALOG, FEATURE_SECTIONS } from './config/featureCatalog';
import { getFrequentLocalizedStrings, prewarmLocalizedStrings } from './hooks/useLocalizedStrings';

const AUTH_ROUTES = ['/login', '/register', '/store-register'];
const PREWARM_CORE_STRINGS = [
  'Home',
  'Dashboard',
  'Feature Hub',
  'SDG Impact',
  'Admin Panel',
  'Live Prices',
  'Price Predictor',
  'Weather Center',
  'Storage',
  'Transport',
  'Buyers',
  'Orders',
  'My Bookings',
  'My Warehouse',
  'Search Crops',
  'Price Alerts',
  'Farming Advisor',
  'Soil AI',
  'Quality Detector',
  'Prediction',
  'Worker Hub',
  'Equipment Hub',
  'Local Crop Products',
  'CenFriend',
  'Profile',
  'Login',
  'Register',
  'Refresh',
  'Loading',
  'Search',
  'Clear',
  'Retry',
];

const PREWARM_FEATURE_STRINGS = [
  ...FEATURE_SECTIONS.flatMap((section) => [section.title, section.subtitle]),
  ...FEATURE_CATALOG.flatMap((feature) => [feature.name, feature.description]),
];

const PREWARM_UI_STRINGS = Array.from(new Set([...PREWARM_CORE_STRINGS, ...PREWARM_FEATURE_STRINGS]));

function AppLayout() {
  const location = useLocation();
  const isAuthPage = AUTH_ROUTES.includes(location.pathname);

  return (
    <div className={`app-shell ${isAuthPage ? 'app-shell-auth' : ''}`}>
      <div className="app-shell__backdrop" aria-hidden="true" />
      <Navbar />
      <main className={`app-main ${isAuthPage ? 'app-main--auth' : ''}`}>
        <div className={`app-page-base ${isAuthPage ? 'app-page-base--auth' : ''}`}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/store-register" element={<StoreRegister />} />
            <Route
              path="/profile"
              element={
                <PrivateRoute>
                  <Profile />
                </PrivateRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/farmer-dashboard"
              element={
                <PrivateRoute allowedRoles={['farmer']}>
                  <FarmerDashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/buyer-dashboard"
              element={
                <PrivateRoute allowedRoles={['buyer']}>
                  <BuyerDashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/transporter-dashboard"
              element={
                <PrivateRoute allowedRoles={['transporter']}>
                  <TransporterDashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/store-dashboard"
              element={
                <PrivateRoute allowedRoles={['store']}>
                  <StoreDashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/live-price"
              element={
                <PrivateRoute>
                  <LivePrice />
                </PrivateRoute>
              }
            />
            <Route
              path="/prediction"
              element={
                <PrivateRoute>
                  <Prediction />
                </PrivateRoute>
              }
            />
            <Route
              path="/agentic-yield"
              element={
                <PrivateRoute>
                  <AgenticYield />
                </PrivateRoute>
              }
            />
            <Route
              path="/weather-center"
              element={
                <PrivateRoute>
                  <WeatherCenter />
                </PrivateRoute>
              }
            />
            <Route path="/price-predictor" element={<Prediction />} />
            <Route path="/farming-advisor" element={<FarmingAdvisor />} />
            <Route
              path="/storage"
              element={
                <PrivateRoute>
                  <Storage />
                </PrivateRoute>
              }
            />
            <Route
              path="/transport"
              element={
                <PrivateRoute>
                  <Transport />
                </PrivateRoute>
              }
            />
            <Route
              path="/buyers"
              element={
                <PrivateRoute>
                  <Buyers />
                </PrivateRoute>
              }
            />
            <Route
              path="/analysis"
              element={
                <PrivateRoute>
                  <Analysis />
                </PrivateRoute>
              }
            />
            <Route
              path="/price-alert"
              element={
                <PrivateRoute>
                  <PriceAlert />
                </PrivateRoute>
              }
            />
            <Route
              path="/admin-panel"
              element={
                <PrivateRoute allowedRoles={['admin']}>
                  <AdminPanel />
                </PrivateRoute>
              }
            />
            <Route
              path="/quality-detector"
              element={
                <PrivateRoute>
                  <QualityDetector />
                </PrivateRoute>
              }
            />
            <Route
              path="/soil-advisor"
              element={
                <PrivateRoute>
                  <SoilAdvisor />
                </PrivateRoute>
              }
            />
            <Route
              path="/feature-hub"
              element={
                <PrivateRoute>
                  <FeatureHub />
                </PrivateRoute>
              }
            />
            <Route
              path="/sdg"
              element={
                <PrivateRoute>
                  <SDG />
                </PrivateRoute>
              }
            />
            <Route
              path="/worker-hub"
              element={
                <PrivateRoute allowedRoles={['farmer', 'worker', 'admin']}>
                  <WorkerHub />
                </PrivateRoute>
              }
            />
            <Route
              path="/equipment-hub"
              element={
                <PrivateRoute allowedRoles={['farmer', 'equipment_owner', 'admin']}>
                  <EquipmentHub />
                </PrivateRoute>
              }
            />
            <Route
              path="/local-shop-dashboard"
              element={
                <PrivateRoute allowedRoles={['local_buyer', 'admin']}>
                  <LocalShopDashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/local-crop-products"
              element={
                <PrivateRoute allowedRoles={['local_buyer', 'buyer', 'farmer', 'admin']}>
                  <LocalCropProducts />
                </PrivateRoute>
              }
            />
            <Route path="/search-crops" element={<PrivateRoute><SearchCrops /></PrivateRoute>} />
            <Route path="/orders" element={<PrivateRoute><Orders /></PrivateRoute>} />
            <Route path="/transport-requests" element={<PrivateRoute><TransportRequests /></PrivateRoute>} />
            <Route path="/my-bookings" element={<PrivateRoute><MyBookings /></PrivateRoute>} />
            <Route path="/my-warehouse" element={<PrivateRoute><MyWarehouse /></PrivateRoute>} />
            <Route path="/storage-requests" element={<PrivateRoute><StorageRequests /></PrivateRoute>} />
            <Route
              path="/account-network"
              element={
                <PrivateRoute>
                  <AccountNetwork />
                </PrivateRoute>
              }
            />
            <Route
              path="/kisan-news"
              element={
                <PrivateRoute>
                  <FarmerNews />
                </PrivateRoute>
              }
            />
          </Routes>
        </div>
      </main>
      {!isAuthPage && <Footer />}
      <AIAssistantWidget />
    </div>
  );
}



function App() {
  const normalizeAppLanguage = (value) => {
    const next = String(value || '').toLowerCase();
    if (next === 'hi' || next === 'en') return next;
    return 'en';
  };

  const [appLanguage, setAppLanguage] = useState(() => {
    const saved = localStorage.getItem('selectedLanguage') || 'en';
    const normalized = normalizeAppLanguage(saved);
    if (normalized !== saved) {
      localStorage.setItem('selectedLanguage', normalized);
    }
    return normalized;
  });

  useEffect(() => {
    const handleLanguageChange = (event) => {
      const next = normalizeAppLanguage(event?.detail?.language || localStorage.getItem('selectedLanguage') || 'en');
      localStorage.setItem('selectedLanguage', next);
      setAppLanguage(next);
    };

    window.addEventListener('languageChange', handleLanguageChange);
    return () => window.removeEventListener('languageChange', handleLanguageChange);
  }, []);

  useEffect(() => {
    const frequentStrings = getFrequentLocalizedStrings(appLanguage, 120);
    const prioritizedStrings = Array.from(new Set([...frequentStrings, ...PREWARM_UI_STRINGS]));
    prewarmLocalizedStrings(prioritizedStrings, appLanguage);
  }, [appLanguage]);

  return (
    <Router>
      <GlobalTranslator key={`translator-${appLanguage}`} />
      <AppLayout key={`layout-${appLanguage}`} />
    </Router>
  );
}

export default App;
