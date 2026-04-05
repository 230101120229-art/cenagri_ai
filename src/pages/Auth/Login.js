import { useState, useContext, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import * as api from '../../services/api';
import useAppLanguage from '../../hooks/useAppLanguage';
import { getDashboardRouteForRole, normalizeRole } from '../../utils/roleRouting';
import AgroMindLogo from '../../components/Brand/AgroMindLogo';
import './Auth.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [otpRequested, setOtpRequested] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const language = useAppLanguage();

  const queryParams = new URLSearchParams(location.search || '');
  const isSessionExpired = queryParams.get('session') === 'expired';
  const nextPath = queryParams.get('next');

  useEffect(() => {
    const params = new URLSearchParams(location.search || '');
    if (params.get('session') !== 'expired') {
      return;
    }

    params.delete('session');
    const next = params.toString();
    navigate(
      {
        pathname: '/login',
        search: next ? `?${next}` : '',
      },
      { replace: true }
    );
  }, [location.search, navigate]);

  const text = {
    en: {
      signIn: 'Sign in to your account',
      title: 'Run daily farm decisions from one workspace',
      subtitle: 'Track mandi prices, manage alerts, and use AI workflows without jumping across separate tools.',
      email: 'Email Address',
      password: 'Password',
      emailPlaceholder: 'Enter your email',
      passwordPlaceholder: 'Enter your password',
      signingIn: 'Signing in...',
      submit: 'Sign In',
      noAccount: "Don't have an account?",
      signup: 'Sign up here',
      storeOwner: 'Are you a store owner?',
      registerStore: 'Register your store',
      invalidCreds: 'Invalid email or password',
      forgotPassword: 'Forgot password?',
      forgotPasswordTitle: 'Reset your password',
      resetEmail: 'Account Email',
      resetPassword: 'New Password',
      resetConfirmPassword: 'Confirm New Password',
      resetOtp: 'OTP Code',
      requestOtp: 'Request OTP',
      otpRequested: 'OTP sent. Use the code to reset your password.',
      resetEmailRequired: 'Please enter your account email.',
      resetSubmit: 'Reset Password',
      resetSubmitting: 'Resetting...',
      resetSuccess: 'Password reset successful. Please login with your new password.',
      resetMismatch: 'New password and confirm password do not match.',
      resetPasswordLength: 'New password must be at least 6 characters.',
      resetOtpRequired: 'Please enter the OTP code.',
      returnHome: 'Back to home',
      accessTitle: 'What you get after login',
      accessItems: [
        'Live mandi prices with quicker repeat loads',
        'Role-based dashboards for farmer, buyer, storage, and transport work',
        'AI guidance for pricing, planning, and crop decisions'
      ],
      demoTitle: 'Quick demo account',
      demoEmail: 'Email',
      demoPassword: 'Password'
    },
    hi: {
      signIn: 'अपने खाते में साइन इन करें',
      title: 'एक ही वर्कस्पेस से रोज़ के कृषि निर्णय लें',
      subtitle: 'मंडी भाव, अलर्ट और AI टूल्स को अलग-अलग जगहों पर जाने बिना एक ही जगह से चलाएं।',
      email: 'ईमेल पता',
      password: 'पासवर्ड',
      emailPlaceholder: 'अपना ईमेल दर्ज करें',
      passwordPlaceholder: 'अपना पासवर्ड दर्ज करें',
      signingIn: 'साइन इन हो रहा है...',
      submit: 'साइन इन',
      noAccount: 'क्या आपका खाता नहीं है?',
      signup: 'यहां साइन अप करें',
      storeOwner: 'क्या आप स्टोर मालिक हैं?',
      registerStore: 'अपना स्टोर रजिस्टर करें',
      invalidCreds: 'ईमेल या पासवर्ड गलत है',
      forgotPassword: 'पासवर्ड भूल गए?',
      forgotPasswordTitle: 'अपना पासवर्ड रीसेट करें',
      resetEmail: 'अकाउंट ईमेल',
      resetPassword: 'नया पासवर्ड',
      resetConfirmPassword: 'नया पासवर्ड फिर से लिखें',
      resetOtp: 'OTP कोड',
      requestOtp: 'OTP भेजें',
      otpRequested: 'OTP भेज दिया गया है। अब कोड डालकर पासवर्ड रीसेट करें।',
      resetEmailRequired: 'कृपया अपना अकाउंट ईमेल दर्ज करें।',
      resetSubmit: 'पासवर्ड रीसेट करें',
      resetSubmitting: 'रीसेट हो रहा है...',
      resetSuccess: 'पासवर्ड सफलतापूर्वक रीसेट हुआ। अब नए पासवर्ड से लॉगिन करें।',
      resetMismatch: 'नया पासवर्ड और कन्फर्म पासवर्ड मेल नहीं खाते।',
      resetPasswordLength: 'नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।',
      resetOtpRequired: 'कृपया OTP कोड दर्ज करें।',
      returnHome: 'होम पर वापस जाएं',
      accessTitle: 'लॉगिन के बाद आपको क्या मिलेगा',
      accessItems: [
        'क्विक रिपीट लोड के साथ लाइव मंडी भाव',
        'किसान, खरीदार, स्टोरेज और ट्रांसपोर्ट के लिए अलग डैशबोर्ड',
        'प्राइसिंग, प्लानिंग और फसल निर्णयों के लिए AI सहायता'
      ],
      demoTitle: 'डेमो अकाउंट',
      demoEmail: 'ईमेल',
      demoPassword: 'पासवर्ड'
    }
  };

  const t = text[language] || text.en;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const normalizedEmail = String(email || '').trim().toLowerCase();

    try {
      const response = await api.login(normalizedEmail, password);
      
      if (response && response.access_token) {
        const role = normalizeRole(response.role);
        // Store full user object returned by backend (includes id, name, location, etc.)
        const backendUser = response.user || {};
        login({
          ...backendUser,
          id: backendUser.id,
          email: backendUser.email || normalizedEmail,
          name: backendUser.name || normalizedEmail.split('@')[0],
          location: backendUser.location || '',
          role,
        }, response.access_token);
        const decodedNextPath = nextPath ? decodeURIComponent(nextPath) : '';
        navigate(decodedNextPath || getDashboardRouteForRole(role));
      }
    } catch (err) {
      console.error('Login error:', err);
      const backendDetail = err?.response?.data?.detail;
      if (String(backendDetail || '').toLowerCase().includes('invalid credentials')) {
        setError(`${t.invalidCreds}. If you are a new user, please register first.`);
      } else {
        setError(backendDetail || t.invalidCreds);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setError('');
    setResetMessage('');

    const normalizedResetEmail = String(resetEmail || email || '').trim().toLowerCase();
    const otpCode = String(resetOtp || '').trim();
    const nextPassword = String(resetPassword || '').trim();
    const confirmPassword = String(resetConfirmPassword || '').trim();

    if (!normalizedResetEmail) {
      setError(t.resetEmailRequired);
      return;
    }
    if (nextPassword.length < 6) {
      setError(t.resetPasswordLength);
      return;
    }
    if (!otpCode) {
      setError(t.resetOtpRequired);
      return;
    }
    if (nextPassword !== confirmPassword) {
      setError(t.resetMismatch);
      return;
    }

    setResetLoading(true);
    try {
      await api.confirmPasswordResetOtp(normalizedResetEmail, otpCode, nextPassword);
      setResetMessage(t.resetSuccess);
      setResetOtp('');
      setResetPassword('');
      setResetConfirmPassword('');
      setOtpRequested(false);
      setShowForgotPassword(false);
      setEmail(normalizedResetEmail);
    } catch (err) {
      setError(err?.response?.data?.detail || t.invalidCreds);
    } finally {
      setResetLoading(false);
    }
  };

  const handleRequestOtp = async () => {
    setError('');
    setResetMessage('');

    const normalizedResetEmail = String(resetEmail || email || '').trim().toLowerCase();
    if (!normalizedResetEmail) {
      setError(t.resetEmailRequired);
      return;
    }

    setResetLoading(true);
    try {
      const response = await api.requestPasswordResetOtp(normalizedResetEmail);
      const otpFromApi = response?.data?.otp_code;
      setOtpRequested(true);
      setResetEmail(normalizedResetEmail);
      setResetMessage(otpFromApi ? `${t.otpRequested} OTP: ${otpFromApi}` : t.otpRequested);
    } catch (err) {
      setError(err?.response?.data?.detail || t.invalidCreds);
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <section className="auth-shell auth-shell--split">
      <div className="auth-panel auth-panel--hero">
        <Link to="/" className="auth-back-link">
          ← {t.returnHome}
        </Link>
        <span className="auth-eyebrow">CenAgri AI Platform</span>
        <h1 className="auth-hero-title">{t.title}</h1>
        <p className="auth-hero-copy">{t.subtitle}</p>
        <div className="auth-insight-card">
          <h2>{t.accessTitle}</h2>
          <ul className="auth-feature-list">
            {t.accessItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="auth-panel auth-panel--form">
        <form onSubmit={handleSubmit} className="auth-card auth-card--compact">
          <div className="auth-card__header">
            <span className="auth-card__mark" aria-hidden="true"><AgroMindLogo size={34} title="CenAgri AI" /></span>
            <div>
              <h2>{t.signIn}</h2>
              <p>CenAgri AI workspace access</p>
            </div>
          </div>

          {isSessionExpired && !error && (
            <div className="auth-alert auth-alert--error">Session expired. Please login again.</div>
          )}
          {error && <div className="auth-alert auth-alert--error">{error}</div>}

          <div className="auth-field">
            <label>{t.email}</label>
            <input
              type="email"
              required
              placeholder={t.emailPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="auth-field">
            <label>{t.password}</label>
            <input
              type="password"
              required
              placeholder={t.passwordPlaceholder}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="auth-field-label-row">
            <button
              type="button"
              className="auth-inline-action"
              onClick={() => {
                setShowForgotPassword((prev) => !prev);
                setResetEmail((prev) => prev || email);
                setError('');
                setResetMessage('');
              }}
              disabled={loading || resetLoading}
            >
              {t.forgotPassword}
            </button>
          </div>

          {showForgotPassword && (
            <div className="auth-subsection">
              <div className="auth-subsection__header">
                <h3>{t.forgotPasswordTitle}</h3>
              </div>
              <div className="auth-form-grid">
                <div className="auth-field">
                  <label>{t.resetEmail}</label>
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    disabled={resetLoading}
                  />
                </div>
                <button type="button" className="auth-submit auth-submit--primary" disabled={resetLoading} onClick={handleRequestOtp}>
                  {resetLoading ? `⟳ ${t.resetSubmitting}` : t.requestOtp}
                </button>
                {otpRequested ? (
                  <div className="auth-field">
                    <label>{t.resetOtp}</label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={resetOtp}
                      onChange={(e) => setResetOtp(e.target.value)}
                      disabled={resetLoading}
                    />
                  </div>
                ) : null}
                <div className="auth-field">
                  <label>{t.resetPassword}</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={resetPassword}
                    onChange={(e) => setResetPassword(e.target.value)}
                    disabled={resetLoading}
                  />
                </div>
                <div className="auth-field">
                  <label>{t.resetConfirmPassword}</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={resetConfirmPassword}
                    onChange={(e) => setResetConfirmPassword(e.target.value)}
                    disabled={resetLoading}
                  />
                </div>
                <button type="button" className="auth-submit auth-submit--primary" disabled={resetLoading || !otpRequested} onClick={handleResetPassword}>
                  {resetLoading ? `⟳ ${t.resetSubmitting}` : t.resetSubmit}
                </button>
              </div>
            </div>
          )}

          {resetMessage ? <div className="auth-alert" style={{ color: '#166534', background: '#dcfce7', border: '1px solid #86efac' }}>{resetMessage}</div> : null}

          <button type="submit" disabled={loading} className="auth-submit auth-submit--primary">
            {loading ? `⟳ ${t.signingIn}` : t.submit}
          </button>

          <div className="auth-links-stack">
            <p>
              {t.noAccount}{' '}
              <Link to="/register">{t.signup}</Link>
            </p>
            <p>
              {t.storeOwner}{' '}
              <Link to="/store-register">{t.registerStore}</Link>
            </p>
          </div>

          <div className="auth-note-card">
            <h3>{t.demoTitle}</h3>
            <p>{t.demoEmail}: demo.farmer@cenagri.ai</p>
            <p>{t.demoPassword}: Demo@12345</p>
          </div>
        </form>
      </div>
    </section>
  );
};

export default Login;
