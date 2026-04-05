import { useState, useEffect, useMemo, useCallback } from 'react';
import ChartComponent from '../../components/ChartComponent/ChartComponent';
import { getMarketAnalysisDashboard } from '../../services/api';
import useAppLanguage from '../../hooks/useAppLanguage';

const Analysis = () => {
  const language = useAppLanguage();
  const t = {
    en: {
      title: 'Market Analysis Dashboard',
      subtitle: 'Visualize price trends, volume, and market movement for better selling decisions.',
      priceTrend: 'Price Trend',
      volumeTraded: 'Volume Traded',
      topMarkets: 'Top Markets',
      aiInsights: 'AI Insights',
      historicalData: 'Recent Mandi Snapshot',
      snapshotSource: 'Snapshot Source',
      refresh: 'Refresh',
      loading: 'Loading real mandi data...',
      cropLabel: 'Crop Focus',
      marketLabel: 'Market (optional)',
      stateLabel: 'State (optional)',
      sourceLive: 'Live Mandi API',
      sourceDataset: 'Historical CSV Dataset',
      sourceFallback: 'Fallback Data',
      sourceGoogle: 'Google Live Updates',
      noData: 'No matching rows found for selected filters.',
      avgPrice: 'Avg Modal Price',
      movement: 'Movement Balance',
      records: 'Records',
      markets: 'Markets',
      commodities: 'Commodities',
      aiSource: 'AI Source',
      opportunities: 'Top Opportunities',
      tradingSignals: 'Trading Signals',
      opportunityScore: 'Opportunity Score',
      signalConfidence: 'Signal Confidence',
      dataMix: 'Data Mix',
      liveRows: 'Live Rows',
      historicalRows: 'Historical Rows',
      googleUpdates: 'Google Updates',
      readMore: 'Read',
      demandScore: 'Google Demand Score',
      demandTrend: 'Demand Trend',
      demandSource: 'Demand Source',
      demandForecast: '7-Day Demand Forecast',
      useLiveLocation: 'Use Live Location',
      locating: 'Detecting location...',
      locationDetected: 'Detected Location',
      locationAccuracy: 'Accuracy',
      mapView: 'Live Location Map',
      mapHint: 'Map is centered on your current GPS location.',
      noMapYet: 'Location not detected yet. Click "Use Live Location".',
      tableCommodity: 'Commodity',
      tableMarket: 'Market',
      tablePrice: 'Modal Price',
      tableRange: 'Price Range',
      tableTrend: 'Trend',
      tableDate: 'Date',
    },
    hi: {
      title: 'बाजार विश्लेषण डैशबोर्ड',
      subtitle: 'कीमत रुझान, मात्रा और बाजार मूवमेंट देखें और बेहतर निर्णय लें।',
      priceTrend: 'कीमत रुझान',
      volumeTraded: 'व्यापार मात्रा',
      topMarkets: 'शीर्ष बाजार',
      aiInsights: 'AI अंतर्दृष्टि',
      historicalData: 'हालिया मंडी स्नैपशॉट',
      snapshotSource: 'स्नैपशॉट स्रोत',
      refresh: 'रीफ्रेश',
      loading: 'रियल मंडी डेटा लोड हो रहा है...',
      cropLabel: 'फसल फोकस',
      marketLabel: 'बाजार (वैकल्पिक)',
      stateLabel: 'राज्य (वैकल्पिक)',
      sourceLive: 'लाइव मंडी API',
      sourceDataset: 'ऐतिहासिक CSV डेटासेट',
      sourceFallback: 'फॉलबैक डेटा',
      sourceGoogle: 'Google लाइव अपडेट',
      noData: 'चुने गए फ़िल्टर पर कोई डेटा नहीं मिला।',
      avgPrice: 'औसत मोडल कीमत',
      movement: 'मूवमेंट बैलेंस',
      records: 'रिकॉर्ड',
      markets: 'बाजार',
      commodities: 'कमोडिटी',
      aiSource: 'AI स्रोत',
      opportunities: 'शीर्ष अवसर',
      tradingSignals: 'ट्रेडिंग सिग्नल',
      opportunityScore: 'अवसर स्कोर',
      signalConfidence: 'सिग्नल विश्वास',
      dataMix: 'डेटा मिक्स',
      liveRows: 'लाइव रिकॉर्ड',
      historicalRows: 'ऐतिहासिक रिकॉर्ड',
      googleUpdates: 'Google अपडेट',
      readMore: 'पढ़ें',
      demandScore: 'Google डिमांड स्कोर',
      demandTrend: 'डिमांड ट्रेंड',
      demandSource: 'डिमांड स्रोत',
      demandForecast: '7-दिवसीय डिमांड पूर्वानुमान',
      useLiveLocation: 'लाइव लोकेशन इस्तेमाल करें',
      locating: 'लोकेशन खोजी जा रही है...',
      locationDetected: 'पहचानी गई लोकेशन',
      locationAccuracy: 'एक्यूरेसी',
      mapView: 'लाइव लोकेशन मैप',
      mapHint: 'मैप आपकी वर्तमान GPS लोकेशन पर केंद्रित है।',
      noMapYet: 'लोकेशन अभी नहीं मिली। "लाइव लोकेशन इस्तेमाल करें" पर क्लिक करें।',
      tableCommodity: 'कमोडिटी',
      tableMarket: 'बाजार',
      tablePrice: 'मोडल कीमत',
      tableRange: 'रेट रेंज',
      tableTrend: 'ट्रेंड',
      tableDate: 'तारीख',
    }
  }[language] || {
    title: 'Market Analysis Dashboard',
    subtitle: 'Visualize price trends, volume, and market movement for better selling decisions.',
    priceTrend: 'Price Trend',
    volumeTraded: 'Volume Traded',
    topMarkets: 'Top Markets',
    aiInsights: 'AI Insights',
    historicalData: 'Recent Mandi Snapshot',
    snapshotSource: 'Snapshot Source',
    refresh: 'Refresh',
    loading: 'Loading real mandi data...',
    cropLabel: 'Crop Focus',
    marketLabel: 'Market (optional)',
    stateLabel: 'State (optional)',
    sourceLive: 'Live Mandi API',
    sourceDataset: 'Historical CSV Dataset',
    sourceFallback: 'Fallback Data',
    sourceGoogle: 'Google Live Updates',
    noData: 'No matching rows found for selected filters.',
    avgPrice: 'Avg Modal Price',
    movement: 'Movement Balance',
    records: 'Records',
    markets: 'Markets',
    commodities: 'Commodities',
    aiSource: 'AI Source',
    opportunities: 'Top Opportunities',
    tradingSignals: 'Trading Signals',
    opportunityScore: 'Opportunity Score',
    signalConfidence: 'Signal Confidence',
    dataMix: 'Data Mix',
    liveRows: 'Live Rows',
    historicalRows: 'Historical Rows',
    googleUpdates: 'Google Updates',
    readMore: 'Read',
    demandScore: 'Google Demand Score',
    demandTrend: 'Demand Trend',
    demandSource: 'Demand Source',
    demandForecast: '7-Day Demand Forecast',
    useLiveLocation: 'Use Live Location',
    locating: 'Detecting location...',
    locationDetected: 'Detected Location',
    locationAccuracy: 'Accuracy',
    mapView: 'Live Location Map',
    mapHint: 'Map is centered on your current GPS location.',
    noMapYet: 'Location not detected yet. Click "Use Live Location".',
    tableCommodity: 'Commodity',
    tableMarket: 'Market',
    tablePrice: 'Modal Price',
    tableRange: 'Price Range',
    tableTrend: 'Trend',
    tableDate: 'Date',
  };

  const [cropType, setCropType] = useState('wheat');
  const [market, setMarket] = useState('');
  const [state, setState] = useState('');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationInfo, setLocationInfo] = useState(null);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async (overrides = {}) => {
    const selectedCrop = overrides.cropType ?? cropType;
    const selectedState = overrides.state ?? state;
    const selectedMarket = overrides.market ?? market;
    setLoading(true);
    setError('');
    try {
      const data = await getMarketAnalysisDashboard({
        cropType: selectedCrop,
        market: selectedMarket || null,
        state: selectedState || null,
        language,
        limit: 220,
      });
      if (data?.status !== 'success') {
        throw new Error(data?.message || 'Dashboard API failed');
      }
      setDashboard(data);
    } catch (err) {
      setError(err?.message || 'Unable to load market dashboard');
    } finally {
      setLoading(false);
    }
  }, [cropType, market, state, language]);

  const reverseGeocode = async (lat, lng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=12&addressdetails=1`
      );
      if (!response.ok) {
        return null;
      }
      const data = await response.json();
      const address = data?.address || {};
      return {
        state: address.state || address.state_district || '',
        market:
          address.city ||
          address.town ||
          address.village ||
          address.suburb ||
          address.county ||
          '',
        displayName: data?.display_name || '',
      };
    } catch (_err) {
      return null;
    }
  };

  const formatCoordinateLabel = (lat, lng) => `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

  const mapGeolocationError = (error) => {
    const code = error?.code;
    if (code === 1) {
      return language === 'hi'
        ? 'लोकेशन परमिशन deny है। Browser settings में allow करें।'
        : 'Location permission denied. Allow it in your browser settings.';
    }
    if (code === 2) {
      return language === 'hi'
        ? 'लोकेशन उपलब्ध नहीं है। GPS या नेटवर्क जांचें।'
        : 'Location unavailable. Check GPS or network and try again.';
    }
    if (code === 3) {
      return language === 'hi'
        ? 'लोकेशन request timeout हो गई। फिर कोशिश करें।'
        : 'Location request timed out. Please try again.';
    }
    return error?.message || 'Unable to detect location';
  };

  const handleUseLiveLocation = async () => {
    if (!navigator.geolocation) {
      setError(language === 'hi' ? 'इस ब्राउज़र में location support नहीं है।' : 'Geolocation is not supported in this browser.');
      return;
    }

    setLocating(true);
    setError('');

    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 0,
        });
      });

      const lat = Number(position?.coords?.latitude || 0);
      const lng = Number(position?.coords?.longitude || 0);
      const accuracy = Number(position?.coords?.accuracy || 0);

      const geo = await reverseGeocode(lat, lng);
      const detectedState = geo?.state || state;
      const detectedMarket = geo?.market || market;

      if (geo?.state) {
        setState(geo.state);
      }
      if (geo?.market) {
        setMarket(geo.market);
      }

      setLocationInfo({
        lat,
        lng,
        accuracy,
        displayName: geo?.displayName || formatCoordinateLabel(lat, lng),
      });

      await fetchDashboard({
        cropType,
        state: detectedState,
        market: detectedMarket,
      });
    } catch (geoErr) {
      const msg = mapGeolocationError(geoErr);
      setError(language === 'hi' ? `लोकेशन नहीं मिली: ${msg}` : `Location detection failed: ${msg}`);
    } finally {
      setLocating(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const priceTrendData = useMemo(() => {
    const trend = dashboard?.price_trend || [];
    return {
      labels: trend.map((item) => item.label),
      datasets: [
        {
          label: language === 'hi' ? 'औसत कीमत (₹/क्विंटल)' : 'Average Price (₹/quintal)',
          data: trend.map((item) => item.avg_price),
          borderColor: 'rgba(34,197,94,1)',
          backgroundColor: 'rgba(34,197,94,0.15)',
          tension: 0.35,
          fill: true,
        },
      ],
    };
  }, [dashboard, language]);

  const volumeTrendData = useMemo(() => {
    const trend = dashboard?.volume_trend || [];
    return {
      labels: trend.map((item) => item.label),
      datasets: [
        {
          label: language === 'hi' ? 'मंडी गतिविधि इंडेक्स' : 'Mandi Activity Index',
          data: trend.map((item) => item.volume_index),
          borderColor: 'rgba(37,99,235,1)',
          backgroundColor: 'rgba(37,99,235,0.15)',
          tension: 0.35,
          fill: true,
        },
      ],
    };
  }, [dashboard, language]);

  const summary = dashboard?.summary || {
    records: 0,
    total_markets: 0,
    total_commodities: 0,
    avg_modal_price: 0,
    movement_up: 0,
    movement_down: 0,
    movement_stable: 0,
  };

  const topMarkets = dashboard?.top_markets || [];
  const opportunities = dashboard?.market_opportunities || [];
  const tradingSignals = dashboard?.trading_signals || [];
  const previewRows = dashboard?.preview_rows || [];
  const previewSource = dashboard?.preview_source || 'historical_or_fallback';
  const aiText = dashboard?.ai_insights?.text || '';
  const aiSource = dashboard?.ai_insights?.source || 'rules_fallback';
  const googleUpdates = dashboard?.google_market_updates || [];
  const demandSignal = dashboard?.google_demand_signal || {
    score: 0,
    trend: 'stable',
    source: 'na',
  };
  const demandForecast = dashboard?.google_demand_forecast_7d || [];
  const dataSources = dashboard?.data_sources || {
    live_record_count: 0,
    historical_record_count: 0,
    google_updates_count: 0,
  };
  const dashboardSourceLabel = dashboard?.using_real_mandi_api
    ? dashboard?.using_historical_dataset
      ? `${t.sourceLive} + ${t.sourceDataset}`
      : t.sourceLive
    : dashboard?.using_historical_dataset
      ? t.sourceDataset
      : t.sourceFallback;
  const previewSourceLabel = previewSource === 'live_mandi_api'
    ? t.sourceLive
    : previewSource === 'historical_dataset' || previewSource === 'historical_or_fallback'
      ? t.sourceDataset
      : t.sourceFallback;

  return (
    <div className="space-y-12">
      <section className="bg-gradient-to-br from-slate-900 via-teal-900 to-emerald-900 text-white py-16 rounded-3xl shadow-2xl overflow-hidden">
        <div className="container mx-auto px-6">
          <div className="flex flex-col lg:flex-row gap-8 lg:items-center lg:justify-between">
            <div>
              <h1 className="text-4xl lg:text-5xl font-extrabold mb-3">📊 {t.title}</h1>
              <p className="text-lg text-slate-100/90 max-w-3xl">{t.subtitle}</p>
              <p className="text-sm mt-3 text-cyan-100 font-medium">
                {dashboardSourceLabel}
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur rounded-2xl border border-white/15 p-5 w-full lg:w-auto">
              <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                <input
                  value={cropType}
                  onChange={(e) => setCropType(e.target.value)}
                  placeholder={t.cropLabel}
                  className="px-4 py-2 rounded-xl text-slate-800 bg-white/95 border border-white/30"
                />
                <input
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder={t.stateLabel}
                  className="px-4 py-2 rounded-xl text-slate-800 bg-white/95 border border-white/30"
                />
                <input
                  value={market}
                  onChange={(e) => setMarket(e.target.value)}
                  placeholder={t.marketLabel}
                  className="px-4 py-2 rounded-xl text-slate-800 bg-white/95 border border-white/30"
                />
              </div>
              <button
                onClick={fetchDashboard}
                disabled={loading}
                className="mt-3 w-full bg-white text-teal-800 font-bold py-2 rounded-xl hover:bg-cyan-50 transition disabled:opacity-70"
              >
                {loading ? t.loading : t.refresh}
              </button>
              <button
                onClick={handleUseLiveLocation}
                disabled={locating}
                className="mt-2 w-full bg-slate-900/75 text-white font-semibold py-2 rounded-xl hover:bg-slate-900 transition disabled:opacity-70"
              >
                {locating ? t.locating : `📍 ${t.useLiveLocation}`}
              </button>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <section className="container mx-auto px-6">
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3">
            {error}
          </div>
        </section>
      )}

      <section className="container mx-auto px-6">
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-teal-100">
          <div className="px-6 py-4 bg-gradient-to-r from-teal-50 to-cyan-50 border-b border-teal-100">
            <h3 className="text-lg font-bold text-slate-900">{t.mapView}</h3>
            <p className="text-sm text-teal-700 mt-1">{t.mapHint}</p>
            {locationInfo?.displayName ? (
              <p className="text-sm text-gray-700 mt-2">
                <strong>{t.locationDetected}:</strong> {locationInfo.displayName}
                {locationInfo?.accuracy ? ` (${t.locationAccuracy}: ${Math.round(locationInfo.accuracy)}m)` : ''}
              </p>
            ) : (
              <p className="text-sm text-gray-600 mt-2">{t.noMapYet}</p>
            )}
          </div>
          {locationInfo?.lat && locationInfo?.lng ? (
            <iframe
              title="google-live-location-map"
              src={`https://www.google.com/maps?q=${locationInfo.lat},${locationInfo.lng}&z=12&output=embed`}
              style={{ width: '100%', height: '320px', border: 0 }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          ) : (
            <div className="h-[220px] flex items-center justify-center text-gray-500 bg-gray-50">
              {t.noMapYet}
            </div>
          )}
        </div>
      </section>

      <section className="container mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-md border border-teal-100 border-l-4 border-teal-600">
            <h3 className="text-sm font-semibold text-gray-500">{t.avgPrice}</h3>
            <p className="text-3xl font-bold text-teal-700">₹{summary.avg_modal_price || 0}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-md border border-cyan-100 border-l-4 border-cyan-600">
            <h3 className="text-sm font-semibold text-gray-500">{t.records}</h3>
            <p className="text-3xl font-bold text-cyan-700">{summary.records || 0}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-md border border-slate-200 border-l-4 border-slate-700">
            <h3 className="text-sm font-semibold text-gray-500">{t.markets}</h3>
            <p className="text-3xl font-bold text-slate-700">{summary.total_markets || 0}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-md border border-emerald-100 border-l-4 border-emerald-600">
            <h3 className="text-sm font-semibold text-gray-500">{t.commodities}</h3>
            <p className="text-3xl font-bold text-emerald-700">{summary.total_commodities || 0}</p>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-6">
        <div className="bg-white p-6 rounded-2xl shadow-md border border-teal-100">
          <h3 className="text-lg font-bold text-gray-800 mb-3">{t.dataMix}</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="rounded-xl bg-emerald-50 border border-emerald-100 px-4 py-3">
              <p className="text-gray-600">{t.liveRows}</p>
              <p className="text-2xl font-bold text-emerald-700">{dataSources.live_record_count || 0}</p>
              <p className="text-xs text-gray-500">{dashboard?.using_real_mandi_api ? t.sourceLive : dashboardSourceLabel}</p>
            </div>
            <div className="rounded-xl bg-cyan-50 border border-cyan-100 px-4 py-3">
              <p className="text-gray-600">{t.historicalRows}</p>
              <p className="text-2xl font-bold text-cyan-700">{dataSources.historical_record_count || 0}</p>
              <p className="text-xs text-gray-500">{t.sourceDataset}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
              <p className="text-gray-600">{t.googleUpdates}</p>
              <p className="text-2xl font-bold text-slate-700">{dataSources.google_updates_count || 0}</p>
              <p className="text-xs text-gray-500">{t.sourceGoogle}</p>
            </div>
          </div>
          <div className="mt-4 rounded-xl bg-gradient-to-r from-cyan-50 to-teal-50 border border-cyan-100 px-4 py-3">
            <p className="text-gray-600 text-sm">{t.demandScore}</p>
            <div className="flex items-center gap-4 mt-1">
              <p className="text-2xl font-bold text-cyan-700">{demandSignal.score ?? 0}/100</p>
              <p className="text-sm font-semibold text-cyan-700">{t.demandTrend}: {demandSignal.trend || 'stable'}</p>
            </div>
            <p className="text-xs text-gray-500 mt-1">{t.demandSource}: {demandSignal.source || 'na'}</p>

            <div className="mt-3">
              <p className="text-xs font-semibold text-cyan-700 mb-2">{t.demandForecast}</p>
              {demandForecast.length === 0 ? (
                <p className="text-xs text-gray-500">{t.noData}</p>
              ) : (
                <div className="grid grid-cols-7 gap-2 items-end">
                  {demandForecast.map((point) => (
                    <div key={point.day} className="flex flex-col items-center gap-1">
                      <div className="w-full bg-cyan-100 rounded h-16 flex items-end">
                        <div
                          className="w-full bg-cyan-500 rounded"
                          style={{ height: `${Math.max(8, Math.min(100, Number(point.score) || 0))}%` }}
                          title={`${point.day}: ${point.score}`}
                        />
                      </div>
                      <p className="text-[10px] text-cyan-700 font-semibold">{point.day}</p>
                      <p className="text-[10px] text-gray-600">{point.score}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-6 grid gap-8 lg:grid-cols-2">
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-slate-200">
            <h3 className="text-xl font-bold mb-4">{t.priceTrend}</h3>
            <ChartComponent data={priceTrendData} />
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-slate-200">
            <h3 className="text-xl font-bold mb-4">{t.volumeTraded}</h3>
            <ChartComponent data={volumeTrendData} />
          </div>
      </section>

      <section className="container mx-auto px-6">
        <div className="bg-white p-6 rounded-2xl shadow-md border border-slate-200">
          <h3 className="text-xl font-bold mb-4">{t.googleUpdates}</h3>
          {googleUpdates.length === 0 ? (
            <p className="text-gray-500 text-sm">{t.noData}</p>
          ) : (
            <div className="space-y-3">
              {googleUpdates.map((item, idx) => (
                <div key={`${item.link}-${idx}`} className="rounded-xl border border-cyan-100 bg-cyan-50 p-4">
                  <p className="font-semibold text-gray-800">{item.title}</p>
                  <div className="mt-1 text-xs text-gray-600">
                    <span>{item.source || 'Google News'}</span>
                    {item.published_at ? <span className="ml-2">• {item.published_at}</span> : null}
                  </div>
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex mt-2 text-sm font-semibold text-teal-700 hover:text-teal-800"
                  >
                    {t.readMore} →
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="container mx-auto px-6 grid gap-8 lg:grid-cols-2">
        <div className="bg-white p-6 rounded-2xl shadow-md border border-slate-200">
          <h3 className="text-xl font-bold mb-4">{t.topMarkets}</h3>
          <ul className="space-y-2">
            {topMarkets.map((m, i) => {
              const isUp = m.trend === 'up';
              const isDown = m.trend === 'down';
              return (
              <li key={i} className="flex justify-between items-center border-b border-gray-100 py-2">
                <span className="font-semibold text-gray-800">{m.market}, {m.state}</span>
                <span className={`font-semibold ${isUp ? 'text-emerald-600' : isDown ? 'text-red-600' : 'text-gray-600'}`}>
                  ₹{m.avg_price} ({m.samples})
                </span>
              </li>
            );})}
          </ul>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-md border border-slate-200">
          <h3 className="text-xl font-bold mb-4">{t.aiInsights}</h3>
          <p className="text-sm text-gray-500 mb-2">{t.aiSource}: {aiSource}</p>
          <div className="text-gray-700 whitespace-pre-line leading-7">{aiText}</div>
          <div className="mt-4 text-sm font-semibold">
            <span className="text-emerald-600">↑ {summary.movement_up || 0}</span>
            <span className="mx-3 text-red-600">↓ {summary.movement_down || 0}</span>
            <span className="text-gray-600">→ {summary.movement_stable || 0}</span>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-6 grid gap-8 lg:grid-cols-2">
        <div className="bg-white p-6 rounded-2xl shadow-md border border-slate-200">
          <h3 className="text-xl font-bold mb-4">{t.opportunities}</h3>
          {opportunities.length === 0 ? (
            <p className="text-gray-500 text-sm">{t.noData}</p>
          ) : (
            <div className="space-y-3">
              {opportunities.map((item, idx) => (
                <div key={`${item.market}-${idx}`} className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex justify-between items-center mb-1">
                    <p className="font-semibold text-gray-800">{item.title}</p>
                    <span className="text-sm font-bold text-emerald-700">₹{item.avg_price}</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{item.reason}</p>
                  <p className="text-xs text-emerald-700 font-semibold">{t.opportunityScore}: {item.opportunity_score}%</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-xl font-bold mb-4">{t.tradingSignals}</h3>
          {tradingSignals.length === 0 ? (
            <p className="text-gray-500 text-sm">{t.noData}</p>
          ) : (
            <div className="space-y-3">
              {tradingSignals.map((signal, idx) => {
                const isSell = signal.signal === 'sell';
                const isBuy = signal.signal === 'buy';
                const isRisk = signal.signal === 'risk';
                const tone = isSell
                  ? 'border-red-200 bg-red-50'
                  : isBuy
                    ? 'border-cyan-200 bg-cyan-50'
                    : isRisk
                      ? 'border-slate-200 bg-slate-50'
                      : 'border-gray-200 bg-gray-50';
                const textTone = isSell
                  ? 'text-red-700'
                  : isBuy
                    ? 'text-cyan-700'
                    : isRisk
                      ? 'text-slate-700'
                      : 'text-gray-700';

                return (
                  <div key={`${signal.label}-${idx}`} className={`rounded-lg border p-4 ${tone}`}>
                    <div className="flex justify-between items-center mb-1">
                      <p className={`font-bold ${textTone}`}>{signal.label}</p>
                      <span className={`text-sm font-semibold ${textTone}`}>{t.signalConfidence}: {signal.confidence}%</span>
                    </div>
                    <p className="text-sm text-gray-700">{signal.reason}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="container mx-auto px-6">
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-slate-200">
          <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white p-6">
            <h3 className="text-2xl font-bold">{t.historicalData}</h3>
            <p className="text-sm mt-1 text-cyan-100">
              {t.snapshotSource}: {previewSourceLabel}
            </p>
          </div>
          {previewRows.length === 0 ? (
            <div className="p-8 text-center text-gray-500">{t.noData}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-100 border-b-2 border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">{t.tableCommodity}</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">{t.tableMarket}</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700">{t.tablePrice}</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700">{t.tableRange}</th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-700">{t.tableTrend}</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700">{t.tableDate}</th>
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((row, i) => (
                    <tr key={`${row.commodity}-${row.market}-${i}`} className={`${i % 2 === 0 ? 'bg-white' : 'bg-slate-50'} hover:bg-cyan-50`}>
                      <td className="px-4 py-3 text-gray-800 font-semibold">{row.commodity}</td>
                      <td className="px-4 py-3 text-gray-700">{row.market}, {row.state}</td>
                      <td className="px-4 py-3 text-right font-bold text-teal-700">₹{row.price}</td>
                      <td className="px-4 py-3 text-right text-gray-700">₹{row.min_price} - ₹{row.max_price}</td>
                      <td className="px-4 py-3 text-center text-lg">{row.trend}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{row.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

    </div>
  );
};

export default Analysis;
