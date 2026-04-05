import { useContext, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { getDashboardRouteForRole, normalizeRole } from '../../utils/roleRouting';
import './Footer.css';

const platformLinks = [
  { to: '/live-price', label: 'Live Prices' },
  { to: '/analysis', label: 'Market Analysis' },
  { to: '/prediction', label: 'Price Predictor' },
  { to: '/farming-advisor', label: 'AI Advisor' },
];

const operationsLinks = [
  { to: '/price-alert', label: 'Smart Alerts' },
  { to: '/buyers', label: 'Buyer Network' },
  { to: '/storage', label: 'Storage Access' },
  { to: '/transport', label: 'Transport Booking' },
];

const Footer = () => {
  const { user } = useContext(AuthContext);
  const role = normalizeRole(user?.role || 'farmer');
  const workspacePath = getDashboardRouteForRole(role);

  const accountLinks = useMemo(() => {
    if (user) {
      return [
        { to: workspacePath, label: 'Dashboard' },
        { to: '/profile', label: 'Profile' },
      ];
    }

    return [
      { to: '/dashboard', label: 'Dashboard' },
      { to: '/login', label: 'Login' },
      { to: '/register', label: 'Create Account' },
    ];
  }, [user, workspacePath]);

  return (
    <footer className="site-footer">
    <div className="site-footer__shell">
      <div className="site-footer__hero">
        <div className="site-footer__brand">
          <span className="site-footer__badge">CenAgri AI</span>
          <h2>Built for daily mandi decisions, not demo screens.</h2>
          <p>
            Track price movement, plan logistics, find buyers, and act faster with one
            connected agriculture workflow.
          </p>
        </div>

        <div className="site-footer__cta-panel">
          <p className="site-footer__cta-label">Start from the tools farmers actually use</p>
          <div className="site-footer__cta-links">
            <Link to="/live-price" className="site-footer__primary-link">
              Open Live Prices
            </Link>
            <Link to={workspacePath} className="site-footer__secondary-link">
              Go to Workspace
            </Link>
          </div>
          <p className="site-footer__meta">Real-time prices, AI guidance, transport, storage, and buyer workflows.</p>
        </div>
      </div>

      <div className="site-footer__grid">
        <div className="site-footer__column">
          <h3>Platform</h3>
          <div className="site-footer__link-list">
            {platformLinks.map((link) => (
              <Link key={link.to} to={link.to} className="site-footer__link">
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="site-footer__column">
          <h3>Operations</h3>
          <div className="site-footer__link-list">
            {operationsLinks.map((link) => (
              <Link key={link.to} to={link.to} className="site-footer__link">
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="site-footer__column">
          <h3>Account</h3>
          <div className="site-footer__link-list">
            {accountLinks.map((link) => (
              <Link key={link.to} to={link.to} className="site-footer__link">
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="site-footer__column site-footer__column--about">
          <h3>About Us</h3>
          <p className="site-footer__about-copy">
            CenAgri AI helps farmers take better daily decisions with live mandi prices,
            AI recommendations, and connected storage, transport, and buyer workflows.
          </p>
          <div className="site-footer__link-list">
            <Link to="/about" className="site-footer__link">
              Learn More
            </Link>
            <a href="mailto:support@cenagri.ai" className="site-footer__link">
              support@cenagri.ai
            </a>
          </div>
        </div>

        <div className="site-footer__column site-footer__column--signal">
          <h3>Why this feels faster</h3>
          <ul className="site-footer__signal-list">
            <li>Smaller first-load market data with load more flow.</li>
            <li>Cache-backed pricing requests for quicker repeat visits.</li>
            <li>Role-specific workspace paths for farmers, buyers, stores, and transporters.</li>
          </ul>
        </div>
      </div>

      <div className="site-footer__bottom">
        <p>© {new Date().getFullYear()} CenAgri AI</p>
        <div className="site-footer__bottom-links">
          <Link to="/">Home</Link>
          <Link to="/about">About</Link>
          <Link to="/farming-advisor">AI Advisor</Link>
          <Link to="/price-alert">Alerts</Link>
        </div>
      </div>
    </div>
  </footer>
  );
};

export default Footer;
