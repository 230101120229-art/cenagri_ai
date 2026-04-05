import { useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { normalizeRole } from '../../utils/roleRouting';
// import all specific dashboards
import FarmerDashboard from './FarmerDashboard';
import BuyerDashboard from '../BuyerDashboard/BuyerDashboard';
import StoreDashboard from '../StoreDashboard/StoreDashboard';
import TransporterDashboard from '../TransporterDashboard/TransporterDashboard';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  if (!user) return null;

  const role = normalizeRole(user.role || user.userType);

  switch (role) {
    case 'buyer':
      return <BuyerDashboard />;
    case 'store':
      return <StoreDashboard />;
    case 'transporter':
      return <TransporterDashboard />;
    case 'farmer':
    default:
      return <FarmerDashboard />;
  }
};

export default Dashboard;
