import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import * as api from '../../services/api';
import { getDashboardRouteForRole } from '../../utils/roleRouting';
import AuthLocationField from './AuthLocationField';
import './Auth.css';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    user_type: 'farmer',
    business_name: '',
    location: '',
    gst_number: '',
    vehicle_type: '',
    license_number: '',
    farm_size: ''
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const userTypes = [
    { value: 'farmer', label: '🌾 Kisan (Farmer)', description: 'Fasal ugao aur seedha becho' },
    { value: 'buyer', label: '🛒 Buyer', description: 'Krishi products kharido' },
    { value: 'local_buyer', label: '🧺 Local Crop Shop', description: 'Location ke hisab se local crop products kharido' },
    { value: 'worker', label: '👷 Farm Worker', description: 'Kheti kaam ki seva do' },
    { value: 'equipment_owner', label: '🚜 Yantra Owner', description: 'Machine list karo aur rent par do' },
    { value: 'transporter', label: '🚛 Transporter', description: 'Samaan transport service do' },
    { value: 'store', label: '🏬 Store Owner', description: 'Storage ya agri store manage karo' }
  ];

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
      const registerData = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        user_type: formData.user_type,
        business_name: formData.business_name || null,
        location: formData.location || null,
        gst_number: formData.gst_number || null,
        vehicle_type: formData.vehicle_type || null,
        license_number: formData.license_number || null,
        farm_size: formData.farm_size ? parseFloat(formData.farm_size) : null
      };

      console.log('[REGISTER] Sending registration data:', { 
        ...registerData, 
        password: '***',
        user_type: registerData.user_type  // Explicitly log the role
      });

      const response = await api.register(registerData);
      
      console.log('[REGISTER] Got response:', {
        access_token: response.access_token ? '***' : 'missing',
        role: response.role,
        user_type: response.user?.user_type,
        user_id: response.user?.id,
        user_name: response.user?.name
      });

      if (response && response.access_token && response.user) {
        const user = response.user;
        // IMPORTANT: Prefer response.role > user.user_type > formData.user_type
        const role = response.role || user.user_type || formData.user_type;
        
        if (!role || role === undefined || role === null) {
          console.error('[REGISTER] ✗ No role found in response!', { response_role: response.role, user_type: user.user_type, formData_type: formData.user_type });
          setError('❌ Registration error: Role not properly saved. Please contact support.');
          setLoading(false);
          return;
        }
        
        console.log('[REGISTER] ✓ Role resolved to:', role, '| From:', {
          response_role: response.role,
          user_type: user.user_type,
          formData_type: formData.user_type
        });
        
        login({
          id: user.id,
          email: user.email,
          name: user.name,
          location: user.location || '',
          role: role,  // This is what gets normalized by AuthContext
        }, response.access_token);
        
        console.log('[REGISTER] ✓ Login successful, redirecting to:', getDashboardRouteForRole(role));
        navigate(getDashboardRouteForRole(role));
      } else {
        console.error('[REGISTER] ✗ Invalid response structure:', response);
        setError('❌ Registration failed: Server returned invalid data. Please try again.');
      }
    } catch (err) {
      console.error('[REGISTER] ✗ Error:', err);
      
      let errorMessage = 'Registration failed. Please try again.';
      
      if (err.response?.status === 400) {
        errorMessage = `❌ ${err.response.data?.detail || 'Invalid data provided'}`;
      } else if (err.response?.status === 409) {
        errorMessage = '❌ Email already registered. Try logging in instead.';
      } else if (err.response?.status === 503) {
        errorMessage = `⚠️ ${err.response.data?.detail || 'Server temporarily unavailable. Please try again in a moment.'}`;
      } else if (err.response?.status === 500) {
        errorMessage = `❌ Server error: ${err.response.data?.detail || 'Something went wrong'}`;
      } else if (err.code === 'ECONNREFUSED') {
        errorMessage = '❌ Cannot connect to server. Make sure the backend is running on port 8000.';
      } else if (err.message) {
        errorMessage = `❌ ${err.message}`;
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const renderAdditionalFields = () => {
    switch (formData.user_type) {
      case 'farmer':
        return (
          <div className="auth-form-grid auth-form-grid--two">
            <div className="auth-field">
              <label>Farm Size (acre mein)</label>
              <input
                type="number"
                name="farm_size"
                placeholder="Jaise: 2.5"
                value={formData.farm_size}
                onChange={handleInputChange}
              />
              <p className="auth-field-hint">Aapke paas kitni zameen hai? Isse dashboard suggestions better hoti hain.</p>
            </div>
            <AuthLocationField
              label="Gaon / Location"
              name="location"
              placeholder="Jaise: Supaul, Bihar"
              value={formData.location}
              onChange={handleInputChange}
              disabled={loading}
            />
          </div>
        );

      case 'buyer':
        return (
          <div className="auth-form-grid auth-form-grid--two">
            <div className="auth-field">
              <label>Business Name</label>
              <input
                type="text"
                name="business_name"
                placeholder="Business name"
                value={formData.business_name}
                onChange={handleInputChange}
              />
            </div>
            <AuthLocationField
              label="Location"
              name="location"
              placeholder="Business location"
              value={formData.location}
              onChange={handleInputChange}
              disabled={loading}
            />
          </div>
        );

      case 'local_buyer':
        return (
          <div className="auth-form-grid auth-form-grid--two">
            <div className="auth-field">
              <label>Business Name</label>
              <input
                type="text"
                name="business_name"
                placeholder="Crop shop name"
                value={formData.business_name}
                onChange={handleInputChange}
              />
            </div>
            <AuthLocationField
              label="Location"
              name="location"
              placeholder="Local market location"
              value={formData.location}
              onChange={handleInputChange}
              disabled={loading}
            />
          </div>
        );

      case 'worker':
        return (
          <div className="auth-form-grid auth-form-grid--two">
            <div className="auth-field">
              <label>Primary Skill</label>
              <input
                type="text"
                name="business_name"
                placeholder="Harvesting / Irrigation / Spraying"
                value={formData.business_name}
                onChange={handleInputChange}
              />
            </div>
            <AuthLocationField
              label="Location"
              name="location"
              placeholder="Your service location"
              value={formData.location}
              onChange={handleInputChange}
              disabled={loading}
            />
          </div>
        );

      case 'equipment_owner':
        return (
          <div className="auth-form-grid auth-form-grid--two">
            <div className="auth-field">
              <label>Equipment Business Name</label>
              <input
                type="text"
                name="business_name"
                placeholder="Equipment rental business"
                value={formData.business_name}
                onChange={handleInputChange}
              />
            </div>
            <AuthLocationField
              label="Location"
              name="location"
              placeholder="Equipment service location"
              value={formData.location}
              onChange={handleInputChange}
              disabled={loading}
            />
            <div className="auth-field auth-field--span-2">
              <label>License Number (Optional)</label>
              <input
                type="text"
                name="license_number"
                placeholder="Rental or machine license"
                value={formData.license_number}
                onChange={handleInputChange}
              />
            </div>
          </div>
        );

      case 'transporter':
        return (
          <div className="auth-form-grid auth-form-grid--two">
            <div className="auth-field">
              <label>Business Name</label>
              <input
                type="text"
                name="business_name"
                placeholder="Business name"
                value={formData.business_name}
                onChange={handleInputChange}
              />
            </div>
            <div className="auth-field">
              <label>Vehicle Type</label>
              <select
                name="vehicle_type"
                value={formData.vehicle_type}
                onChange={handleInputChange}
              >
                <option value="">Select vehicle type</option>
                <option value="truck">Truck</option>
                <option value="mini-truck">Mini Truck</option>
                <option value="pickup">Pickup</option>
                <option value="tractor">Tractor</option>
                <option value="tempo">Tempo</option>
              </select>
            </div>
            <div className="auth-field auth-field--span-2">
              <label>License Number</label>
              <input
                type="text"
                name="license_number"
                placeholder="License number"
                value={formData.license_number}
                onChange={handleInputChange}
              />
            </div>
          </div>
        );

      case 'store':
        return (
          <div className="auth-form-grid auth-form-grid--two">
            <div className="auth-field">
              <label>Business Name</label>
              <input
                type="text"
                name="business_name"
                placeholder="Store or warehouse name"
                value={formData.business_name}
                onChange={handleInputChange}
              />
            </div>
            <AuthLocationField
              label="Location"
              name="location"
              placeholder="Store location"
              value={formData.location}
              onChange={handleInputChange}
              disabled={loading}
            />
            <div className="auth-field auth-field--span-2">
              <label>GST Number (Optional)</label>
              <input
                type="text"
                name="gst_number"
                placeholder="GST number"
                value={formData.gst_number}
                onChange={handleInputChange}
              />
              <p className="auth-field-hint">You can leave this blank and add/update it later.</p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <section className="auth-shell">
      <div className="auth-panel auth-panel--hero auth-panel--hero-alt">
        <Link to="/" className="auth-back-link">
          ← Back to home
        </Link>
        <span className="auth-eyebrow">New account</span>
        <h1 className="auth-hero-title">Apni role ke hisab se farming workflow join karo.</h1>
        <p className="auth-hero-copy">
          Kisan, buyer, transporter sab ek hi system use karte hain, lekin signup ke baad har role ko alag focused workspace milta hai.
        </p>
        <div className="auth-insight-card auth-insight-card--soft">
          <h2>Shuru se kya milega</h2>
          <ul className="auth-feature-list">
            <li>Live mandi bhav aur agle din ka rate prediction</li>
            <li>Alerts, transport, storage aur buyer workflows</li>
            <li>Registration ke turant baad role-based navigation</li>
          </ul>
        </div>
      </div>

      <div className="auth-panel auth-panel--form auth-panel--wide">
        <form onSubmit={handleSubmit} className="auth-card">
          <div className="auth-card__header auth-card__header--stacked">
            <div>
              <span className="auth-card__kicker">Get started</span>
              <h2>Apna account banao</h2>
              <p>Wahi role chuno jo aapka kaam farming chain mein best represent karta hai.</p>
            </div>
          </div>

          {error && <div className="auth-alert auth-alert--error">{error}</div>}

          <div className="auth-role-grid">
            {userTypes.map((type) => (
              <label
                key={type.value}
                className={`auth-role-card ${formData.user_type === type.value ? 'auth-role-card--active' : ''}`}
              >
                <input
                  type="radio"
                  name="user_type"
                  value={type.value}
                  checked={formData.user_type === type.value}
                  onChange={handleInputChange}
                />
                <span className="auth-role-card__title">{type.label}</span>
                <span className="auth-role-card__copy">{type.description}</span>
              </label>
            ))}
          </div>

          <div className="auth-form-grid auth-form-grid--two">
            <div className="auth-field">
              <label>Pura Naam *</label>
              <input
                type="text"
                name="name"
                required
                disabled={loading}
                placeholder="Aapka pura naam"
                value={formData.name}
                onChange={handleInputChange}
              />
            </div>
            <div className="auth-field">
              <label>Email Address *</label>
              <input
                type="email"
                name="email"
                required
                disabled={loading}
                placeholder="aapka@email.com"
                value={formData.email}
                onChange={handleInputChange}
              />
            </div>
            <div className="auth-field">
              <label>Phone Number *</label>
              <input
                type="tel"
                name="phone"
                required
                disabled={loading}
                placeholder="10 digit mobile number"
                value={formData.phone}
                onChange={handleInputChange}
              />
            </div>
            <div className="auth-field">
              <label>Password *</label>
              <input
                type="password"
                name="password"
                required
                disabled={loading}
                placeholder="Strong password banao"
                value={formData.password}
                onChange={handleInputChange}
              />
            </div>
          </div>

          {formData.user_type && (
            <div className="auth-subsection">
              <div className="auth-subsection__header">
                <h3>Extra Zaroori Jankari</h3>
                <p>Is data se registration ke baad aapko sahi workspace milega.</p>
              </div>
              <div className="auth-form-grid">{renderAdditionalFields()}</div>
            </div>
          )}

          <button type="submit" disabled={loading} className="auth-submit auth-submit--primary">
            {loading ? '⟳ Account ban raha hai...' : 'Account Banao'}
          </button>

          <div className="auth-links-stack auth-links-stack--centered">
            <p>
              Pehle se account hai? <Link to="/login">Sign In</Link>
            </p>
          </div>
        </form>
      </div>
    </section>
  );
};

export default Register;
