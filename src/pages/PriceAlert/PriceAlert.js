import { useContext, useEffect, useMemo, useState } from 'react';
import useAppLanguage from '../../hooks/useAppLanguage';
import { AuthContext } from '../../context/AuthContext';
import {
  checkPriceAlerts,
  createPriceAlert,
  deletePriceAlert,
  listPriceAlerts,
  suggestAlertThresholds,
} from '../../services/api';

const PriceAlert = () => {
  const { user } = useContext(AuthContext);
  const language = useAppLanguage();
  const t = {
    en: {
      title: 'Price Alerts',
      subtitle: 'Get notified when crop prices cross your targets',
      create: 'Create New Alert',
      crop: '🌾 Crop Name',
      market: '🏪 Market / City',
      condition: '📊 Alert me when price...',
      target: '💰 Target Price (₹)',
      placeholder: 'Enter target price',
      setAlert: '✅ Set Alert',
      checkNow: '🔎 Check Now',
      sms: 'SMS Notifications',
      browser: 'Browser Notifications',
      phone: '📱 Phone Number (SMS)',
      loaded: 'Alerts loaded successfully',
      created: 'Alert created successfully',
      deleted: 'Alert deleted',
      checked: 'Alerts checked successfully',
      noTrigger: 'No alert triggered right now',
      triggerHit: 'Alert triggered',
      yourAlerts: 'Your Active Alerts',
      empty: 'No alerts yet. Create one above.',
      above: '⬆️ GOES ABOVE (Time to Sell)',
      below: '⬇️ GOES BELOW (Time to Buy)',
      del: 'Delete',
      current: 'Current',
      targetShort: 'Target',
      checks: 'Checks',
      triggerCount: 'Triggers',
      lastTriggered: 'Last Triggered'
    },
    hi: {
      title: '🔔 Bhav Alarm',
      subtitle: 'Jab bhi fasal ka bhav badhe ya ghat jaye, aapko message mil jayega',
      create: '➕ Naya Alarm Banao',
      crop: '🌾 Fasal ka Naam',
      market: '🏪 Kaunsi Mandi / Sheher',
      condition: '📊 Mujhe alarm do jab bhav...',
      target: '💰 Target Bhav (₹/Kwintal)',
      placeholder: 'Lambi sankhya daalo (5000, 10000, etc)',
      setAlert: '✅ Alarm Lagao',
      checkNow: '🔎 Abhi Check Karo',
      sms: 'SMS Notification',
      browser: 'Browser Notification',
      phone: '📱 Phone Number (SMS)',
      loaded: 'Alarm list load ho gaya',
      created: 'Alarm safalta se ban gaya',
      deleted: 'Alarm hata diya gaya',
      checked: 'Alarm check complete',
      noTrigger: 'Abhi koi alarm trigger nahi hua',
      triggerHit: 'Alarm trigger hua',
      yourAlerts: 'Aapke Alarm',
      empty: 'Abhi koi alarm nahi ho. Upar se banao.',
      above: '⬆️ BADHTA HAI (Beche ka samay)',
      below: '⬇️ GHATTA HAI (Khareedne ka samay)',
      del: '🗑️ Hatao',
      current: 'Abhi ka bhav',
      targetShort: 'Target',
      checks: 'Checks',
      triggerCount: 'Trigger count',
      lastTriggered: 'Aakhri trigger'
    }
  }[language] || {
    title: 'Price Alerts',
    subtitle: 'Get notified when crop prices cross your targets',
    create: 'Create New Alert',
    crop: 'Crop Name',
    market: 'Market / City',
    condition: 'Alert me when price...',
    target: 'Target Price (₹)',
    placeholder: 'Enter target price',
    setAlert: 'Set Alert',
    checkNow: 'Check Alerts',
    sms: 'SMS Notifications',
    browser: 'Browser Notifications',
    phone: 'Phone Number (SMS)',
    loaded: 'Alerts loaded successfully',
    created: 'Alert created',
    deleted: 'Alert deleted',
    checked: 'Alerts checked',
    noTrigger: 'No alert triggered now',
    triggerHit: 'Alert triggered',
    yourAlerts: 'Your Alerts',
    empty: 'No alerts yet. Create one above.',
    above: 'GOES ABOVE',
    below: 'GOES BELOW',
    del: 'Delete',
    current: 'Current',
    targetShort: 'Target',
    checks: 'Checks',
    triggerCount: 'Triggers',
    lastTriggered: 'Last Triggered'
  };

  const [crop, setCrop] = useState('Tomato');
  const [market, setMarket] = useState('Pune');
  const [price, setPrice] = useState('');
  const [phone, setPhone] = useState(user?.phone || '');
  const [condition, setCondition] = useState('above');
  const [notifySms, setNotifySms] = useState(false);
  const [notifyBrowser, setNotifyBrowser] = useState(true);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [errorText, setErrorText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReason, setAiReason] = useState('');
  const [aiThresholds, setAiThresholds] = useState(null);

  const userId = String(user?.id || '').trim();
  const userEmail = String(user?.email || '').trim().toLowerCase();

  const crops = ['Tomato', 'Potato', 'Onion', 'Wheat', 'Rice', 'Carrot'];

  const canSubmit = Boolean(crop && market.trim() && Number(price) > 0);

  const activeCount = useMemo(
    () => alerts.filter((item) => String(item?.status || 'active') === 'active').length,
    [alerts]
  );

  const ensureBrowserPermission = async () => {
    if (!notifyBrowser) return true;
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  };

  const showBrowserAlert = (title, body) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    // Keep notification simple and reliable across browsers.
    new Notification(title, { body });
  };

  const loadAlerts = async () => {
    try {
      setLoading(true);
      setErrorText('');
      const res = await listPriceAlerts({ userId, userEmail });
      setAlerts(res?.data || []);
      setStatusText(t.loaded);
    } catch (err) {
      setErrorText(err?.response?.data?.detail || 'Unable to load alerts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, userEmail]);

  const handleSetAlert = async () => {
    if (!canSubmit) return;

    try {
      setSaving(true);
      setErrorText('');
      setStatusText('');

      const browserOk = await ensureBrowserPermission();
      if (notifyBrowser && !browserOk) {
        setErrorText('Browser notification permission not granted. Alert will still be created.');
      }

      const res = await createPriceAlert({
        crop_name: crop,
        market,
        condition,
        target_price: Number(price),
        language,
        notify_sms: notifySms,
        notify_browser: notifyBrowser,
        phone,
        user_id: userId,
        user_email: userEmail,
      });

      const created = res?.data;
      if (created) {
        setAlerts((prev) => [created, ...prev]);
      }

      setPrice('');
      setStatusText(t.created);
    } catch (err) {
      setErrorText(err?.response?.data?.detail || 'Alert create failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      setErrorText('');
      await deletePriceAlert(id, { userId, userEmail });
      setAlerts((prev) => prev.filter((a) => Number(a?.id) !== Number(id)));
      setStatusText(t.deleted);
    } catch (err) {
      setErrorText(err?.response?.data?.detail || 'Delete failed');
    }
  };

  const handleCheckAlerts = async () => {
    try {
      setChecking(true);
      setErrorText('');
      setStatusText('');
      const res = await checkPriceAlerts({ userId, userEmail, sendSms: notifySms });
      const payload = res?.data || {};
      const triggered = payload.triggered || [];

      await loadAlerts();

      if (!triggered.length) {
        setStatusText(`${t.checked}. ${t.noTrigger}`);
        return;
      }

      triggered.forEach((item) => {
        if (item?.notify_browser) {
          showBrowserAlert(
            `${t.triggerHit}: ${item.crop_name}`,
            `${item.condition} ${item.target_price} | ${t.current}: INR ${item.current_price}`
          );
        }
      });

      setStatusText(`${t.checked}. ${triggered.length} ${t.triggerHit}`);
    } catch (err) {
      setErrorText(err?.response?.data?.detail || 'Check alerts failed');
    } finally {
      setChecking(false);
    }
  };

  const handleAISuggest = async () => {
    try {
      setAiLoading(true);
      const currentPrice = Number(price || 0);
      const res = await suggestAlertThresholds(crop, {
        market,
        days: 7,
        currentPrice,
        language,
      });
      const payload = res?.data || {};
      const thresholds = payload.thresholds || {};
      setAiThresholds(thresholds);
      setAiReason(payload.reason || '');

      const nextPrice = condition === 'above' ? thresholds.sell_above : thresholds.buy_below;
      if (nextPrice) {
        setPrice(String(Math.round(nextPrice)));
      }
    } catch (err) {
      setAiReason(err?.response?.data?.detail || err?.message || 'AI suggestion failed');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-8 p-8">
      {/* Hero */}
      <section className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white py-12 rounded-3xl shadow-xl">
        <div className="container mx-auto px-6 text-center">
          <h1 className="text-4xl font-extrabold">{t.title}</h1>
          <p className="mt-4 text-lg">{t.subtitle}</p>
          <p className="mt-2 text-sm text-slate-200">{language === 'hi' ? 'SMS aur Browser notification milenge' : 'Get SMS & browser notifications'}</p>
          <p className="mt-3 text-xs text-emerald-100">{language === 'hi' ? `Active alerts: ${activeCount}` : `Active alerts: ${activeCount}`}</p>
        </div>
      </section>

      {/* Set Alert Form */}
      <section className="container mx-auto px-6">
        <div className="bg-white p-6 rounded-lg shadow-md max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold mb-6">{t.create}</h2>
          <div className="space-y-5">
            {/* Crop selector */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">{t.crop}</label>
              <select
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-base"
              >
                {crops.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <small className="text-gray-500 mt-1 block">{language === 'hi' ? 'Aap kis fasal ke bhav dekhte ho?' : 'Which crop do you grow?'}</small>
            </div>

            {/* Market selector */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">{t.market}</label>
              <input
                type="text"
                value={market}
                onChange={e => setMarket(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-base"
                placeholder={language === 'hi' ? 'Jaise: Pune, Delhi, Mumbai' : 'e.g., Pune, Delhi, Mumbai'}
              />
              <small className="text-gray-500 mt-1 block">{language === 'hi' ? 'Aapke paas kaunsi mandi karib hai?' : 'Which market supplies you?'}</small>
            </div>

            {/* Condition selector */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">{t.condition}</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setCondition('above')}
                  title={language === 'hi' ? 'Isse alert tab aayega jab bhav is value se upar jayega' : 'Alert triggers when market price goes above this value'}
                  className={`p-4 rounded-lg border-2 transition font-semibold ${
                    condition === 'above'
                      ? 'border-green-600 bg-green-50 text-green-800'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-green-400'
                  }`}
                >
                  {t.above}
                  <small className="block text-xs mt-1 font-normal">{language === 'hi' ? 'Bahar nikalne ka samay' : 'Time to Sell'}</small>
                </button>
                <button
                  type="button"
                  onClick={() => setCondition('below')}
                  title={language === 'hi' ? 'Isse alert tab aayega jab bhav is value se neeche aayega' : 'Alert triggers when market price goes below this value'}
                  className={`p-4 rounded-lg border-2 transition font-semibold ${
                    condition === 'below'
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-blue-400'
                  }`}
                >
                  {t.below}
                  <small className="block text-xs mt-1 font-normal">{language === 'hi' ? 'Khareedne ka samay' : 'Time to Buy'}</small>
                </button>
              </div>
            </div>

            {/* Target price */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">{t.target}</label>
              <input
                type="number"
                value={price}
                onChange={e => setPrice(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-base"
                placeholder={t.placeholder}
                title={language === 'hi' ? 'Target bhav daalo, jahan par alarm chahiye' : 'Set target price where you want the alert'}
              />
              <small className="text-gray-500 mt-1 block">{language === 'hi' ? 'Jaise: 5000, 7500, 10000' : 'e.g., 5000, 7500, 10000'}</small>
            </div>

            {/* AI suggest button */}
            <div>
              <button
                onClick={handleAISuggest}
                disabled={aiLoading}
                className="w-full bg-gradient-to-r from-cyan-500 to-teal-600 text-white py-3 rounded-lg font-semibold hover:from-cyan-600 hover:to-teal-700 transition disabled:opacity-70 flex items-center justify-center gap-2"
              >
                {aiLoading ? '⏳' : '🤖'} {language === 'hi' ? 'AI Se Salah Lo' : 'AI Suggest Price'}
              </button>
            </div>

            {/* Notification controls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="rounded-lg border border-gray-200 p-3 flex items-center justify-between text-sm font-semibold">
                {t.browser}
                <input type="checkbox" checked={notifyBrowser} onChange={(e) => setNotifyBrowser(e.target.checked)} />
              </label>
              <label className="rounded-lg border border-gray-200 p-3 flex items-center justify-between text-sm font-semibold">
                {t.sms}
                <input type="checkbox" checked={notifySms} onChange={(e) => setNotifySms(e.target.checked)} />
              </label>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">{t.phone}</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-base"
                placeholder={language === 'hi' ? 'Jaise: 9876543210' : 'e.g. 9876543210'}
              />
            </div>

            {/* AI Thresholds */}
            {aiThresholds && (
              <div className="rounded-lg border-2 border-cyan-200 bg-cyan-50 p-4">
                <p className="font-semibold text-cyan-900 mb-3">{language === 'hi' ? '🤖 AI ka Marammat' : '🤖 AI Suggestions'}</p>
                {aiReason && (
                  <p className="text-xs text-cyan-800 mb-3">{aiReason}</p>
                )}
                <div className="grid grid-cols-3 gap-3 text-sm">
                  <div className="bg-white rounded p-2">
                    <small className="text-gray-600 block font-semibold">{language === 'hi' ? 'Khareedo' : 'Buy Below'}</small>
                    <p className="text-lg font-bold text-blue-700">₹{aiThresholds.buy_below}</p>
                  </div>
                  <div className="bg-white rounded p-2">
                    <small className="text-gray-600 block font-semibold">{language === 'hi' ? 'Becho' : 'Sell Above'}</small>
                    <p className="text-lg font-bold text-green-700">₹{aiThresholds.sell_above}</p>
                  </div>
                  <div className="bg-white rounded p-2">
                    <small className="text-gray-600 block font-semibold">{language === 'hi' ? 'Rukna' : 'Stop Loss'}</small>
                    <p className="text-lg font-bold text-red-700">₹{aiThresholds.stop_loss}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Submit button */}
            <button
              onClick={handleSetAlert}
              disabled={saving || !canSubmit}
              className="w-full bg-gradient-to-r from-slate-900 to-teal-700 text-white py-3 rounded-lg font-bold hover:from-slate-800 hover:to-teal-600 transition text-lg"
            >
              {saving ? '⏳' : t.setAlert}
            </button>

            <button
              onClick={handleCheckAlerts}
              disabled={checking || loading || alerts.length === 0}
              className="w-full bg-white border-2 border-teal-600 text-teal-700 py-3 rounded-lg font-bold hover:bg-teal-50 transition text-lg"
            >
              {checking ? '⏳' : t.checkNow}
            </button>

            {statusText ? <p className="text-sm text-emerald-700 font-semibold">{statusText}</p> : null}
            {errorText ? <p className="text-sm text-rose-700 font-semibold">{errorText}</p> : null}
          </div>
        </div>
      </section>

      {/* Active Alerts */}
      <section className="container mx-auto px-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-800">{t.yourAlerts}</h2>
        {loading ? (
          <p className="text-gray-600">Loading alerts...</p>
        ) : alerts.length === 0 ? (
          <p className="text-gray-600">{t.empty}</p>
        ) : (
          <div className="space-y-4">
            {alerts.map(alert => (
              <div key={alert.id} className="flex justify-between items-center bg-white p-4 rounded-lg shadow-md">
                <div>
                  <p className="font-semibold">{alert.crop_name}</p>
                  <p className="text-sm text-gray-600">{alert.market || 'Market N/A'}</p>
                  <p className="text-sm text-gray-700">{alert.condition === 'below' ? t.below : t.above}</p>
                  <p className="text-sm text-gray-700">{t.targetShort}: ₹{alert.target_price}</p>
                  <p className="text-xs text-gray-500">{t.current}: ₹{alert.last_checked_price ?? '--'} | {t.checks}: {alert.last_checked_at ? '1+' : 0}</p>
                  <p className="text-xs text-gray-500">{t.triggerCount}: {alert.trigger_count || 0} | {t.lastTriggered}: {alert.last_triggered_at || '--'}</p>
                </div>
                <button
                  onClick={() => handleDelete(alert.id)}
                  className="text-red-600 hover:text-red-800"
                >
                  {t.del}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default PriceAlert;
