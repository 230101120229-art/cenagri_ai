import { useEffect, useMemo, useState } from 'react';
import {
  checkWeatherAlerts,
  getWeatherForecast,
  getWeatherHealth,
  getWeatherNews,
  getWeatherSubscribers,
  runWeatherDailyJob,
  subscribeWeatherAlerts,
} from '../../services/api';
import LocationAutofillInput from '../../components/LocationAutofillInput/LocationAutofillInput';
import './WeatherCenter.css';

const defaultLocation = 'Pune,IN';

const WeatherCenter = () => {
  const [location, setLocation] = useState(defaultLocation);
  const [days, setDays] = useState(7);
  const [forecast, setForecast] = useState(null);
  const [health, setHealth] = useState(null);
  const [subscribers, setSubscribers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [weatherNews, setWeatherNews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [errorText, setErrorText] = useState('');
  const [notificationPermission, setNotificationPermission] = useState('default');

  const [subForm, setSubForm] = useState({
    farmer_name: '',
    phone: '',
    location: defaultLocation,
    language: 'en',
    channel: 'sms',
    risk_level: 'medium',
  });

  const highRiskCount = useMemo(() => {
    return (forecast?.daily_forecast || []).filter((d) => d?.risk?.risk_level === 'high').length;
  }, [forecast]);

  const mediumRiskCount = useMemo(() => {
    return (forecast?.daily_forecast || []).filter((d) => d?.risk?.risk_level === 'medium').length;
  }, [forecast]);

  const unreadAlertCount = useMemo(() => {
    return notifications.filter((n) => n?.notification_status?.sent).length;
  }, [notifications]);

  const loadInitial = async () => {
    setHealthLoading(true);
    setHealthError(false);
    try {
      const [healthRes, subRes] = await Promise.all([
        getWeatherHealth(),
        getWeatherSubscribers(),
      ]);
      setHealth(healthRes?.data || null);
      setSubscribers(subRes?.data || []);
    } catch (error) {
      setHealthError(true);
      setErrorText(error?.response?.data?.detail || 'Backend not reachable. Start the backend server and refresh.');
    } finally {
      setHealthLoading(false);
    }
  };

  useEffect(() => {
    loadInitial();
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  const requestBrowserPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setErrorText('Browser notifications are not supported in this browser.');
      return;
    }

    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);

    if (permission === 'granted') {
      setStatusText('Browser notifications enabled.');
    } else {
      setErrorText('Browser notification permission denied.');
    }
  };

  const fireBrowserNotification = (title, body) => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return;
    }
    if (Notification.permission === 'granted') {
      new Notification(title, { body });
    }
  };

  const fetchForecast = async () => {
    setLoading(true);
    setErrorText('');
    setStatusText('Fetching weather forecast...');
    try {
      const [forecastResponse, newsResponse] = await Promise.all([
        getWeatherForecast(location, { days, units: 'metric' }),
        getWeatherNews(location, { language: subForm.language || 'en', limit: 8 }),
      ]);
      setForecast(forecastResponse?.data || null);
      setWeatherNews(newsResponse?.data?.updates || []);
      setStatusText('Forecast loaded successfully.');
    } catch (error) {
      setErrorText(error?.response?.data?.detail || 'Unable to fetch forecast.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async () => {
    if (!subForm.farmer_name || !subForm.phone || !subForm.location) {
      setErrorText('Please fill name, phone, and location to subscribe.');
      return;
    }

    setLoading(true);
    setErrorText('');
    setStatusText('Creating weather alert subscription...');

    try {
      await subscribeWeatherAlerts(subForm);
      setStatusText('Weather alert subscription created.');
      const subRes = await getWeatherSubscribers();
      setSubscribers(subRes?.data || []);
      setSubForm((prev) => ({ ...prev, farmer_name: '', phone: '' }));
    } catch (error) {
      setErrorText(error?.response?.data?.detail || 'Subscription failed.');
    } finally {
      setLoading(false);
    }
  };

  const runAlertCheck = async (sendSms = false) => {
    setLoading(true);
    setErrorText('');
    setStatusText(sendSms ? 'Checking risks and sending alerts...' : 'Checking weather risks...');

    try {
      const response = await checkWeatherAlerts(location, {
        days,
        minRisk: 'medium',
        sendSms,
      });
      const data = response?.data || {};
      setNotifications(data.notifications || []);
      if ((data.risky_days || []).length > 0) {
        fireBrowserNotification(
          'Weather Risk Alert',
          `${(data.risky_days || []).length} risky day(s) detected for ${location}.`
        );
      }
      setStatusText(
        sendSms
          ? `Alert check done. Notifications: ${(data.notifications || []).length}`
          : `Risk scan done. Risky days: ${(data.risky_days || []).length}`
      );
    } catch (error) {
      setErrorText(error?.response?.data?.detail || 'Alert check failed.');
    } finally {
      setLoading(false);
    }
  };

  const runDailyAutomationNow = async () => {
    setLoading(true);
    setErrorText('');
    setStatusText('Running daily weather automation job...');
    try {
      const response = await runWeatherDailyJob();
      const data = response?.data || {};
      setStatusText(
        `Daily job completed. Subscribers: ${data.subscribers || 0}, notifications: ${data.notifications || 0}`
      );
      const subRes = await getWeatherSubscribers();
      setSubscribers(subRes?.data || []);
    } catch (error) {
      setErrorText(error?.response?.data?.detail || 'Daily job run failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="weather-center-page">
      <section className="weather-hero">
        <div>
          <p className="weather-tag">Mausam Intelligence</p>
          <h1>Kisan Mausam Kendra</h1>
          <p>
            Barish, sukha, flood aur temperature risk ko track karo. 7-10 din ka forecast dekho,
            aur weather alerts SMS/notification se turant pao.
          </p>
        </div>
        <div className="weather-health-pill">
          {healthLoading ? (
            <>
              <span className="checking" />
              <b>Checking OpenWeather...</b>
            </>
          ) : healthError ? (
            <>
              <span className="bad" />
              <b>Backend Offline</b>
              <button
                onClick={loadInitial}
                style={{ marginLeft: '8px', fontSize: '11px', padding: '2px 8px', borderRadius: '6px', border: '1px solid #ccc', cursor: 'pointer', background: 'white' }}
              >
                Retry
              </button>
            </>
          ) : (
            <>
              <span className={health?.openweather_configured ? 'ok' : 'bad'} />
              <b>{health?.openweather_configured ? 'OpenWeather Connected' : 'OpenWeather API Key Missing'}</b>
            </>
          )}
        </div>
        <div className="weather-health-pill weather-bell">
          <span className={unreadAlertCount > 0 ? 'bad' : 'ok'} />
          <b>Mausam Alerts: {unreadAlertCount}</b>
        </div>
      </section>

      <section className="weather-controls card">
        <div className="control-grid">
          <label>
            Gaon / Location
            <LocationAutofillInput
              value={location}
              onChange={(val) => {
                setLocation(val);
                setSubForm((prev) => ({ ...prev, location: val }));
              }}
              onDetected={(loc) => {
                const cityPart = loc.city || '';
                const formatted = cityPart ? `${cityPart},IN` : loc.address;
                setLocation(formatted);
                setSubForm((prev) => ({ ...prev, location: formatted }));
              }}
              placeholder="Jaise: Pune,IN ya gaon ka naam"
              inputClass="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
          <label>
            Forecast Din
            <input
              type="number"
              min="1"
              max="10"
              value={days}
              onChange={(e) => setDays(Math.max(1, Math.min(10, Number(e.target.value) || 7)))}
            />
          </label>
        </div>

        <div className="btn-row">
          <button className="btn" disabled={loading} onClick={fetchForecast}>
            {loading ? 'Loading...' : '7-10 Din ka Forecast Lao'}
          </button>
          <button className="btn btn-secondary" disabled={loading} onClick={() => runAlertCheck(false)}>
            Risk Scan Chalao
          </button>
          <button className="btn btn-accent" disabled={loading} onClick={() => runAlertCheck(true)}>
            Alert Bhejo
          </button>
          <button className="btn btn-secondary" disabled={loading} onClick={runDailyAutomationNow}>
            Daily Job Abhi Chalao
          </button>
          <button className="btn btn-outline" disabled={loading} onClick={requestBrowserPermission}>
            {notificationPermission === 'granted' ? 'Browser Alert On Hai' : 'Browser Alert On Karo'}
          </button>
        </div>
      </section>

      {(statusText || errorText) && (
        <section className="messages">
          {statusText ? <div className="msg msg-ok">{statusText}</div> : null}
          {errorText ? <div className="msg msg-err">{errorText}</div> : null}
        </section>
      )}

      {forecast && (
        <section className="card forecast-panel">
          <div className="risk-summary">
            <article>
              <span>Forecast Din</span>
              <strong>{forecast.forecast_days}</strong>
            </article>
            <article>
              <span>High Risk Din</span>
              <strong className="high">{highRiskCount}</strong>
            </article>
            <article>
              <span>Medium Risk Din</span>
              <strong className="medium">{mediumRiskCount}</strong>
            </article>
            <article>
              <span>Salah</span>
              <strong>{forecast?.risk_summary?.advisory || 'No advisory'}</strong>
            </article>
          </div>

          <div className="daily-grid">
            {(forecast.daily_forecast || []).map((day) => (
              <article key={day.date} className="day-card">
                <h3>{day.date}</h3>
                <p className="summary">{day.summary}</p>
                <p>Temp: {day.temperature.min}°C - {day.temperature.max}°C</p>
                <p>Rain: {day.rainfall_mm} mm</p>
                <p>Humidity: {day.humidity}%</p>
                <p>
                  Risk: <span className={`badge ${day.risk.risk_level}`}>{day.risk.risk_level}</span>
                </p>
                <p className="rec">{day.risk.recommendation}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="alerts-grid">
        <div className="card">
          <h2>Mausam Alert Subscription</h2>
          <div className="sub-grid">
            <label>
              Kisan Naam
              <input
                type="text"
                value={subForm.farmer_name}
                onChange={(e) => setSubForm((prev) => ({ ...prev, farmer_name: e.target.value }))}
              />
            </label>
            <label>
              Mobile Number
              <input
                type="text"
                value={subForm.phone}
                onChange={(e) => setSubForm((prev) => ({ ...prev, phone: e.target.value }))}
              />
            </label>
            <label>
              Bhasha
              <select
                value={subForm.language}
                onChange={(e) => setSubForm((prev) => ({ ...prev, language: e.target.value }))}
              >
                <option value="en">English</option>
                <option value="hi">Hindi</option>
              </select>
            </label>
            <label>
              Risk Level
              <select
                value={subForm.risk_level}
                onChange={(e) => setSubForm((prev) => ({ ...prev, risk_level: e.target.value }))}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
          </div>

          <button className="btn" disabled={loading} onClick={handleSubscribe}>
            Weather Alert Chalu Karo
          </button>
        </div>

        <div className="card">
          <h2>Subscribed Kisan</h2>
          <div className="list-box">
            {subscribers.length === 0 ? (
              <p>Abhi koi subscriber nahi hai.</p>
            ) : (
              subscribers.map((sub) => (
                <div key={sub.id} className="list-item">
                  <strong>{sub.farmer_name}</strong>
                  <p>{sub.phone} | {sub.location}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Notification Activity</h2>
        <div className="list-box">
          {notifications.length === 0 ? (
            <p>Abhi tak koi notification run nahi hua.</p>
          ) : (
            notifications.map((n) => (
              <div key={`${n.subscriber_id}-${n.phone}`} className="list-item">
                <strong>{n.farmer_name} ({n.phone})</strong>
                <p>{n.message}</p>
                <p>
                  Status: {n.notification_status?.sent ? 'sent' : 'not sent'}
                  {' '}| Channel: {n.notification_status?.provider || 'unknown'}
                </p>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="card">
        <h2>Mausam Adharit Google News Feed</h2>
        <div className="list-box">
          {weatherNews.length === 0 ? (
            <p>Abhi weather news nahi mila. "7-10 Din ka Forecast Lao" dabakar feed refresh karo.</p>
          ) : (
            weatherNews.map((item, idx) => (
              <div key={`${item.link}-${idx}`} className="list-item">
                <strong>{item.title}</strong>
                <p>{item.source || 'Google News'} {item.published_at ? `| ${item.published_at}` : ''}</p>
                <a href={item.link} target="_blank" rel="noreferrer">
                  Read full update
                </a>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};

export default WeatherCenter;
