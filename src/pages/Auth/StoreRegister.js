import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import * as api from '../../services/api';
import { getDashboardRouteForRole, normalizeRole } from '../../utils/roleRouting';
import AuthLocationField from './AuthLocationField';
import './Auth.css';

const StoreRegister = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    user_type: 'store',
    business_name: '',
    store_type: '',
    location: '',
    gst_number: ''
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.register(formData);

      if (response && response.email) {
        const role = normalizeRole(response.user_type || formData.user_type);
        login({
          id: response.id,
          email: response.email,
          name: response.name,
          location: response.location || '',
          role,
        }, response.id ? String(response.id) : 'auth-token');

        navigate(getDashboardRouteForRole(role));
      }
    } catch (err) {
      console.error('Register error:', err);
      setError(err.response?.data?.detail || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-shell auth-shell--split">
      <div className="auth-panel auth-panel--hero auth-panel--hero-warehouse">
        <Link to="/" className="auth-back-link">
          ← Back to home
        </Link>
        <span className="auth-eyebrow">Storage business onboarding</span>
        <h1 className="auth-hero-title">Register your warehouse or agri-store for active demand.</h1>
        <p className="auth-hero-copy">
          Bring storage capacity, shop operations, and inbound requests into the same system used by farmers and transport partners.
        </p>
        <div className="auth-insight-card">
          <h2>Store owner workspace includes</h2>
          <ul className="auth-feature-list">
            <li>Storage request intake and warehouse overview</li>
            <li>Buyer and farmer coordination from one dashboard</li>
            <li>Faster handoff into transport and order workflows</li>
          </ul>
        </div>
      </div>

      <div className="auth-panel auth-panel--form">
        <form onSubmit={handleSubmit} className="auth-card">
          <div className="auth-card__header auth-card__header--stacked">
            <div>
              <span className="auth-card__kicker">Store registration</span>
              <h2>Create Store Account</h2>
              <p>Set up your storage business profile and open the store workspace.</p>
            </div>
          </div>

          {error && <div className="auth-alert auth-alert--error">{error}</div>}

          <div className="auth-form-grid auth-form-grid--two">
            <div className="auth-field">
              <label>Full Name</label>
              <input
                type="text"
                name="name"
                required
                disabled={loading}
                placeholder="Enter your full name"
                value={formData.name}
                onChange={handleInputChange}
              />
            </div>
            <div className="auth-field">
              <label>Email Address</label>
              <input
                type="email"
                name="email"
                required
                disabled={loading}
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleInputChange}
              />
            </div>
            <div className="auth-field">
              <label>Phone Number</label>
              <input
                type="text"
                name="phone"
                required
                disabled={loading}
                placeholder="Enter your phone number"
                value={formData.phone}
                onChange={handleInputChange}
              />
            </div>
            <div className="auth-field">
              <label>Password</label>
              <input
                type="password"
                name="password"
                required
                disabled={loading}
                placeholder="Choose a secure password"
                value={formData.password}
                onChange={handleInputChange}
              />
            </div>
            <div className="auth-field">
              <label>Store Name</label>
              <input
                type="text"
                name="business_name"
                required
                disabled={loading}
                placeholder="Enter your store name"
                value={formData.business_name}
                onChange={handleInputChange}
              />
            </div>
            <div className="auth-field">
              <label>Store Type</label>
              <select
                name="store_type"
                required
                disabled={loading}
                value={formData.store_type}
                onChange={handleInputChange}
              >
                <option value="">Select store type</option>
                <option value="seeds">Seeds & Fertilizers</option>
                <option value="equipment">Equipment</option>
                <option value="pesticides">Pesticides</option>
                <option value="general">General Store</option>
                <option value="cold-storage">Cold Storage</option>
              </select>
            </div>
            <AuthLocationField
              label="Location"
              name="location"
              placeholder="Enter store location"
              value={formData.location}
              onChange={handleInputChange}
              disabled={loading}
              required
            />
            <div className="auth-field">
              <label>GST Number (Optional)</label>
              <input
                type="text"
                name="gst_number"
                disabled={loading}
                placeholder="Enter GST number"
                value={formData.gst_number}
                onChange={handleInputChange}
              />
              <p className="auth-field-hint">You can leave this blank and add/update it later.</p>
            </div>
          </div>

          <button type="submit" disabled={loading} className="auth-submit auth-submit--primary">
            {loading ? '⟳ Creating account...' : 'Create Store Account'}
          </button>

          <div className="auth-links-stack auth-links-stack--centered">
            <p>
              Already have an account? <Link to="/login">Sign in</Link>
            </p>
          </div>
        </form>
      </div>
    </section>
  );
};

export default StoreRegister;
